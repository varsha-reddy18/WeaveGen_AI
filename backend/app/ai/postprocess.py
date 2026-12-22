"""Deterministic, transparent post-processing for cGAN outputs and reference image conditioning."""
import base64
import io
import re
from typing import Any

import cv2
import numpy as np
from PIL import Image, UnidentifiedImageError
from sklearn.cluster import KMeans

from app.ai.conditions import hex_to_rgb01

_DATA_URL_RE = re.compile(r"^data:image/(png|jpeg|jpg|webp);base64,(.+)$", re.IGNORECASE | re.DOTALL)


def decode_reference_image(data_url: str, max_bytes: int = 5 * 1024 * 1024) -> Image.Image:
    """Validate and decode a base64 image data URL into an RGB PIL Image."""
    match = _DATA_URL_RE.match((data_url or "").strip())
    if not match:
        raise ValueError("Reference image must be a valid PNG, JPEG, or WebP data URL.")
    try:
        raw = base64.b64decode(match.group(2), validate=True)
    except Exception as exc:
        raise ValueError("Reference image base64 payload is malformed.") from exc
    if len(raw) > max_bytes:
        raise ValueError("Reference image exceeds the 5 MB size limit.")
    try:
        with Image.open(io.BytesIO(raw)) as im:
            im.verify()
        with Image.open(io.BytesIO(raw)) as im:
            return im.convert("RGB")
    except (UnidentifiedImageError, OSError) as exc:
        raise ValueError("Uploaded file is not a valid image.") from exc


def extract_reference_palette(img: Image.Image, k: int = 4) -> list[str]:
    """Extract top-k dominant HEX colors from a reference image using K-Means."""
    thumb = img.convert("RGB").copy()
    thumb.thumbnail((96, 96))
    pixels = np.asarray(thumb, dtype=np.float32).reshape(-1, 3)
    n_clusters = max(1, min(k, len(pixels)))
    km = KMeans(n_clusters=n_clusters, n_init=5, random_state=42)
    labels = km.fit_predict(pixels)
    counts = np.bincount(labels, minlength=n_clusters)
    order = np.argsort(-counts)
    return [
        "#{:02X}{:02X}{:02X}".format(*np.clip(np.round(km.cluster_centers_[idx]), 0, 255).astype(int))
        for idx in order
    ]


def recolor_to_palette(rgb: np.ndarray, palette_hex: list[str], blend: float = 0.85) -> np.ndarray:
    """Map cGAN output luminance/clusters onto the target color palette while preserving texture."""
    if not palette_hex:
        return rgb

    palette_rgb = np.array(
        [[int(c * 255) for c in hex_to_rgb01(h)] for h in palette_hex],
        dtype=np.float32,
    )
    # Sort palette from darkest to brightest so luminance maps naturally
    luma_order = np.argsort(palette_rgb @ np.array([0.299, 0.587, 0.114]))
    sorted_pal = palette_rgb[luma_order]

    arr = rgb.astype(np.float32)
    gray = arr @ np.array([0.299, 0.587, 0.114], dtype=np.float32)
    g_min, g_max = float(gray.min()), float(gray.max())
    norm = (gray - g_min) / max(g_max - g_min, 1e-5)

    # Softly interpolate between adjacent palette stops based on normalized luminance
    scaled = norm * (len(sorted_pal) - 1)
    lo = np.floor(scaled).astype(int)
    hi = np.clip(lo + 1, 0, len(sorted_pal) - 1)
    frac = (scaled - lo)[..., None]
    mapped = sorted_pal[lo] * (1.0 - frac) + sorted_pal[hi] * frac

    out = arr * (1.0 - blend) + mapped * blend
    return np.clip(out, 0, 255).astype(np.uint8)


def apply_symmetry(rgb: np.ndarray, symmetry: str) -> np.ndarray:
    """Apply deterministic mirror symmetry (Horizontal, Vertical, Radial, or None)."""
    h, w, _ = rgb.shape
    if symmetry == "Horizontal":
        half = rgb[:, : w // 2, :]
        return np.concatenate([half, np.fliplr(half)], axis=1)
    if symmetry == "Vertical":
        half = rgb[: h // 2, :, :]
        return np.concatenate([half, np.flipud(half)], axis=0)
    if symmetry == "Radial":
        quad = rgb[: h // 2, : w // 2, :]
        top = np.concatenate([quad, np.fliplr(quad)], axis=1)
        return np.concatenate([top, np.flipud(top)], axis=0)
    return rgb


def tile_for_density(rgb: np.ndarray, density: str, output_size: int = 256) -> np.ndarray:
    """Tile the pattern according to density (Low=1x1, Medium=2x2, High=3x3) cleanly."""
    repeats = {"Low": 1, "Medium": 2, "High": 3}.get(density, 2)
    if repeats == 1:
        return cv2.resize(rgb, (output_size, output_size), interpolation=cv2.INTER_CUBIC)
    tile_sz = max(32, output_size // repeats)
    small = cv2.resize(rgb, (tile_sz, tile_sz), interpolation=cv2.INTER_AREA)
    tiled = np.tile(small, (repeats, repeats, 1))
    return cv2.resize(tiled, (output_size, output_size), interpolation=cv2.INTER_CUBIC)


def postprocess_cgan_image(
    rgb: np.ndarray,
    palette_hex: list[str] | None = None,
    symmetry: str = "Horizontal",
    density: str = "Medium",
    output_size: int = 256,
) -> tuple[bytes, list[str]]:
    """Apply palette recoloring, symmetry, and density tiling to a raw cGAN RGB image."""
    steps: list[str] = []
    # Upscale & mildly denoise raw 64x64/128x128 cGAN output first so recoloring and symmetry are smooth
    img = cv2.resize(rgb, (output_size, output_size), interpolation=cv2.INTER_CUBIC)
    img = cv2.bilateralFilter(img, d=5, sigmaColor=28, sigmaSpace=28)

    if palette_hex:
        img = recolor_to_palette(img, palette_hex)
        steps.append("recolor_to_palette")

    if symmetry in ("Horizontal", "Vertical", "Radial"):
        img = apply_symmetry(img, symmetry)
        steps.append(f"apply_symmetry:{symmetry}")

    img = tile_for_density(img, density, output_size=output_size)
    steps.append(f"tile_for_density:{density}")

    # Mild unsharp mask to crisp up woven texture after upscaling
    blurred = cv2.GaussianBlur(img, (0, 0), sigmaX=1.0)
    sharpened = cv2.addWeighted(img, 1.18, blurred, -0.18, 0)

    pil_img = Image.fromarray(sharpened, mode="RGB")
    buf = io.BytesIO()
    pil_img.save(buf, format="PNG")
    return buf.getvalue(), steps
