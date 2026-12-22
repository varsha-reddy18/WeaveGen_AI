"""User profile, preferences, dashboard statistics, and activity endpoints."""
import base64
import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field

from app.database.dependencies import CurrentUser, get_current_user
from app.database.supabase_client import get_file_url, get_supabase_admin, upload_file_bytes

router = APIRouter(prefix="/api/users", tags=["users"])


class ProfileUpdate(BaseModel):
    full_name: str | None = None
    bio: str | None = None
    preferred_region: str | None = None
    preferred_colors: list[str] | None = None
    avatar_data_url: str | None = None


class PreferencesUpdate(BaseModel):
    email_notifications: bool | None = None
    community_notifications: bool | None = None
    generation_notifications: bool | None = None
    default_symmetry: str | None = None
    default_density: str | None = None
    default_product: str | None = None
    privacy_public_profile: bool | None = None
    privacy_show_activity: bool | None = None


@router.get("/profile")
def get_profile(user: CurrentUser = Depends(get_current_user)):
    client = get_supabase_admin()
    if client is None:
        return {
            "id": user.id,
            "email": user.email,
            "full_name": user.full_name,
            "role": user.role,
            "bio": "",
            "preferred_region": "Telangana",
            "preferred_colors": ["#681C2B", "#C6A15B", "#FAF6EF"],
            "preferences": {},
        }
    prof = client.table("profiles").select("*").eq("id", user.id).limit(1).execute().data
    prefs = client.table("user_preferences").select("*").eq("user_id", user.id).limit(1).execute().data
    out = prof[0] if prof else {"id": user.id, "email": user.email, "role": user.role}
    out["preferences"] = prefs[0] if prefs else {}
    return out


@router.put("/profile")
def update_profile(payload: ProfileUpdate, user: CurrentUser = Depends(get_current_user)):
    client = get_supabase_admin()
    if client is None:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="Supabase is not configured")

    updates = {
        k: v
        for k, v in payload.model_dump(exclude={"avatar_data_url"}).items()
        if v is not None
    }
    if payload.avatar_data_url and payload.avatar_data_url.startswith("data:image/") and "," in payload.avatar_data_url:
        try:
            raw = base64.b64decode(payload.avatar_data_url.split(",", 1)[1])
            path = f"{user.id}/avatar-{uuid.uuid4().hex[:8]}.png"
            uploaded = upload_file_bytes("profile-images", path, raw, content_type="image/png")
            updates["avatar_url"] = uploaded["url"]
            updates["avatar_path"] = path
        except Exception:
            pass

    if not updates:
        return get_profile(user)
    res = client.table("profiles").update(updates).eq("id", user.id).execute()
    return (res.data or [updates])[0]


@router.put("/preferences")
def update_preferences(payload: PreferencesUpdate, user: CurrentUser = Depends(get_current_user)):
    client = get_supabase_admin()
    if client is None:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="Supabase is not configured")

    updates = {k: v for k, v in payload.model_dump().items() if v is not None}
    res = client.table("user_preferences").upsert({"user_id": user.id, **updates}, on_conflict="user_id").execute()
    return (res.data or [updates])[0]


@router.get("/notifications")
def get_notifications(user: CurrentUser = Depends(get_current_user)):
    """Return notifications for the authenticated user from Supabase (never hardcoded)."""
    client = get_supabase_admin()
    if client is None:
        return {"items": [], "unread_count": 0}
    try:
        rows = (
            client.table("notifications")
            .select("*")
            .eq("user_id", user.id)
            .order("created_at", desc=True)
            .limit(20)
            .execute()
            .data
            or []
        )
        unread = sum(1 for r in rows if not r.get("is_read"))
        return {"items": rows, "unread_count": unread}
    except Exception:
        return {"items": [], "unread_count": 0}


@router.get("/dashboard")
def get_dashboard(user: CurrentUser = Depends(get_current_user)):
    """Return real database counts, recent designs, and recent activity for the signed-in user."""
    client = get_supabase_admin()
    if client is None:
        return {
            "stats": {
                "total_designs": 0,
                "saved_designs": 0,
                "favourite_designs": 0,
                "community_likes": 0,
            },
            "recent_designs": [],
            "recent_activity": [],
        }

    designs_res = (
        client.table("designs")
        .select("id,title,product_type,region,motif,image_url,storage_path,created_at", count="exact")
        .eq("user_id", user.id)
        .order("created_at", desc=True)
        .limit(6)
        .execute()
    )
    recent_designs = designs_res.data or []
    for d in recent_designs:
        if d.get("storage_path"):
            try:
                d["image_url"] = get_file_url("generated-designs", d["storage_path"])
            except Exception:
                pass
    jobs_res = (
        client.table("generation_jobs")
        .select("id,motif,region,status,created_at", count="exact")
        .eq("user_id", user.id)
        .order("created_at", desc=True)
        .limit(5)
        .execute()
    )
    fav_res = (
        client.table("design_favourites")
        .select("id", count="exact")
        .eq("user_id", user.id)
        .execute()
    )
    posts_res = (
        client.table("community_posts")
        .select("likes_count")
        .eq("user_id", user.id)
        .execute()
    )

    total_likes = sum(int(p.get("likes_count") or 0) for p in (posts_res.data or []))
    saved_count = designs_res.count or len(designs_res.data or [])
    generated_count = jobs_res.count or len(jobs_res.data or [])

    activity = [
        {
            "id": j["id"],
            "type": "generation",
            "label": f"Generated {j.get('motif', 'handloom')} design ({j.get('region', 'General')})",
            "status": j.get("status", "completed"),
            "created_at": j.get("created_at"),
        }
        for j in (jobs_res.data or [])
    ]

    return {
        "stats": {
            "total_designs": generated_count + saved_count,
            "saved_designs": saved_count,
            "favourite_designs": fav_res.count or 0,
            "community_likes": total_likes,
        },
        "recent_designs": designs_res.data or [],
        "recent_activity": activity,
    }
