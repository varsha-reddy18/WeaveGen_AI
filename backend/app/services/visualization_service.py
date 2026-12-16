"""Multi-region textile product visualization composer (OpenCV / Pillow).

Maps a generated pattern tile onto realistic garment silhouettes (Saree with
pleats + diagonal pallu + borders, Lehenga, Kurta/Other, Dupatta, Stole,
and Fabric bolt) with fold shading.
"""
import base64
import io
import numpy as np
from PIL import Image, ImageDraw, ImageEnhance, ImageOps


def _tile_to_size(tile: Image.Image, width: int, height: int, scale: float = 1.0) -> Image.Image:
    tw = max(24, int(tile.width * scale))
    th = max(24, int(tile.height * scale))
    resized = tile.resize((tw, th), Image.Resampling.LANCZOS)
    canvas = Image.new("RGB", (width, height))
    for y in range(0, height, th):
        for x in range(0, width, tw):
            canvas.paste(resized, (x, y))
    return canvas


def _apply_fold_shading(img: Image.Image, strength: float = 0.25, freq: float = 7.0) -> Image.Image:
    arr = np.asarray(img, dtype=np.float32)
    _, w, _ = arr.shape
    x = np.linspace(0, freq * np.pi, w, dtype=np.float32)
    shade = 1.0 - strength * 0.45 + (np.sin(x) * strength * 0.45)
    shaded = np.clip(arr * shade[None, :, None], 0, 255).astype(np.uint8)
    return Image.fromarray(shaded, mode="RGB")


def _make_border_strip(tile: Image.Image, width: int, height: int, gold=(198, 161, 91)) -> Image.Image:
    strip = _tile_to_size(ImageEnhance.Contrast(tile).enhance(1.25), width, height, scale=0.45)
    draw = ImageDraw.Draw(strip)
    draw.rectangle([0, 0, width, 4], fill=gold)
    draw.rectangle([0, height - 4, width, height], fill=gold)
    return strip


def _make_pallu(tile: Image.Image, width: int, height: int, gold=(198, 161, 91)) -> Image.Image:
    pallu = _tile_to_size(ImageEnhance.Color(tile).enhance(1.25), width, height, scale=0.65)
    draw = ImageDraw.Draw(pallu)
    for y in (12, 22, height - 22, height - 12):
        draw.line([(0, y), (width, y)], fill=gold, width=3)
    return pallu


def _draw_saree_silhouette(tile: Image.Image, bg: Image.Image, region: str) -> Image.Image:
    """Compose a draped 6-yard Saree silhouette (blouse, pleated skirt, diagonal pallu, zari border)."""
    w, h = bg.size  # 760 x 520
    gold = (198, 161, 91)

    # 1. Blouse torso silhouette
    blouse_tex = _apply_fold_shading(_tile_to_size(ImageEnhance.Brightness(tile).enhance(0.85), w, h, scale=0.5), 0.18, 4.0)
    blouse_mask = Image.new("L", (w, h), 0)
    bd = ImageDraw.Draw(blouse_mask)
    bd.polygon([(315, 70), (445, 70), (465, 115), (435, 130), (430, 185), (330, 185), (325, 130), (295, 115)], fill=255)
    # Neckline cutout
    bd.pieslice([352, 52, 408, 102], 0, 180, fill=0)
    bg.paste(blouse_tex, (0, 0), blouse_mask)

    # 2. Pleated lower saree skirt
    skirt_tex = _tile_to_size(tile, w, h, scale=0.55)
    bot_border = _make_border_strip(tile, w, 46, gold=gold)
    skirt_tex.paste(bot_border, (0, 424))
    skirt_tex = _apply_fold_shading(skirt_tex, strength=0.34, freq=14.0)

    skirt_mask = Image.new("L", (w, h), 0)
    sd = ImageDraw.Draw(skirt_mask)
    sd.polygon([(325, 180), (435, 180), (475, 470), (285, 470)], fill=255)
    bg.paste(skirt_tex, (0, 0), skirt_mask)

    # 3. Diagonal draped pallu across shoulder & hanging panel
    pallu_tex = _make_pallu(tile, w, h, gold=gold)
    pallu_tex = _apply_fold_shading(pallu_tex, strength=0.24, freq=8.0)
    pallu_mask = Image.new("L", (w, h), 0)
    pd = ImageDraw.Draw(pallu_mask)
    # Diagonal drape from left waist to right shoulder + hanging pallu tail
    pd.polygon([(295, 295), (410, 72), (455, 78), (475, 455), (395, 455), (395, 215), (315, 330)], fill=255)
    bg.paste(pallu_tex, (0, 0), pallu_mask)

    # Gold border highlight along diagonal pallu edge
    draw = ImageDraw.Draw(bg)
    draw.line([(295, 295), (410, 72)], fill=gold, width=4)
    draw.line([(455, 78), (475, 455)], fill=gold, width=4)
    draw.text((24, 488), f"Saree Draping  |  {region}", fill=(104, 28, 43))
    return bg


