"""Community posts, single-like enforcement, and admin moderation endpoints."""
import base64
import uuid
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field

from app.database.dependencies import CurrentUser, get_current_user, require_roles
from app.database.supabase_client import get_supabase_admin, upload_file_bytes

router = APIRouter(prefix="/api/community", tags=["community"])


class PostCreate(BaseModel):
    title: str = Field(min_length=1, max_length=120)
    caption: str = ""
    image_data_url: str
    tags: list[str] = Field(default_factory=list)
    challenge_name: str | None = None
    design_id: str | None = None


class ModerateRequest(BaseModel):
    visibility: Literal["public", "hidden", "flagged"]


def _require_db():
    client = get_supabase_admin()
    if client is None:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="Supabase is not configured")
    return client


@router.get("/posts")
def list_posts(
    tab: Literal["trending", "latest", "popular", "challenges"] = Query(default="trending"),
    q: str | None = Query(default=None),
    user: CurrentUser = Depends(get_current_user),
):
    client = _require_db()
    query = client.table("community_posts").select("*, profiles(full_name, role)")
    if user.role != "admin":
        query = query.eq("visibility", "public")
    if tab == "challenges":
        query = query.not_.is_("challenge_name", "null")

    if tab in ("trending", "popular"):
        query = query.order("likes_count", desc=True).order("created_at", desc=True)
    else:
        query = query.order("created_at", desc=True)

    rows = query.limit(60).execute().data or []
    liked_ids = {
        r["post_id"]
        for r in (client.table("community_likes").select("post_id").eq("user_id", user.id).execute().data or [])
    }

    for row in rows:
        row["liked_by_me"] = row["id"] in liked_ids

    if q:
        needle = q.lower()
        rows = [
            r for r in rows
            if needle in (r.get("title") or "").lower()
            or needle in (r.get("caption") or "").lower()
            or any(needle in (t or "").lower() for t in (r.get("tags") or []))
        ]
    return {"posts": rows}


@router.post("/posts", status_code=status.HTTP_201_CREATED)
def create_post(payload: PostCreate, user: CurrentUser = Depends(get_current_user)):
    client = _require_db()
    post_id = str(uuid.uuid4())
    image_url = payload.image_data_url
    storage_path = None

    if payload.image_data_url.startswith("data:image/") and "," in payload.image_data_url:
        try:
            raw = base64.b64decode(payload.image_data_url.split(",", 1)[1])
            storage_path = f"{user.id}/{post_id}.png"
            uploaded = upload_file_bytes("community-designs", storage_path, raw, content_type="image/png")
            image_url = uploaded["url"]
        except Exception:
            pass

    row = {
        "id": post_id,
        "user_id": user.id,
        "design_id": payload.design_id,
        "title": payload.title,
        "caption": payload.caption,
        "image_url": image_url,
        "storage_path": storage_path,
        "tags": payload.tags,
        "challenge_name": payload.challenge_name,
        "visibility": "public",
    }
    res = client.table("community_posts").insert(row).execute()
    return (res.data or [row])[0]


@router.post("/posts/{post_id}/like")
def like_post(post_id: str, user: CurrentUser = Depends(get_current_user)):
    client = _require_db()
    try:
        client.table("community_likes").insert({"post_id": post_id, "user_id": user.id}).execute()
    except Exception:
        # Duplicate like prevented cleanly by UNIQUE(post_id, user_id)
        return {"post_id": post_id, "liked": True, "already_liked": True}
    return {"post_id": post_id, "liked": True}


@router.delete("/posts/{post_id}/like")
def unlike_post(post_id: str, user: CurrentUser = Depends(get_current_user)):
    client = _require_db()
    client.table("community_likes").delete().eq("post_id", post_id).eq("user_id", user.id).execute()
    return {"post_id": post_id, "liked": False}


@router.post("/posts/{post_id}/moderate")
def moderate_post(
    post_id: str,
    payload: ModerateRequest,
    _admin: CurrentUser = Depends(require_roles("admin")),
):
    client = _require_db()
    res = client.table("community_posts").update({"visibility": payload.visibility}).eq("id", post_id).execute()
    return (res.data or [{"id": post_id, "visibility": payload.visibility}])[0]
