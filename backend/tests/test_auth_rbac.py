"""Tests for Phase 4 authentication, RBAC guards, and real-DB dashboard endpoint."""
from types import SimpleNamespace
from unittest.mock import MagicMock

from fastapi.testclient import TestClient

from app.database import dependencies as deps
from app.main import app
from app.routes import auth as auth_routes
from app.routes import users as users_routes

client = TestClient(app)


def test_unauthenticated_me_returns_401():
    r = client.get("/api/auth/me")
    assert r.status_code == 401


def test_unauthenticated_dashboard_returns_401():
    r = client.get("/api/users/dashboard")
    assert r.status_code == 401


def test_select_role_rejects_admin_escalation(monkeypatch):
    monkeypatch.setattr(
        deps,
        "verify_supabase_jwt",
        lambda token: {"sub": "u-1", "email": "user@weavegen.test"},
    )
    monkeypatch.setattr(deps, "get_supabase_admin", lambda: None)

    r = client.post(
        "/api/auth/select-role",
        json={"role": "admin"},
        headers={"Authorization": "Bearer valid-token"},
    )
    assert r.status_code == 422


def test_select_role_allows_designer(monkeypatch):
    monkeypatch.setattr(
        deps,
        "verify_supabase_jwt",
        lambda token: {"sub": "u-1", "email": "user@weavegen.test"},
    )
    mock_table = MagicMock()
    mock_table.select.return_value.eq.return_value.limit.return_value.execute.return_value = SimpleNamespace(
        data=[{"id": "u-1", "email": "user@weavegen.test", "role": "artisan", "full_name": "Varsha", "avatar_url": None, "role_selected": False}]
    )
    mock_table.update.return_value.eq.return_value.execute.return_value = SimpleNamespace(data=[{"role": "designer"}])
    mock_sb = MagicMock()
    mock_sb.table.return_value = mock_table

    monkeypatch.setattr(deps, "get_supabase_admin", lambda: mock_sb)
    monkeypatch.setattr(auth_routes, "get_supabase_admin", lambda: mock_sb)

    r = client.post(
        "/api/auth/select-role",
        json={"role": "designer"},
        headers={"Authorization": "Bearer valid-token"},
    )
    assert r.status_code == 200
    assert r.json() == {"role": "designer", "role_selected": True}


def test_require_roles_enforces_rbac():
    guard = deps.require_roles("admin")
    artisan = deps.CurrentUser(id="u-1", email="a@test.com", role="artisan", role_selected=True)
    admin = deps.CurrentUser(id="u-2", email="admin@test.com", role="admin", role_selected=True)

    assert guard(admin) == admin
    try:
        guard(artisan)
        assert False, "Expected HTTPException 403"
    except Exception as exc:
        assert getattr(exc, "status_code", None) == 403


def test_dashboard_returns_aggregated_stats(monkeypatch):
    monkeypatch.setattr(
        deps,
        "verify_supabase_jwt",
        lambda token: {"sub": "u-1", "email": "user@weavegen.test"},
    )
    monkeypatch.setattr(deps, "get_supabase_admin", lambda: None)
    monkeypatch.setattr(users_routes, "get_supabase_admin", lambda: None)

    r = client.get("/api/users/dashboard", headers={"Authorization": "Bearer valid-token"})
    assert r.status_code == 200
    body = r.json()
    assert set(body["stats"].keys()) == {"total_designs", "saved_designs", "favourite_designs", "community_likes"}
    assert body["recent_designs"] == []
    assert body["recent_activity"] == []
