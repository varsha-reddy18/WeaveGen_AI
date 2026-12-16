"""Deterministic Pillow/NumPy handloom motif renderer.

Used ONLY for clearly-labeled workflow previews when no trained cGAN checkpoint
is present yet, and for unit-testing visualization/analysis pipelines.
Never presented as trained cGAN output.
"""
import io
import math
import numpy as np
from PIL import Image, ImageDraw


def _hex_to_rgb(hex_code: str, fallback=(104, 28, 43)) -> tuple[int, int, int]:
    cleaned = (hex_code or "").strip().lstrip("#")
    if len(cleaned) != 6:
        return fallback
    try:
        return (int(cleaned[0:2], 16), int(cleaned[2:4], 16), int(cleaned[4:6], 16))
    except ValueError:
        return fallback


def _apply_symmetry(img: Image.Image, symmetry: str) -> Image.Image:
    w, h = img.size
    if symmetry == "Horizontal":
        left = img.crop((0, 0, w // 2, h))
        out = img.copy()
        out.paste(left, (0, 0))
        out.paste(left.transpose(Image.Transpose.FLIP_LEFT_RIGHT), (w // 2, 0))
        return out
    if symmetry == "Vertical":
        top = img.crop((0, 0, w, h // 2))
        out = img.copy()
        out.paste(top, (0, 0))
        out.paste(top.transpose(Image.Transpose.FLIP_TOP_BOTTOM), (0, h // 2))
        return out
    if symmetry == "Radial":
        quad = img.crop((0, 0, w // 2, h // 2))
        out = img.copy()
        out.paste(quad, (0, 0))
        out.paste(quad.transpose(Image.Transpose.FLIP_LEFT_RIGHT), (w // 2, 0))
        out.paste(quad.transpose(Image.Transpose.FLIP_TOP_BOTTOM), (0, h // 2))
        out.paste(
            quad.transpose(Image.Transpose.FLIP_LEFT_RIGHT).transpose(Image.Transpose.FLIP_TOP_BOTTOM),
            (w // 2, h // 2),
        )
        return out
    return img


def _add_weave_texture(arr: np.ndarray, strength: float = 0.06) -> np.ndarray:
    h, w, _ = arr.shape
    y = np.arange(h)[:, None]
    x = np.arange(w)[None, :]
    warp = ((x % 4 == 0).astype(np.float32) - 0.5) * 2.0
    weft = ((y % 4 == 0).astype(np.float32) - 0.5) * 2.0
    weave = (warp + weft) * 0.5 * strength * 255.0
    return np.clip(arr.astype(np.float32) + weave[:, :, None], 0, 255).astype(np.uint8)


def render_preview_pattern(
    motif: str = "Floral",
    colors: list[str] | None = None,
    symmetry: str = "Horizontal",
    density: str = "Medium",
    seed: int = 0,
    size: int = 256,
) -> bytes:
    """Render a crisp, seeded textile tile as PNG bytes using the requested conditions."""
    palette_hex = colors if colors and len(colors) >= 2 else ["#681C2B", "#C6A15B", "#FAF6EF"]
    palette = [_hex_to_rgb(c) for c in palette_hex]
    bg = palette[0]
    accent = palette[1]
    alt = palette[2] if len(palette) > 2 else (250, 246, 239)
    rng = np.random.default_rng(seed)

    img = Image.new("RGB", (size, size), bg)
    draw = ImageDraw.Draw(img)

    step_map = {"Low": 64, "Medium": 42, "High": 28}
    step = step_map.get(density, 42)
    jitter = int(rng.integers(-4, 5))

    for row_idx, y in enumerate(range(step // 2, size, step)):
        offset = (step // 2) if (row_idx % 2 == 1 and motif != "Geometric") else 0
        for x in range(offset + step // 2, size + step, step):
            r = max(6, int(step * (0.28 + rng.uniform(-0.04, 0.06))))
            cx, cy = x + jitter, y + jitter
            if motif in ("Geometric", "Traditional"):
                pts = [(cx, cy - r), (cx + r, cy), (cx, cy + r), (cx - r, cy)]
                draw.polygon(pts, fill=accent, outline=alt)
                ir = max(3, r // 2)
                draw.polygon([(cx, cy - ir), (cx + ir, cy), (cx, cy + ir), (cx - ir, cy)], fill=alt)
            elif motif == "Temple":
                draw.polygon([(cx, cy - r), (cx + r, cy + r // 2), (cx - r, cy + r // 2)], fill=accent, outline=alt)
                draw.rectangle([cx - r // 3, cy + r // 2, cx + r // 3, cy + r], fill=alt)
            elif motif == "Paisley":
                draw.ellipse([cx - r, cy - r, cx + r // 2, cy + r], fill=accent, outline=alt)
                draw.ellipse([cx - r // 2, cy - r // 2, cx + r // 3, cy + r // 3], fill=alt)
                draw.arc([cx - r, cy - r, cx + r, cy + r], start=200, end=350, fill=alt, width=2)
            elif motif == "Abstract":
                draw.rectangle([cx - r, cy - r // 2, cx + r, cy + r // 2], fill=accent, outline=alt)
                draw.ellipse([cx - r // 2, cy - r, cx + r // 2, cy + r], outline=alt, width=2)
            elif motif == "Butta":
                draw.ellipse([cx - r // 2, cy - r // 2, cx + r // 2, cy + r // 2], fill=accent, outline=alt)
                draw.ellipse([cx - 3, cy - 3, cx + 3, cy + 3], fill=alt)
            else:  # Floral
                for k in range(6):
                    ang = k * (math.pi / 3.0) + seed * 0.2
                    px = cx + int(math.cos(ang) * r * 0.6)
                    py = cy + int(math.sin(ang) * r * 0.6)
                    pr = max(3, r // 3)
                    draw.ellipse([px - pr, py - pr, px + pr, py + pr], fill=accent)
                draw.ellipse([cx - r // 3, cy - r // 3, cx + r // 3, cy + r // 3], fill=alt)

    # Woven border frame accents
    border_col = alt if len(palette) < 4 else palette[3]
    draw.rectangle([0, 0, size - 1, 6], fill=border_col)
    draw.rectangle([0, size - 7, size - 1, size - 1], fill=border_col)

    img = _apply_symmetry(img, symmetry)
    arr = _add_weave_texture(np.asarray(img))
    out = Image.fromarray(arr, mode="RGB")

    buf = io.BytesIO()
    out.save(buf, format="PNG")
    return buf.getvalue()
