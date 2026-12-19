"""Design library CRUD, favourites, and collections endpoints (Supabase PostgreSQL + Storage)."""
import base64
import uuid

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field

from app.database.dependencies import CurrentUser, get_current_user
from app.database.supabase_client import get_file_url, get_supabase_admin, upload_file_bytes

router = APIRouter(prefix="/api/designs", tags=["designs"])


class DesignCreate(BaseModel):
    title: str = Field(min_length=1, max_length=120)
    description: str = ""
    motif: str = "Floral"
    region: str = "Telangana"
    product_type: str = "Saree"
    symmetry: str = "Horizontal"
    pattern_density: str = "Medium"
    color_palette: list[str] = Field(default_factory=list)
    image_data_url: str | None = None
    is_public: bool = False
    is_ai_generated: bool = False
    metadata: dict = Field(default_factory=dict)


class DesignUpdate(BaseModel):
    title: str | None = None
    description: str | None = None
    is_public: bool | None = None
    region: str | None = None
    product_type: str | None = None


class CollectionCreate(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    description: str = ""


def _require_db():
    client = get_supabase_admin()
    if client is None:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="Supabase is not configured")
    return client


@router.post("", status_code=status.HTTP_201_CREATED)
def create_design(payload: DesignCreate, user: CurrentUser = Depends(get_current_user)):
    client = _require_db()
    # Ensure profile row exists so foreign key designs.user_id -> profiles.id never fails
    try:
        client.table("profiles").upsert(
            {"id": user.id, "email": user.email, "full_name": user.full_name, "role": user.role},
            on_conflict="id",
        ).execute()
    except Exception:
        pass

    design_id = str(uuid.uuid4())
    image_url = payload.image_data_url
    storage_path = None

    if payload.image_data_url and payload.image_data_url.startswith("data:image/") and "," in payload.image_data_url:
        try:
            raw = base64.b64decode(payload.image_data_url.split(",", 1)[1])
            storage_path = f"{user.id}/{design_id}.png"
            uploaded = upload_file_bytes("generated-designs", storage_path, raw, content_type="image/png")
            image_url = uploaded["url"]
        except Exception:
            # Keep data URL fallback only if storage upload fails
            pass

    row = {
        "id": design_id,
        "user_id": user.id,
        "title": payload.title,
        "description": payload.description,
        "motif": payload.motif,
        "region": payload.region,
        "product_type": payload.product_type,
        "symmetry": payload.symmetry,
        "pattern_density": payload.pattern_density,
        "color_palette": payload.color_palette,
        "image_url": image_url,
        "storage_path": storage_path,
        "is_public": payload.is_public,
        "is_ai_generated": payload.is_ai_generated,
        "metadata": payload.metadata,
    }
    res = client.table("designs").insert(row).execute()
    return (res.data or [row])[0]


@router.get("")
def list_designs(
    search: str | None = Query(default=None),
    favourites_only: bool = Query(default=False),
    user: CurrentUser = Depends(get_current_user),
):
    client = _require_db()
    fav_ids = {
        r["design_id"]
        for r in (client.table("design_favourites").select("design_id").eq("user_id", user.id).execute().data or [])
    }

    res = (
        client.table("designs")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", desc=True)
        .execute()
    )
    items = res.data or []
    for d in items:
        d["is_favourite"] = d["id"] in fav_ids
        if d.get("storage_path"):
            try:
                d["image_url"] = get_file_url("generated-designs", d["storage_path"])
            except Exception:
                pass

    if favourites_only:
        items = [d for d in items if d["is_favourite"]]
    if search:
        q = search.lower()
        items = [
            d for d in items
            if q in (d.get("title") or "").lower()
            or q in (d.get("motif") or "").lower()
            or q in (d.get("region") or "").lower()
            or q in (d.get("product_type") or "").lower()
        ]
    return {"items": items, "total": len(items)}


@router.get("/collections/all")
def list_collections(user: CurrentUser = Depends(get_current_user)):
    client = _require_db()
    res = (
        client.table("design_collections")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", desc=True)
        .execute()
    )
    return {"collections": res.data or []}


@router.post("/collections", status_code=status.HTTP_201_CREATED)
def create_collection(payload: CollectionCreate, user: CurrentUser = Depends(get_current_user)):
    client = _require_db()
    res = client.table("design_collections").insert({
        "user_id": user.id,
        "name": payload.name,
        "description": payload.description,
    }).execute()
    return (res.data or [{}])[0]


@router.get("/{design_id}")
def get_design(design_id: str, user: CurrentUser = Depends(get_current_user)):
    client = _require_db()
    res = client.table("designs").select("*").eq("id", design_id).limit(1).execute()
    rows = res.data or []
    if not rows:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Design not found")
    design = rows[0]
    if design["user_id"] != user.id and not design.get("is_public") and user.role != "admin":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")
    return design


@router.put("/{design_id}")
def update_design(design_id: str, payload: DesignUpdate, user: CurrentUser = Depends(get_current_user)):
    client = _require_db()
    res = client.table("designs").select("user_id").eq("id", design_id).limit(1).execute()
    if not res.data:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Design not found")
    if res.data[0]["user_id"] != user.id and user.role != "admin":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")

    updates = {k: v for k, v in payload.model_dump().items() if v is not None}
    updated = client.table("designs").update(updates).eq("id", design_id).execute()
    return (updated.data or [updates])[0]


@router.delete("/{design_id}")
def delete_design(design_id: str, user: CurrentUser = Depends(get_current_user)):
    client = _require_db()
    res = client.table("designs").select("user_id").eq("id", design_id).limit(1).execute()
    if not res.data:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Design not found")
    if res.data[0]["user_id"] != user.id and user.role != "admin":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")

    client.table("designs").delete().eq("id", design_id).execute()
    return {"deleted": True, "id": design_id}


@router.post("/{design_id}/favourite")
def add_favourite(design_id: str, user: CurrentUser = Depends(get_current_user)):
    client = _require_db()
    client.table("design_favourites").upsert({"user_id": user.id, "design_id": design_id}).execute()
    return {"design_id": design_id, "is_favourite": True}


@router.delete("/{design_id}/favourite")
def remove_favourite(design_id: str, user: CurrentUser = Depends(get_current_user)):
    client = _require_db()
    client.table("design_favourites").delete().eq("user_id", user.id).eq("design_id", design_id).execute()
    return {"design_id": design_id, "is_favourite": False}
