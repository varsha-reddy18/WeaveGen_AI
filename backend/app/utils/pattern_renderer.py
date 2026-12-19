"""Deterministic Pillow/NumPy handloom textile renderer.

Renders diverse, multi-zone handloom compositions with clearly visible
Top/Bottom Borders, Main Body, and Decorative Pallu sections.
Used ONLY for clearly-labeled workflow previews when no trained cGAN checkpoint
is present, and for unit-testing analysis/visualization pipelines.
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


def _add_weave_texture(arr: np.ndarray, strength: float = 0.07) -> np.ndarray:
    h, w, _ = arr.shape
    y = np.arange(h)[:, None]
    x = np.arange(w)[None, :]
    warp = ((x % 4 == 0).astype(np.float32) - 0.5) * 2.0
    weft = ((y % 4 == 0).astype(np.float32) - 0.5) * 2.0
    weave = (warp + weft) * 0.5 * strength * 255.0
    return np.clip(arr.astype(np.float32) + weave[:, :, None], 0, 255).astype(np.uint8)


def _draw_motif(draw: ImageDraw.ImageDraw, motif: str, cx: int, cy: int, r: int, accent, alt, variant: int):
    if motif in ("Geometric", "Traditional"):
        pts = [(cx, cy - r), (cx + r, cy), (cx, cy + r), (cx - r, cy)]
        draw.polygon(pts, fill=accent, outline=alt)
        ir = max(3, r // 2)
        if variant % 2 == 0:
            draw.polygon([(cx, cy - ir), (cx + ir, cy), (cx, cy + ir), (cx - ir, cy)], fill=alt)
        else:
            draw.rectangle([cx - ir, cy - ir, cx + ir, cy + ir], fill=alt)
    elif motif == "Temple":
        draw.polygon([(cx, cy - r), (cx + r, cy + r // 2), (cx - r, cy + r // 2)], fill=accent, outline=alt)
        draw.rectangle([cx - r // 3, cy + r // 2, cx + r // 3, cy + r], fill=alt)
    elif motif == "Paisley":
        draw.ellipse([cx - r, cy - r, cx + r // 2, cy + r], fill=accent, outline=alt)
        draw.ellipse([cx - r // 2, cy - r // 2, cx + r // 3, cy + r // 3], fill=alt)
        draw.arc([cx - r, cy - r, cx + r, cy + r], start=200, end=350, fill=alt, width=2)
    elif motif == "Abstract":
        if variant % 2 == 0:
            draw.rectangle([cx - r, cy - r // 2, cx + r, cy + r // 2], fill=accent, outline=alt)
            draw.ellipse([cx - r // 2, cy - r, cx + r // 2, cy + r], outline=alt, width=2)
        else:
            draw.polygon([(cx - r, cy + r // 2), (cx, cy - r), (cx + r, cy + r // 2)], outline=alt, fill=accent)
    elif motif == "Butta":
        draw.ellipse([cx - r // 2, cy - r // 2, cx + r // 2, cy + r // 2], fill=accent, outline=alt)
        draw.ellipse([cx - 3, cy - 3, cx + 3, cy + 3], fill=alt)
    else:  # Floral
        petals = 5 + (variant % 4)
        for k in range(petals):
            ang = k * (2 * math.pi / petals) + variant * 0.3
            px = cx + int(math.cos(ang) * r * 0.62)
            py = cy + int(math.sin(ang) * r * 0.62)
            pr = max(3, r // 3)
            draw.ellipse([px - pr, py - pr, px + pr, py + pr], fill=accent)
        draw.ellipse([cx - r // 3, cy - r // 3, cx + r // 3, cy + r // 3], fill=alt)


def render_preview_pattern(
    motif: str = "Floral",
    colors: list[str] | None = None,
    symmetry: str = "Horizontal",
    density: str = "Medium",
    seed: int = 0,
    size: int = 256,
) -> bytes:
    """Render a diverse, multi-zone (Border + Body + Pallu) textile preview as PNG bytes."""
    palette_hex = colors if colors and len(colors) >= 2 else ["#681C2B", "#C6A15B", "#FAF6EF"]
    palette = [_hex_to_rgb(c) for c in palette_hex]
    rng = np.random.default_rng(seed)

    # Rotate palette roles by variation seed so each variation has a distinct colorway feel
    rot = seed % len(palette)
    bg = palette[rot]
    accent = palette[(rot + 1) % len(palette)]
    alt = palette[(rot + 2) % len(palette)] if len(palette) > 2 else (250, 246, 239)
    zari = (198, 161, 91)

    img = Image.new("RGB", (size, size), bg)
    draw = ImageDraw.Draw(img)

    # Zone geometry: Top/Bottom Borders + Body + Right-side Pallu
    border_h = max(18, int(size * (0.11 + (seed % 3) * 0.02)))
    pallu_w = max(36, int(size * (0.22 + (seed % 2) * 0.04)))
    body_w = size - pallu_w
    body_top = border_h
    body_bot = size - border_h

    # 1. Optional subtle check / stripe weave in Body for variation diversity
    if seed % 3 == 1:
        for gx in range(0, body_w, 24):
            draw.line([(gx, body_top), (gx, body_bot)], fill=alt, width=1)
    elif seed % 3 == 2:
        for gy in range(body_top, body_bot, 24):
            draw.line([(0, gy), (body_w, gy)], fill=alt, width=1)

    # 2. Body motifs with seed-driven scale & offset
    step_map = {"Low": 56, "Medium": 38, "High": 26}
    step = max(20, step_map.get(density, 38) + int((seed % 3 - 1) * 4))
    sub_motifs = [motif, "Butta", "Diamond" if motif != "Geometric" else "Floral"]
    active_motif = sub_motifs[seed % len(sub_motifs)] if seed % 4 == 3 else motif

    for row_idx, y in enumerate(range(body_top + step // 2, body_bot, step)):
        offset = (step // 2) if (row_idx % 2 == 1 and seed % 2 == 0) else 0
        for x in range(offset + step // 2, body_w, step):
            r = max(5, int(step * (0.26 + rng.uniform(-0.04, 0.07))))
            _draw_motif(draw, active_motif, x, y, r, accent, alt, variant=seed + row_idx)

    # 3. Top & Bottom Temple / Zari Borders
    for by in (0, body_bot):
        draw.rectangle([0, by, size, by + border_h], fill=accent)
        draw.line([(0, by + 2), (size, by + 2)], fill=zari, width=2)
        draw.line([(0, by + border_h - 3), (size, by + border_h - 3)], fill=zari, width=2)
        t_step = 16
        for tx in range(t_step // 2, size, t_step):
            if by == 0:
                draw.polygon([(tx, by + border_h - 4), (tx - 6, by + 5), (tx + 6, by + 5)], fill=bg, outline=zari)
            else:
                draw.polygon([(tx, by + 4), (tx - 6, by + border_h - 5), (tx + 6, by + border_h - 5)], fill=bg, outline=zari)

    # 4. Rich Decorative Pallu Panel on right edge
    draw.rectangle([body_w, body_top, size, body_bot], fill=alt)
    draw.line([(body_w, body_top), (body_w, body_bot)], fill=zari, width=3)
    draw.line([(body_w + 6, body_top), (body_w + 6, body_bot)], fill=bg, width=2)
    p_step = max(24, step - 6)
    for py in range(body_top + p_step // 2, body_bot, p_step):
        _draw_motif(draw, motif, body_w + pallu_w // 2, py, max(7, p_step // 3), bg, zari, variant=seed + 1)

    # Apply requested symmetry to the body region only so Border & Pallu stay crisp
    body_crop = img.crop((0, body_top, body_w, body_bot))
    body_sym = _apply_symmetry(body_crop, symmetry)
    img.paste(body_sym, (0, body_top))

    arr = _add_weave_texture(np.asarray(img))
    out = Image.fromarray(arr, mode="RGB")

    buf = io.BytesIO()
    out.save(buf, format="PNG")
    return buf.getvalue()
