"""Tests for Phase 5 dataset scanning, preprocessing, annotation, and RBAC."""
import json
from pathlib import Path

import numpy as np
from fastapi.testclient import TestClient
from PIL import Image

from app.ai.annotation import build_annotation_manifest, verify_annotation
from app.ai.dataset import scan_dataset, split_by_source_group
from app.ai.preprocessing import (
    compute_pattern_density,
    compute_symmetry_scores,
    extract_dominant_colors,
    load_and_normalize,
)
from app.database import dependencies as deps
from app.main import app

client = TestClient(app)


def _make_sample_tree(tmp_path: Path):
    for idx, group in enumerate(["g1", "g2", "g3", "g4"]):
        d = tmp_path / "mekhela_cropped_imgs" / "mekhela_cropped_imgs" / group
        d.mkdir(parents=True, exist_ok=True)
        arr = np.zeros((64, 64, 3), dtype=np.uint8)
        arr[:, :32] = [104 + idx * 10, 28, 43]
        arr[:, 32:] = [198, 161, 91]
        Image.fromarray(arr).save(d / "crop_1.jpg")
        Image.fromarray(arr).save(d / "crop_2.jpg")


def test_scan_and_group_split_prevents_leakage(tmp_path):
    _make_sample_tree(tmp_path)
    records = scan_dataset(tmp_path)
    assert len(records) == 8
    train, val = split_by_source_group(records, val_ratio=0.25)
    train_groups = {r["source_group"] for r in train}
    val_groups = {r["source_group"] for r in val}
    assert train_groups.isdisjoint(val_groups)


def test_preprocessing_outputs(tmp_path):
    img_path = tmp_path / "test.png"
    arr = np.zeros((64, 64, 3), dtype=np.uint8)
    arr[:, :] = [104, 28, 43]
    arr[16:48, 16:48] = [198, 161, 91]
    Image.fromarray(arr).save(img_path)

    norm = load_and_normalize(img_path, target_size=64)
    assert norm.shape == (64, 64, 3)
    assert norm.min() >= -1.0 and norm.max() <= 1.0

    colors = extract_dominant_colors(img_path, k=2)
    assert len(colors) == 2
    assert colors[0]["hex"].startswith("#")

    sym = compute_symmetry_scores(img_path)
    assert sym["horizontal_symmetry"] > 0.9

    dens = compute_pattern_density(img_path)
    assert dens["density_label"] in {"Low", "Medium", "High"}


def test_annotation_manifest_leaves_labels_unverified(tmp_path):
    _make_sample_tree(tmp_path)
    manifest_path = tmp_path / "manifest.json"
    manifest = build_annotation_manifest(tmp_path, manifest_path, limit=2)
    assert len(manifest) == 2
    assert manifest[0]["verified"] is False
    assert manifest[0]["motif_label"] is None
    assert manifest[0]["region_label"] == "Assam"

    updated = verify_annotation(manifest_path, manifest[0]["id"], motif_label="Geometric", notes="Reviewed")
    assert updated["verified"] is True
    assert updated["motif_label"] == "Geometric"
    saved = json.loads(manifest_path.read_text(encoding="utf-8"))
    assert saved[0]["verified"] is True


def test_annotate_endpoint_requires_admin(monkeypatch):
    monkeypatch.setattr(
        deps,
        "verify_supabase_jwt",
        lambda token: {"sub": "u-1", "email": "artisan@weavegen.test"},
    )
    monkeypatch.setattr(deps, "get_supabase_admin", lambda: None)

    r = client.post(
        "/api/dataset/annotate/nl-0001",
        json={"motif_label": "Floral"},
        headers={"Authorization": "Bearer valid-token"},
    )
    assert r.status_code == 403


def test_dataset_sample_excludes_previous_image(tmp_path, monkeypatch):
    from app.routes import dataset as dataset_routes

    _make_sample_tree(tmp_path)
    manifest_path = tmp_path / "manifest.json"
    build_annotation_manifest(tmp_path, manifest_path, limit=2)

    monkeypatch.setattr(dataset_routes, "_resolve_manifest", lambda: manifest_path)
    monkeypatch.setattr(dataset_routes, "_resolve_dataset_root", lambda: tmp_path)
    monkeypatch.setattr(
        deps,
        "verify_supabase_jwt",
        lambda token: {"sub": "u-1", "email": "designer@weavegen.test"},
    )
    monkeypatch.setattr(deps, "get_supabase_admin", lambda: None)

    r1 = client.get("/api/dataset/sample?region=Assam", headers={"Authorization": "Bearer valid-token"})
    assert r1.status_code == 200
    first = r1.json()
    assert first["image_url"].startswith("data:image/png;base64,")

    r2 = client.get(
        f"/api/dataset/sample?region=Assam&exclude_id={first['id']}",
        headers={"Authorization": "Bearer valid-token"},
    )
    assert r2.status_code == 200
    assert r2.json()["id"] != first["id"]
