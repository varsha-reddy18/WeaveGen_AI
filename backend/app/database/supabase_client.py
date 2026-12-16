"""Supabase client, JWT verification, and storage helpers for the FastAPI backend.

Uses the service-role key ONLY on the backend (never exposed to the frontend).
"""
from functools import lru_cache
import logging
from typing import Any

import jwt
from supabase import Client, create_client

from app.config import get_settings

log = logging.getLogger("weavegen.supabase")

PRIVATE_BUCKETS = {"reference-images", "generated-designs"}
PUBLIC_BUCKETS = {"profile-images", "community-designs"}
ALL_BUCKETS = PRIVATE_BUCKETS | PUBLIC_BUCKETS


@lru_cache
def get_supabase_admin() -> Client | None:
    """Return a cached Supabase admin client, or None if credentials are not configured."""
    settings = get_settings()
    if not settings.supabase_configured:
        return None
    return create_client(settings.supabase_url, settings.supabase_service_role_key)


def verify_supabase_jwt(token: str) -> dict[str, Any]:
    """Verify a Supabase access token and return its claims (including `sub` and `email`).

    Tries local HS256 verification first when SUPABASE_JWT_SECRET is set, and falls
    back to Supabase Auth `get_user` for asymmetric (ES256/RS256) tokens.
    Raises ValueError if invalid or unconfigured.
    """
    if not token:
        raise ValueError("Missing bearer token")

    settings = get_settings()
    if settings.supabase_jwt_secret:
        try:
            header = jwt.get_unverified_header(token)
            if header.get("alg") == "HS256":
                return jwt.decode(
                    token,
                    settings.supabase_jwt_secret,
                    algorithms=["HS256"],
                    audience="authenticated",
                )
        except jwt.PyJWTError as exc:
            raise ValueError(f"Invalid JWT: {exc}") from exc

    client = get_supabase_admin()
    if client is None:
        raise ValueError("Supabase is not configured on the server")

    try:
        user_resp = client.auth.get_user(token)
        user = getattr(user_resp, "user", None)
        if not user:
            raise ValueError("Token did not resolve to a valid user")
        return {
            "sub": user.id,
            "email": user.email or "",
            "user_metadata": getattr(user, "user_metadata", {}) or {},
        }
    except Exception as exc:
        raise ValueError(f"Token verification failed: {exc}") from exc


def upload_file_bytes(
    bucket: str,
    storage_path: str,
    data: bytes,
    content_type: str = "image/png",
    upsert: bool = True,
) -> dict[str, str]:
    """Upload bytes to a Supabase Storage bucket and return storage_path + url (signed if private)."""
    if bucket not in ALL_BUCKETS:
        raise ValueError(f"Unsupported storage bucket: {bucket}")
    client = get_supabase_admin()
    if client is None:
        raise RuntimeError("Supabase is not configured")

    client.storage.from_(bucket).upload(
        path=storage_path,
        file=data,
        file_options={"content-type": content_type, "upsert": str(upsert).lower()},
    )
    url = get_file_url(bucket, storage_path)
    return {"bucket": bucket, "storage_path": storage_path, "url": url}


def get_file_url(bucket: str, storage_path: str, expires_in: int = 3600) -> str:
    """Return a signed URL for private buckets or a public URL for public buckets."""
    client = get_supabase_admin()
    if client is None:
        raise RuntimeError("Supabase is not configured")

    if bucket in PRIVATE_BUCKETS:
        signed = client.storage.from_(bucket).create_signed_url(storage_path, expires_in)
        return signed.get("signedURL") or signed.get("signedUrl") or ""
    return client.storage.from_(bucket).get_public_url(storage_path)


def ensure_storage_buckets() -> list[str]:
    """Idempotently create the 4 WeaveGen storage buckets using the service-role client."""
    client = get_supabase_admin()
    if client is None:
        raise RuntimeError("Supabase is not configured")

    existing = {b.name for b in client.storage.list_buckets()}
    specs = [
        ("profile-images", True, 5 * 1024 * 1024),
        ("reference-images", False, 10 * 1024 * 1024),
        ("generated-designs", False, 10 * 1024 * 1024),
        ("community-designs", True, 10 * 1024 * 1024),
    ]
    created: list[str] = []
    for name, is_public, size_limit in specs:
        if name not in existing:
            client.storage.create_bucket(
                name,
                options={
                    "public": is_public,
                    "file_size_limit": size_limit,
                    "allowed_mime_types": ["image/png", "image/jpeg", "image/webp"],
                },
            )
            created.append(name)
    return created


def check_schema_ready() -> bool:
    """Return True if core database tables exist and are reachable."""
    client = get_supabase_admin()
    if client is None:
        return False
    try:
        client.table("profiles").select("id").limit(1).execute()
        return True
    except Exception as exc:
        log.debug("Schema check failed: %s", exc)
        return False