def _draw_kurta_silhouette(tile: Image.Image, bg: Image.Image, region: str) -> Image.Image:
    w, h = bg.size
    gold = (198, 161, 91)
    tex = _tile_to_size(tile, w, h, scale=0.55)
    hem = _make_border_strip(tile, w, 40, gold=gold)
    tex.paste(hem, (0, 415))
    tex = _apply_fold_shading(tex, strength=0.22, freq=6.0)

    mask = Image.new("L", (w, h), 0)
    d = ImageDraw.Draw(mask)
    # Kurta torso + sleeves
    d.polygon([
        (330, 75), (430, 75), (505, 195), (465, 215), (440, 145),
        (455, 455), (305, 455), (320, 145), (295, 215), (255, 195),
    ], fill=255)
    d.pieslice([356, 62, 404, 96], 0, 180, fill=0)
    bg.paste(tex, (0, 0), mask)
    draw = ImageDraw.Draw(bg)
    draw.line([(380, 96), (380, 175)], fill=gold, width=4)
    draw.text((24, 488), f"Kurta Silhouette  |  {region}", fill=(104, 28, 43))
    return bg


def render_product_view(
    pattern_png: bytes,
    product_type: str = "Saree",
    view: str = "Full View",
    region: str = "Telangana (Pochampally)",
) -> bytes:
    """Compose a realistic multi-region textile view and return PNG bytes."""
    tile = Image.open(io.BytesIO(pattern_png)).convert("RGB")
    bg = Image.new("RGB", (760, 520), (250, 246, 239))
    draw = ImageDraw.Draw(bg)

    if view == "Close-up View":
        crop = _apply_fold_shading(_tile_to_size(tile, 760, 520, scale=1.4), strength=0.14, freq=5.0)
        out = crop
    elif view == "Border View":
        body = _tile_to_size(tile, 760, 320, scale=0.85)
        border = _make_border_strip(tile, 760, 200)
        canvas = Image.new("RGB", (760, 520))
        canvas.paste(body, (0, 0))
        canvas.paste(border, (0, 320))
        out = _apply_fold_shading(canvas, strength=0.14, freq=4.0)
    elif view == "Pallu View":
        pallu = _make_pallu(tile, 760, 520)
        out = _apply_fold_shading(pallu, strength=0.18, freq=6.0)
    elif view == "Body View":
        body = _tile_to_size(tile, 760, 520, scale=0.65)
        out = _apply_fold_shading(body, strength=0.16, freq=5.0)
    else:
        if product_type == "Saree":
            out = _draw_saree_silhouette(tile, bg, region)
        elif product_type == "Other":
            out = _draw_kurta_silhouette(tile, bg, region)
        elif product_type in ("Dupatta", "Stole"):
            w, h = (640, 250) if product_type == "Dupatta" else (620, 200)
            body = _tile_to_size(tile, w - 120, h - 44, scale=0.5)
            end_l = _make_pallu(tile, 60, h)
            end_r = _make_pallu(tile, 60, h)
            b_top = _make_border_strip(tile, w - 120, 22)
            b_bot = _make_border_strip(tile, w - 120, 22)
            garment = Image.new("RGB", (w, h))
            garment.paste(end_l, (0, 0))
            garment.paste(b_top, (60, 0))
            garment.paste(body, (60, 22))
            garment.paste(b_bot, (60, h - 22))
            garment.paste(end_r, (w - 60, 0))
            garment = _apply_fold_shading(garment, strength=0.22, freq=7.0)
            px, py = (760 - w) // 2, (520 - h) // 2
            bg.paste(garment, (px, py))
            draw.rectangle([px, py, px + w, py + h], outline=(198, 161, 91), width=2)
            draw.text((px, py + h + 14), f"{product_type}  |  {region}", fill=(104, 28, 43))
            out = bg
        elif product_type == "Lehenga":
            skirt = _tile_to_size(tile, 560, 380, scale=0.55)
            border = _make_border_strip(tile, 560, 72)
            skirt.paste(border, (0, 308))
            skirt = _apply_fold_shading(skirt, strength=0.28, freq=9.0)
            mask = Image.new("L", (560, 380), 0)
            mdraw = ImageDraw.Draw(mask)
            mdraw.polygon([(170, 0), (390, 0), (560, 380), (0, 380)], fill=255)
            bg.paste(skirt, (100, 60), mask)
            draw.polygon([(270, 60), (490, 60), (660, 440), (100, 440)], outline=(198, 161, 91), width=3)
            draw.text((100, 460), f"Lehenga Flare Panel  |  {region}", fill=(104, 28, 43))
            out = bg
        else:  # Fabric (Meter)
            bolt = _tile_to_size(tile, 600, 380, scale=0.6)
            bolt = _apply_fold_shading(bolt, strength=0.14, freq=5.0)
            bolt = ImageOps.expand(bolt, border=3, fill=(198, 161, 91))
            bg.paste(bolt, (77, 67))
            draw.text((80, 462), f"{product_type} Swatch  |  {region}", fill=(104, 28, 43))
            out = bg

    buf = io.BytesIO()
    out.save(buf, format="PNG")
    return buf.getvalue()


def png_bytes_to_data_url(data: bytes) -> str:
    return "data:image/png;base64," + base64.b64encode(data).decode("ascii")
