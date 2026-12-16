"""Condition vector encoder for the WeaveGen AI Conditional GAN (cGAN).

Encodes:
- region (9-dim one-hot: Telangana, Andhra Pradesh, Karnataka, West Bengal, Gujarat, Tamil Nadu, Odisha, Assam, Other)
- dominant_color RGB normalized to [0, 1] (3-dim)
- symmetry_label (3-dim one-hot: Horizontal, Vertical, None)
- density_label (3-dim one-hot: Low, Medium, High)
Total condition dimension = 18.
"""
from typing import Any
import numpy as np

REGIONS = [
    "Telangana",
    "Andhra Pradesh",
    "Karnataka",
    "West Bengal",
    "Gujarat",
    "Tamil Nadu",
    "Odisha",
    "Assam",
    "Other",
]
SYMMETRY_LABELS = ["Horizontal", "Vertical", "None"]
DENSITY_LABELS = ["Low", "Medium", "High"]
COND_DIM = len(REGIONS) + 3 + len(SYMMETRY_LABELS) + len(DENSITY_LABELS)  # 18


def folder_to_region(folder_name: str | None) -> str:
    """Map a dataset folder or region string to one of the canonical REGIONS."""
    f = (folder_name or "").lower()
    if "pochampally" in f or "telangana" in f:
        return "Telangana"
    if "mangalagiri" in f or "andhra" in f:
        return "Andhra Pradesh"
    if "ilkal" in f or "karnataka" in f:
        return "Karnataka"
    if "baluchari" in f or "bengal" in f:
        return "West Bengal"
    if "patola" in f or "gujarat" in f:
        return "Gujarat"
    if "kanchipuram" in f or "tamil" in f:
        return "Tamil Nadu"
    if "sambalpuri" in f or "odisha" in f:
        return "Odisha"
    if "mekhela" in f or "assam" in f:
        return "Assam"
    return "Other"


def hex_to_rgb01(hex_code: str | None) -> list[float]:
    """Convert '#RRGGBB' to normalized [r, g, b] in [0, 1]. Defaults to burgundy."""
    if not hex_code:
        return [104 / 255.0, 28 / 255.0, 43 / 255.0]
    cleaned = hex_code.strip().lstrip("#")
    if len(cleaned) != 6:
        return [104 / 255.0, 28 / 255.0, 43 / 255.0]
    try:
        r = int(cleaned[0:2], 16) / 255.0
        g = int(cleaned[2:4], 16) / 255.0
        b = int(cleaned[4:6], 16) / 255.0
        return [r, g, b]
    except ValueError:
        return [104 / 255.0, 28 / 255.0, 43 / 255.0]


def _one_hot(value: str | None, choices: list[str]) -> list[float]:
    vec = [0.0] * len(choices)
    if value in choices:
        vec[choices.index(value)] = 1.0
    else:
        vec[-1] = 1.0
    return vec


def encode_condition(
    region: str | None = "Telangana",
    dominant_hex: str | None = "#681C2B",
    symmetry_label: str | None = "Horizontal",
    density_label: str | None = "Medium",
) -> np.ndarray:
    """Encode regional style and visual attributes into a float32 condition vector of shape (COND_DIM,)."""
    canonical_region = region if region in REGIONS else folder_to_region(region)
    reg_vec = _one_hot(canonical_region, REGIONS)
    rgb = hex_to_rgb01(dominant_hex)
    sym = _one_hot(symmetry_label, SYMMETRY_LABELS)
    dens = _one_hot(density_label, DENSITY_LABELS)
    return np.asarray(reg_vec + rgb + sym + dens, dtype=np.float32)


def encode_manifest_row(row: dict[str, Any]) -> np.ndarray:
    """Encode a row from `data/processed/dataset_manifest.json` into a condition vector."""
    colors = row.get("dominant_colors") or []
    top_hex = colors[0].get("hex") if colors else "#681C2B"
    region = row.get("region_label") or folder_to_region(row.get("source_folder"))
    return encode_condition(
        region=region,
        dominant_hex=top_hex,
        symmetry_label=row.get("symmetry_label"),
        density_label=row.get("density_label"),
    )
