"""Design library CRUD, favourites, and collections endpoints (Supabase PostgreSQL + Storage)."""
import base64
import re
import uuid
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field, field_validator

from app.database.dependencies import CurrentUser, get_current_user
from app.database.supabase_client import get_file_url, get_supabase_admin, upload_file_bytes

router = APIRouter(prefix="/api/designs", tags=["designs"])

_HEX_RE = re.compile(r"^#[0-9A-Fa-f]{6}$")
_PNG_MAGIC = b"\x89PNG\r\n\x1a\n"
_MAX_PNG_BYTES = 10 * 1024 * 1024


class ComposerSpec(BaseModel):
    motif: Literal["floral", "geometric", "paisley", "butta", "temple", "traditional", "abstract"]
    region: str = Field(min_length=1, max_length=80)
    symmetry: Literal["horizontal", "vertical", "radial", "none"]
    density: Literal["low", "medium", "high"]
    motifSize: int = Field(ge=30, le=100)
    backgroundColor: str
    motifColor: str
    palette: list[str] = Field(min_length=1)
    seed: int = Field(ge=0)
    engine: Literal["composer", "cgan"] = "composer"

    @field_validator("backgroundColor", "motifColor")
    @classmethod
    def check_hex(cls, v: str) -> str:
        if not _HEX_RE.match(v or ""):
            raise ValueError("Color must be a #RRGGBB hex string")
        return v.upper()

    @field_validator("palette")
    @classmethod
    def check_palette(cls, items: list[str]) -> list[str]:
        cleaned = []
        for c in items:
            if not _HEX_RE.match(c or ""):
                raise ValueError(f"Invalid palette hex color: {c}")
            cleaned.append(c.upper())
        return cleaned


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
    engine: Literal["composer", "cgan"] = "composer"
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
    # Validate spec with Pydantic enums when provided in metadata
    validated_meta = dict(payload.metadata or {})
    if "spec" in validated_meta and validated_meta["spec"] is not None:
        try:
            spec_obj = ComposerSpec.model_validate(validated_meta["spec"])
            validated_meta["spec"] = spec_obj.model_dump()
        except Exception as exc:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Invalid design spec: {exc}") from exc
    validated_meta.setdefault("engine", payload.engine)

    # Validate PNG upload (magic bytes + size limit) before touching DB/Storage
    raw_png: bytes | None = None
    if payload.image_data_url:
        if not payload.image_data_url.startswith("data:image/png;base64,") or "," not in payload.image_data_url:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Uploaded image must be a PNG data URL (data:image/png;base64,...).",
            )
        try:
            raw_png = base64.b64decode(payload.image_data_url.split(",", 1)[1], validate=True)
        except Exception as exc:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Malformed base64 PNG data.") from exc
        if len(raw_png) > _MAX_PNG_BYTES:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="PNG exceeds 10 MB size limit.")
        if not raw_png.startswith(_PNG_MAGIC):
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid PNG magic bytes.")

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

    if raw_png is not None:
        storage_path = f"{user.id}/{design_id}.png"
        uploaded = upload_file_bytes("generated-designs", storage_path, raw_png, content_type="image/png")
        image_url = uploaded["url"]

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
        "is_ai_generated": payload.is_ai_generated if payload.engine == "cgan" else False,
        "metadata": validated_meta,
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
    if design.get("storage_path"):
        try:
            design["image_url"] = get_file_url("generated-designs", design["storage_path"])
        except Exception:
            pass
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
