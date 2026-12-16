"""Authentication and role-selection endpoints."""
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel

from app.database.dependencies import CurrentUser, get_current_user
from app.database.supabase_client import get_supabase_admin

router = APIRouter(prefix="/api/auth", tags=["auth"])


class RoleSelectRequest(BaseModel):
    role: Literal["artisan", "designer"]


@router.get("/me")
def get_me(user: CurrentUser = Depends(get_current_user)):
    """Return the authenticated user's profile and role."""
    return {
        "id": user.id,
        "email": user.email,
        "role": user.role,
        "full_name": user.full_name,
        "avatar_url": user.avatar_url,
        "role_selected": user.role_selected,
    }


@router.post("/select-role")
def select_role(payload: RoleSelectRequest, user: CurrentUser = Depends(get_current_user)):
    """Allow an authenticated user to choose Artisan or Designer (Admin is never self-assigned)."""
    client = get_supabase_admin()
    if client is None:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="Supabase is not configured")

    if user.role == "admin":
        return {"role": "admin", "role_selected": True}

    client.table("profiles").update(
        {"role": payload.role, "role_selected": True}
    ).eq("id", user.id).execute()

    return {"role": payload.role, "role_selected": True}


@router.post("/logout")
def logout():
    """Stateless JWT acknowledgement; client clears the Supabase session."""
    return {"status": "logged_out"}
