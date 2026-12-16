"""Tests for Phase 6 cGAN condition encoding, honest inference guard, and evaluation metrics."""
import io
import numpy as np
import pytest
from PIL import Image

from app.ai.conditions import COND_DIM, encode_condition, encode_manifest_row, hex_to_rgb01
from app.ai.evaluation import compute_batch_diversity, compute_color_similarity, evaluate_generated_batch
from app.ai.inference import ModelNotTrainedError, generate_variations, is_model_trained


def _solid_png(rgb: tuple[int, int, int]) -> bytes:
    arr = np.full((64, 64, 3), rgb, dtype=np.uint8)
    buf = io.BytesIO()
    Image.fromarray(arr).save(buf, format="PNG")
    return buf.getvalue()


def test_condition_encoding_shape_and_values():
    vec = encode_condition("Telangana", "#681C2B", "Horizontal", "High")
    assert vec.shape == (COND_DIM,)
    assert vec.dtype == np.float32
    assert np.isclose(vec[0], 1.0)  # Telangana / Pochampally
    assert np.allclose(vec[9:12], hex_to_rgb01("#681C2B"))

    row_vec = encode_manifest_row({
        "source_folder": "pochampally handloom designs",
        "region_label": "Telangana",
        "dominant_colors": [{"hex": "#C6A15B"}],
        "symmetry_label": "Vertical",
        "density_label": "Low",
    })
    assert row_vec.shape == (COND_DIM,)
    assert np.isclose(row_vec[0], 1.0)


def test_inference_raises_when_model_untrained(tmp_path):
    assert is_model_trained(tmp_path) is False
    with pytest.raises(ModelNotTrainedError):
        generate_variations(checkpoint_dir=tmp_path)


def test_evaluation_metrics():
    red = _solid_png((104, 28, 43))
    gold = _solid_png((198, 161, 91))
    assert compute_color_similarity(red, "#681C2B") > 0.99
    assert compute_color_similarity(gold, "#681C2B") < compute_color_similarity(red, "#681C2B")
    assert compute_batch_diversity([red, gold]) > 0.2
    assert compute_batch_diversity([red]) == 0.0

    report = evaluate_generated_batch([red, gold], "#681C2B", processing_ms=42)
    assert report["sample_count"] == 2
    assert report["fid_score"] is None
    assert "FID" in report["fid_note"]
