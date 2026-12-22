"""Image preprocessing and computable visual attribute extraction (colors, symmetry, density)."""
from pathlib import Path
from typing import Any

import cv2
import numpy as np
from PIL import Image
from sklearn.cluster import KMeans


def load_and_normalize(image_path: str | Path, target_size: int = 64) -> np.ndarray:
    """Load an image as RGB, resize to `target_size x target_size`, and scale to [-1, 1]."""
    with Image.open(image_path) as im:
        rgb = im.convert("RGB").resize((target_size, target_size), Image.Resampling.LANCZOS)
        arr = np.asarray(rgb, dtype=np.float32)
    return (arr / 127.5) - 1.0


def extract_random_crops(
    image_path: str | Path,
    crop_size: int = 64,
    num_crops: int = 6,
    rng: np.random.Generator | None = None,
) -> list[np.ndarray]:
    """Extract random textile patches from a full-resolution image, scaled to [-1, 1].

    Multiplies effective training data from large saree photos without squishing motifs.
    """
    rng = rng or np.random.default_rng(42)
    with Image.open(image_path) as im:
        rgb = im.convert("RGB")
        w, h = rgb.size
        min_side = max(crop_size * 2, min(w, h))
        if min(w, h) < crop_size:
            rgb = rgb.resize((max(w, crop_size), max(h, crop_size)), Image.Resampling.LANCZOS)
            w, h = rgb.size
        # Take crops at 1x-2x scale so each patch captures actual weave + motif detail
        patch_span = min(w, h, max(crop_size, min_side // 2))
        arr = np.asarray(rgb, dtype=np.float32)

    crops: list[np.ndarray] = []
    for _ in range(num_crops):
        y0 = int(rng.integers(0, max(1, h - patch_span + 1)))
        x0 = int(rng.integers(0, max(1, w - patch_span + 1)))
        patch = arr[y0 : y0 + patch_span, x0 : x0 + patch_span]
        resized = cv2.resize(patch, (crop_size, crop_size), interpolation=cv2.INTER_AREA)
        crops.append((resized / 127.5) - 1.0)
    return crops


def augment_image(arr: np.ndarray, rng: np.random.Generator | None = None) -> np.ndarray:
    """Apply lightweight, label-preserving handloom augmentations (flips + mild brightness)."""
    rng = rng or np.random.default_rng()
    out = arr.copy()
    if rng.random() < 0.5:
        out = np.fliplr(out)
    if rng.random() < 0.5:
        out = np.flipud(out)
    brightness = rng.uniform(-0.08, 0.08)
    return np.clip(out + brightness, -1.0, 1.0)


def extract_dominant_colors(image_path: str | Path, k: int = 3) -> list[dict[str, Any]]:
    """Extract top-k dominant colors using K-Means clustering on a downsampled RGB thumbnail."""
    with Image.open(image_path) as im:
        thumb = im.convert("RGB")
        thumb.thumbnail((96, 96))
        pixels = np.asarray(thumb, dtype=np.float32).reshape(-1, 3)

    km = KMeans(n_clusters=k, n_init=5, random_state=42)
    labels = km.fit_predict(pixels)
    counts = np.bincount(labels, minlength=k)
    order = np.argsort(-counts)

    total = float(len(labels))
    palette: list[dict[str, Any]] = []
    for idx in order:
        rgb = np.clip(np.round(km.cluster_centers_[idx]), 0, 255).astype(int)
        hex_code = "#{:02X}{:02X}{:02X}".format(*rgb)
        palette.append({
            "hex": hex_code,
            "rgb": rgb.tolist(),
            "percentage": round(float(counts[idx]) / total * 100.0, 1),
        })
    return palette


def compute_symmetry_scores(image_path: str | Path) -> dict[str, Any]:
    """Estimate horizontal and vertical mirror symmetry via normalized pixel similarity."""
    with Image.open(image_path) as im:
        gray = np.asarray(im.convert("L").resize((96, 96)), dtype=np.float32) / 255.0

    h_diff = np.mean(np.abs(gray - np.fliplr(gray)))
    v_diff = np.mean(np.abs(gray - np.flipud(gray)))
    h_score = round(float(max(0.0, 1.0 - h_diff * 2.0)), 4)
    v_score = round(float(max(0.0, 1.0 - v_diff * 2.0)), 4)

    if h_score >= 0.72 and h_score >= v_score:
        label = "Horizontal"
    elif v_score >= 0.72:
        label = "Vertical"
    else:
        label = "None"

    return {
        "horizontal_symmetry": h_score,
        "vertical_symmetry": v_score,
        "symmetry_label": label,
    }


def compute_pattern_density(image_path: str | Path) -> dict[str, Any]:
    """Estimate pattern density from Canny edge coverage on a standardized grayscale crop."""
    with Image.open(image_path) as im:
        gray = np.asarray(im.convert("L").resize((128, 128)), dtype=np.uint8)

    edges = cv2.Canny(gray, 60, 150)
    edge_ratio = float(np.count_nonzero(edges)) / float(edges.size)
    if edge_ratio < 0.08:
        label = "Low"
    elif edge_ratio < 0.18:
        label = "Medium"
    else:
        label = "High"

    return {
        "density_score": round(edge_ratio, 4),
        "density_label": label,
    }
