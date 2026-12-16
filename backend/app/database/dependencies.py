"""FastAPI authentication and role-based access control (RBAC) dependencies."""
from dataclasses import dataclass
from typing import Callable

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.database.supabase_client import get_supabase_admin, verify_supabase_jwt

bearer_scheme = HTTPBearer(auto_error=False)


@dataclass
class CurrentUser:
    id: str
    email: str
    role: str
    full_name: str = ""
    avatar_url: str | None = None
    role_selected: bool = False


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
) -> CurrentUser:
    """Verify Bearer JWT and load the user's profile/role from Supabase."""
    if credentials is None or not credentials.credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required",
        )
    try:
        claims = verify_supabase_jwt(credentials.credentials)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=str(exc),
        ) from exc

    user_id = claims.get("sub")
    email = claims.get("email", "")
    if not user_id:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token subject")

    client = get_supabase_admin()
    if client is None:
        return CurrentUser(id=user_id, email=email, role="artisan", role_selected=False)

    res = client.table("profiles").select("id,email,role,full_name,avatar_url,role_selected").eq("id", user_id).limit(1).execute()
    rows = res.data or []
    if rows:
        row = rows[0]
        return CurrentUser(
            id=row["id"],
            email=row.get("email") or email,
            role=row.get("role") or "artisan",
            full_name=row.get("full_name") or "",
            avatar_url=row.get("avatar_url"),
            role_selected=bool(row.get("role_selected", False)),
        )

    return CurrentUser(id=user_id, email=email, role="artisan", role_selected=False)


def require_roles(*allowed_roles: str) -> Callable[[CurrentUser], CurrentUser]:
    """Dependency factory enforcing that the authenticated user holds one of `allowed_roles`."""
    def _guard(user: CurrentUser = Depends(get_current_user)) -> CurrentUser:
        if user.role not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Role '{user.role}' is not permitted for this action",
            )
        return user

    return _guard
