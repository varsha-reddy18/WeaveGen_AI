"""Tests for Design Spec validation, PNG upload validation, ownership/role checks, and notifications."""
import base64
import io
from types import SimpleNamespace

from fastapi.testclient import TestClient
from PIL import Image

from app.database import dependencies as deps
from app.main import app
from app.routes import designs as designs_routes
from app.routes import users as users_routes

client = TestClient(app)


def _valid_png_data_url() -> str:
    img = Image.new("RGB", (16, 16), color=(104, 28, 43))
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return "data:image/png;base64," + base64.b64encode(buf.getvalue()).decode("ascii")


def _mock_user(monkeypatch, user_id="u-1", role="designer"):
    monkeypatch.setattr(
        deps,
        "verify_supabase_jwt",
        lambda token: {"sub": user_id, "email": f"{user_id}@weavegen.test"},
    )

    class _FakeExec:
        def __init__(self, data):
            self.data = data

    class _FakeTable:
        def __init__(self, rows):
            self._rows = rows

        def select(self, *args, **kwargs):
            return self

        def eq(self, *args, **kwargs):
            return self

        def limit(self, *args, **kwargs):
            return self

        def order(self, *args, **kwargs):
            return self

        def upsert(self, *args, **kwargs):
            return self

        def insert(self, row, **kwargs):
            self._rows = [row]
            return self

        def update(self, *args, **kwargs):
            return self

        def delete(self):
            return self

        def execute(self):
            return _FakeExec(self._rows)

    class _FakeClient:
        def __init__(self):
            self.profile_row = [{"id": user_id, "role": role, "full_name": "Test User", "email": f"{user_id}@weavegen.test"}]
            self.design_row = [{"id": "d-1", "user_id": "u-owner", "title": "Private", "is_public": False}]
            self.notif_rows = [{"id": "n-1", "user_id": user_id, "title": "Saved", "is_read": False}]

        def table(self, name):
            if name == "profiles":
                return _FakeTable(self.profile_row)
            if name == "designs":
                return _FakeTable(self.design_row)
            if name == "notifications":
                return _FakeTable(self.notif_rows)
            return _FakeTable([])

    fake = _FakeClient()
    monkeypatch.setattr(deps, "get_supabase_admin", lambda: fake)
    monkeypatch.setattr(designs_routes, "get_supabase_admin", lambda: fake)
    monkeypatch.setattr(users_routes, "get_supabase_admin", lambda: fake)
    return fake


def test_create_design_validates_png_magic_bytes_and_spec(monkeypatch):
    _mock_user(monkeypatch, user_id="u-1", role="designer")
    uploaded_calls = []
    monkeypatch.setattr(
        designs_routes,
        "upload_file_bytes",
        lambda bucket, path, raw, content_type="image/png": uploaded_calls.append((bucket, path)) or {"url": f"https://example.com/{path}"},
    )

    # Rejects non-PNG magic bytes
    bad_bytes = base64.b64encode(b"NOT_A_PNG_FILE").decode("ascii")
    r_bad = client.post(
        "/api/designs",
        json={"title": "Bad PNG", "image_data_url": f"data:image/png;base64,{bad_bytes}", "engine": "composer"},
        headers={"Authorization": "Bearer tok"},
    )
    assert r_bad.status_code == 400
    assert "magic bytes" in r_bad.json()["detail"].lower()

    # Rejects invalid composer spec
    r_spec = client.post(
        "/api/designs",
        json={
            "title": "Bad Spec",
            "image_data_url": _valid_png_data_url(),
            "engine": "composer",
            "metadata": {
                "spec": {
                    "motif": "invalid_motif",
                    "region": "Telangana",
                    "symmetry": "horizontal",
                    "density": "medium",
                    "motifSize": 10,
                    "backgroundColor": "#681C2B",
                    "motifColor": "#C6A15B",
                    "palette": ["#681C2B"],
                    "seed": 123,
                    "engine": "composer",
                }
            },
        },
        headers={"Authorization": "Bearer tok"},
    )
    assert r_spec.status_code == 400

    # Valid composer spec + valid PNG uploads to generated-designs/<user_id>/...
    r_ok = client.post(
        "/api/designs",
        json={
            "title": "Pochampally Floral",
            "image_data_url": _valid_png_data_url(),
            "engine": "composer",
            "metadata": {
                "spec": {
                    "motif": "floral",
                    "region": "Telangana",
                    "symmetry": "horizontal",
                    "density": "medium",
                    "motifSize": 70,
                    "backgroundColor": "#681C2B",
                    "motifColor": "#C6A15B",
                    "palette": ["#681C2B", "#C6A15B"],
                    "seed": 4217,
                    "engine": "composer",
                }
            },
        },
        headers={"Authorization": "Bearer tok"},
    )
    assert r_ok.status_code == 201
    body = r_ok.json()
    assert body["is_ai_generated"] is False
    assert body["metadata"]["engine"] == "composer"
    assert uploaded_calls[0][0] == "generated-designs"
    assert uploaded_calls[0][1].startswith("u-1/")


def test_design_ownership_and_admin_role_checks(monkeypatch):
    # Another designer cannot view/edit/delete u-owner's private design
    _mock_user(monkeypatch, user_id="u-other", role="designer")
    assert client.get("/api/designs/d-1", headers={"Authorization": "Bearer tok"}).status_code == 403
    assert client.put("/api/designs/d-1", json={"title": "Hack"}, headers={"Authorization": "Bearer tok"}).status_code == 403
    assert client.delete("/api/designs/d-1", headers={"Authorization": "Bearer tok"}).status_code == 403

    # Owner can view and delete
    _mock_user(monkeypatch, user_id="u-owner", role="artisan")
    assert client.get("/api/designs/d-1", headers={"Authorization": "Bearer tok"}).status_code == 200
    assert client.delete("/api/designs/d-1", headers={"Authorization": "Bearer tok"}).status_code == 200

    # Admin can access
    _mock_user(monkeypatch, user_id="u-admin", role="admin")
    assert client.get("/api/designs/d-1", headers={"Authorization": "Bearer tok"}).status_code == 200


def test_notifications_endpoint_returns_db_rows(monkeypatch):
    _mock_user(monkeypatch, user_id="u-1", role="designer")
    r = client.get("/api/users/notifications", headers={"Authorization": "Bearer tok"})
    assert r.status_code == 200
    assert r.json()["unread_count"] == 1
    assert len(r.json()["items"]) == 1
