"""Tests for Phases 13-15 AI Assistant fallback, Community moderation RBAC, and Profile APIs."""
from fastapi.testclient import TestClient

from app.database import dependencies as deps
from app.main import app
from app.routes import users as users_routes

client = TestClient(app)


def _mock_user(monkeypatch, role="artisan"):
    monkeypatch.setattr(
        deps,
        "verify_supabase_jwt",
        lambda token: {"sub": "u-1", "email": f"{role}@weavegen.test"},
    )
    monkeypatch.setattr(deps, "get_supabase_admin", lambda: None)


def test_assistant_returns_labeled_local_fallback_when_unconfigured(monkeypatch):
    _mock_user(monkeypatch)
    r = client.post(
        "/api/assistant/chat",
        json={"message": "Suggest motifs for Telangana-style designs"},
        headers={"Authorization": "Bearer valid-token"},
    )
    assert r.status_code == 200
    body = r.json()
    assert body["provider"] == "local_fallback"
    assert body["configured"] is False
    assert "Pochampally" in body["reply"]
    assert body["notice"] is not None


def test_community_moderation_requires_admin(monkeypatch):
    _mock_user(monkeypatch, role="artisan")
    r = client.post(
        "/api/community/posts/post-1/moderate",
        json={"visibility": "hidden"},
        headers={"Authorization": "Bearer valid-token"},
    )
    assert r.status_code == 403


def test_profile_endpoint_returns_user_data(monkeypatch):
    _mock_user(monkeypatch)
    monkeypatch.setattr(users_routes, "get_supabase_admin", lambda: None)
    r = client.get("/api/users/profile", headers={"Authorization": "Bearer valid-token"})
    assert r.status_code == 200
    assert r.json()["email"] == "artisan@weavegen.test"
