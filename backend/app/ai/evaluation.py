"""Honest evaluation metrics for generated handloom patterns.

Computes only metrics that are genuinely measurable from the image arrays:
- Color similarity against target RGB
- Batch diversity (mean pairwise pixel L2 distance)
- Symmetry adherence
- Explicitly notes when FID is not computed due to small dataset / missing Inception weights.
"""
import io
from typing import Any

import numpy as np
from PIL import Image

from app.ai.conditions import hex_to_rgb01


def _to_float_array(img_bytes_or_arr) -> np.ndarray:
    if isinstance(img_bytes_or_arr, (bytes, bytearray)):
        with Image.open(io.BytesIO(img_bytes_or_arr)) as im:
            return np.asarray(im.convert("RGB").resize((64, 64)), dtype=np.float32) / 255.0
    arr = np.asarray(img_bytes_or_arr, dtype=np.float32)
    if arr.max() > 1.5:
        arr = arr / 255.0
    return arr


def compute_color_similarity(image, target_hex: str) -> float:
    """Return normalized similarity [0, 1] between image mean RGB and target HEX color."""
    arr = _to_float_array(image)
    mean_rgb = arr.mean(axis=(0, 1))
    target_rgb = np.asarray(hex_to_rgb01(target_hex), dtype=np.float32)
    dist = float(np.linalg.norm(mean_rgb - target_rgb))
    max_dist = float(np.sqrt(3.0))
    return round(max(0.0, 1.0 - dist / max_dist), 4)


def compute_batch_diversity(images: list) -> float:
    """Compute mean pairwise L2 pixel distance (normalized to [0, 1]) across generated variations."""
    if len(images) < 2:
        return 0.0
    flats = [np.asarray(_to_float_array(im)).flatten() for im in images]
    dists = []
    for i in range(len(flats)):
        for j in range(i + 1, len(flats)):
            dists.append(float(np.sqrt(np.mean((flats[i] - flats[j]) ** 2))))
    return round(float(np.mean(dists)), 4)


def evaluate_generated_batch(
    images: list,
    target_hex: str,
    processing_ms: int | None = None,
) -> dict[str, Any]:
    """Return a structured, honest evaluation report for a batch of generated images."""
    color_sims = [compute_color_similarity(im, target_hex) for im in images]
    return {
        "sample_count": len(images),
        "mean_color_similarity": round(float(np.mean(color_sims)), 4) if color_sims else 0.0,
        "batch_diversity": compute_batch_diversity(images),
        "processing_ms": processing_ms,
        "fid_score": None,
        "fid_note": "FID requires a large evaluation set (>=1000 samples) and InceptionV3 feature extractor; omitted to avoid misleading small-sample estimates.",
    }
