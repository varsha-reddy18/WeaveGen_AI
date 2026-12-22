"""Tests for Phases 7-9 generation API (honest fallback guard) and visualization rendering."""
import base64
from fastapi.testclient import TestClient

from app.database import dependencies as deps
from app.main import app
from app.routes import generation as gen_routes
from app.utils.pattern_renderer import render_preview_pattern

client = TestClient(app)


def _mock_auth(monkeypatch):
    monkeypatch.setattr(
        deps,
        "verify_supabase_jwt",
        lambda token: {"sub": "u-1", "email": "designer@weavegen.test"},
    )
    monkeypatch.setattr(deps, "get_supabase_admin", lambda: None)


def test_generation_refuses_fake_ai_when_preview_disabled(monkeypatch):
    _mock_auth(monkeypatch)
    monkeypatch.setattr(gen_routes, "is_model_trained", lambda _dir: False)
    r = client.post(
        "/api/generation/generate",
        json={"motif": "Floral", "allow_procedural_preview": False},
        headers={"Authorization": "Bearer valid-token"},
    )
    assert r.status_code == 503


def test_generation_returns_clearly_labeled_preview_when_enabled(monkeypatch):
    _mock_auth(monkeypatch)
    monkeypatch.setattr(gen_routes, "is_model_trained", lambda _dir: False)
    r = client.post(
        "/api/generation/generate",
        json={
            "motif": "Geometric",
            "region": "Telangana",
            "colors": ["#681C2B", "#C6A15B", "#FAF6EF"],
            "symmetry": "Horizontal",
            "pattern_density": "Medium",
            "num_variations": 3,
            "allow_procedural_preview": True,
        },
        headers={"Authorization": "Bearer valid-token"},
    )
    assert r.status_code == 200
    body = r.json()
    assert body["is_ai_generated"] is False
    assert body["source"] == "procedural_preview"
    assert len(body["variations"]) == 3
    assert body["notice"] is not None

    # Verify status & variations endpoints
    job_id = body["job_id"]
    sr = client.get(f"/api/generation/status/{job_id}", headers={"Authorization": "Bearer valid-token"})
    assert sr.status_code == 200
    assert sr.json()["source"] == "procedural_preview"

    vr = client.get(f"/api/generation/{job_id}/variations", headers={"Authorization": "Bearer valid-token"})
    assert vr.status_code == 200
    assert len(vr.json()["variations"]) == 3


def test_visualization_render_all_views(monkeypatch):
    _mock_auth(monkeypatch)
    pat = render_preview_pattern(motif="Temple", symmetry="Radial", density="High", size=128)
    data_url = "data:image/png;base64," + base64.b64encode(pat).decode("ascii")

    for view in ["Full View", "Close-up View", "Pallu View", "Border View", "Body View"]:
        r = client.post(
            "/api/visualization/render",
            json={
                "pattern_data_url": data_url,
                "product_type": "Saree",
                "region": "Telangana (Pochampally)",
                "view": view,
            },
            headers={"Authorization": "Bearer valid-token"},
        )
        assert r.status_code == 200
        assert r.json()["image_url"].startswith("data:image/png;base64,")


def test_generation_with_reference_image_and_postprocess(monkeypatch):
    import io
    import numpy as np
    from PIL import Image
    from app.ai.postprocess import postprocess_cgan_image

    _mock_auth(monkeypatch)
    monkeypatch.setattr(gen_routes, "is_model_trained", lambda _dir: False)

    # Create a tiny red-and-gold reference image
    ref = Image.new("RGB", (32, 32), color=(180, 20, 20))
    buf = io.BytesIO()
    ref.save(buf, format="PNG")
    ref_url = "data:image/png;base64," + base64.b64encode(buf.getvalue()).decode("ascii")

    r = client.post(
        "/api/generation/generate",
        json={
            "motif": "Floral",
            "region": "Telangana",
            "colors": ["#681C2B", "#C6A15B"],
            "symmetry": "Radial",
            "pattern_density": "High",
            "num_variations": 2,
            "allow_procedural_preview": True,
            "reference_image": ref_url,
        },
        headers={"Authorization": "Bearer valid-token"},
    )
    assert r.status_code == 200
    v0 = r.json()["variations"][0]
    assert v0["conditions"]["reference_used"] is True

    # Invalid reference image returns 400
    bad = client.post(
        "/api/generation/generate",
        json={"reference_image": "not-a-valid-image"},
        headers={"Authorization": "Bearer valid-token"},
    )
    assert bad.status_code == 400

    # Verify cGAN post-processing helper produces valid PNG + step list
    dummy_rgb = np.random.default_rng(1).integers(0, 255, (64, 64, 3), dtype=np.uint8)
    png_bytes, steps = postprocess_cgan_image(
        dummy_rgb, palette_hex=["#B41414", "#C6A15B"], symmetry="Radial", density="Medium"
    )
    assert png_bytes[:4] == b"\x89PNG"
    assert "recolor_to_palette" in steps
    assert "apply_symmetry:Radial" in steps
    assert "tile_for_density:Medium" in steps
