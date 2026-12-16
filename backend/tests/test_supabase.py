"""Tests for Phase 3 Supabase client, JWT verification, and storage validation."""
from datetime import datetime, timedelta, timezone
from unittest.mock import MagicMock

import jwt
import pytest

from app.config import get_settings
from app.database import supabase_client as sc


def test_verify_supabase_jwt_hs256_valid(monkeypatch):
    secret = "test-secret-key-at-least-32-bytes-long"
    monkeypatch.setenv("SUPABASE_JWT_SECRET", secret)
    get_settings.cache_clear()

    token = jwt.encode(
        {
            "sub": "11111111-1111-1111-1111-111111111111",
            "email": "artisan@weavegen.test",
            "aud": "authenticated",
            "exp": datetime.now(timezone.utc) + timedelta(hours=1),
        },
        secret,
        algorithm="HS256",
    )
    claims = sc.verify_supabase_jwt(token)
    assert claims["sub"] == "11111111-1111-1111-1111-111111111111"
    assert claims["email"] == "artisan@weavegen.test"
    get_settings.cache_clear()


def test_verify_supabase_jwt_rejects_bad_signature(monkeypatch):
    monkeypatch.setenv("SUPABASE_JWT_SECRET", "correct-secret-key-32-bytes-long!!")
    get_settings.cache_clear()

    bad_token = jwt.encode(
        {
            "sub": "user-1",
            "aud": "authenticated",
            "exp": datetime.now(timezone.utc) + timedelta(hours=1),
        },
        "wrong-secret-key-32-bytes-long!!!",
        algorithm="HS256",
    )
    with pytest.raises(ValueError, match="Invalid JWT"):
        sc.verify_supabase_jwt(bad_token)
    get_settings.cache_clear()


def test_upload_rejects_unknown_bucket():
    with pytest.raises(ValueError, match="Unsupported storage bucket"):
        sc.upload_file_bytes("unknown-bucket", "u1/test.png", b"pngbytes")


def test_get_file_url_uses_signed_for_private_and_public_for_public(monkeypatch):
    mock_bucket_api = MagicMock()
    mock_bucket_api.create_signed_url.return_value = {"signedURL": "https://signed.example/file"}
    mock_bucket_api.get_public_url.return_value = "https://public.example/file"

    mock_client = MagicMock()
    mock_client.storage.from_.return_value = mock_bucket_api
    monkeypatch.setattr(sc, "get_supabase_admin", lambda: mock_client)

    assert sc.get_file_url("generated-designs", "u1/a.png") == "https://signed.example/file"
    mock_bucket_api.create_signed_url.assert_called_once_with("u1/a.png", 3600)

    assert sc.get_file_url("community-designs", "u1/b.png") == "https://public.example/file"
    mock_bucket_api.get_public_url.assert_called_once_with("u1/b.png")
