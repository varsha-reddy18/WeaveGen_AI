"""Tests for Phases 10-12 analysis, editor, and production tools endpoints."""
import base64
from fastapi.testclient import TestClient

from app.database import dependencies as deps
from app.main import app
from app.utils.pattern_renderer import render_preview_pattern

client = TestClient(app)


def _mock_auth(monkeypatch):
    monkeypatch.setattr(
        deps,
        "verify_supabase_jwt",
        lambda token: {"sub": "u-1", "email": "designer@weavegen.test"},
    )
    monkeypatch.setattr(deps, "get_supabase_admin", lambda: None)


def _sample_data_url() -> str:
    raw = render_preview_pattern(motif="Geometric", symmetry="Horizontal", density="Medium", size=128)
    return "data:image/png;base64," + base64.b64encode(raw).decode("ascii")


def test_analysis_endpoints(monkeypatch):
    _mock_auth(monkeypatch)
    data_url = _sample_data_url()
    r = client.post(
        "/api/analysis/analyze",
        json={"pattern_data_url": data_url, "target_colors": ["#681C2B", "#C6A15B"]},
        headers={"Authorization": "Bearer valid-token"},
    )
    assert r.status_code == 200
    body = r.json()
    assert len(body["dominant_colors"]) == 5
    assert 0.0 <= body["horizontal_symmetry"] <= 1.0
    assert body["density_label"] in {"Low", "Medium", "High"}
    assert "similarity_method" in body


def test_editor_apply_changes(monkeypatch):
    _mock_auth(monkeypatch)
    r = client.post(
        "/api/editor/apply-changes",
        json={
            "pattern_data_url": _sample_data_url(),
            "symmetry": "Radial",
            "mirror": "Horizontal",
            "motif_scale": 1.2,
            "contrast": 1.1,
            "brightness": 1.0,
        },
        headers={"Authorization": "Bearer valid-token"},
    )
    assert r.status_code == 200
    assert r.json()["image_url"].startswith("data:image/png;base64,")


def test_production_specs_cost_and_pdf_export(monkeypatch):
    _mock_auth(monkeypatch)
    sr = client.post(
        "/api/production/specifications",
        json={"product_type": "Saree", "colors": ["#681C2B", "#C6A15B"]},
        headers={"Authorization": "Bearer valid-token"},
    )
    assert sr.status_code == 200
    assert sr.json()["color_codes"][0]["hex"] == "#681C2B"

    cr = client.post(
        "/api/production/cost-estimate",
        json={"fabric_meters": 6, "material_cost_per_meter": 300, "labour_cost": 1000, "complexity": "High", "additional_charges": 200},
        headers={"Authorization": "Bearer valid-token"},
    )
    assert cr.status_code == 200
    assert cr.json()["estimated_total"] == 1800 + 1600 + 200

    er = client.post(
        "/api/production/export",
        json={"title": "Test Saree", "image_data_url": _sample_data_url(), "estimated_total": 3600},
        headers={"Authorization": "Bearer valid-token"},
    )
    assert er.status_code == 200
    assert er.headers["content-type"] == "application/pdf"
    assert er.content.startswith(b"%PDF")
