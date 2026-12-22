"""Multi-region textile product visualization composer (OpenCV / Pillow).

Maps a generated pattern tile onto realistic garment silhouettes (Saree with
pleats + diagonal pallu + borders, Lehenga, Kurta/Other, Dupatta, Stole,
and Fabric bolt) with fold shading.
"""
import base64
import io
import numpy as np
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageOps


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


def _draw_mannequin_base(bg: Image.Image, show_stand: bool = True) -> Image.Image:
    """Draw a studio dressmaker mannequin (wooden finial, linen neck/shoulders, and stand)."""
    w, h = bg.size  # 760 x 520
    cx = w // 2  # 380

    # Soft studio floor shadow
    shadow = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    sdraw = ImageDraw.Draw(shadow)
    sdraw.ellipse([cx - 105, 466, cx + 105, 494], fill=(80, 62, 48, 42))
    shadow = shadow.filter(ImageFilter.GaussianBlur(8))
    bg_rgba = bg.convert("RGBA")
    bg_rgba = Image.alpha_composite(bg_rgba, shadow)
    bg = bg_rgba.convert("RGB")

    draw = ImageDraw.Draw(bg)

    if show_stand:
        # Brass/wood pole & tripod base
        draw.rectangle([cx - 4, 435, cx + 4, 476], fill=(120, 88, 56))
        draw.polygon([(cx - 48, 482), (cx + 48, 482), (cx + 12, 472), (cx - 12, 472)], fill=(96, 68, 42))

    # Wooden neck cap / finial knob
    draw.ellipse([cx - 11, 22, cx + 11, 36], fill=(138, 98, 60), outline=(96, 68, 42), width=1)
    draw.rectangle([cx - 18, 34, cx + 18, 44], fill=(166, 124, 82), outline=(112, 80, 48), width=1)

    # Linen mannequin neck & upper chest/shoulders
    linen = (232, 222, 206)
    linen_shade = (210, 198, 180)
    # Neck column
    draw.polygon([(cx - 16, 44), (cx + 16, 44), (cx + 24, 72), (cx - 24, 72)], fill=linen, outline=linen_shade)
    # Shoulders & upper bust
    draw.polygon([
        (cx - 24, 72), (cx + 24, 72),
        (cx + 82, 92), (cx + 76, 122),
        (cx + 56, 188), (cx - 56, 188),
        (cx - 76, 122), (cx - 82, 92),
    ], fill=linen, outline=linen_shade)
    # Subtle mannequin center seam
    draw.line([(cx, 46), (cx, 185)], fill=(198, 184, 165), width=1)
    return bg


def _draw_saree_silhouette(tile: Image.Image, bg: Image.Image, region: str) -> Image.Image:
    """Compose a draped 6-yard Saree on a studio dressmaker mannequin."""
    w, h = bg.size  # 760 x 520
    cx = w // 2
    gold = (198, 161, 91)
    bg = _draw_mannequin_base(bg, show_stand=False)

    # 1. Fitted blouse on mannequin torso + short sleeves
    blouse_tex = _apply_fold_shading(_tile_to_size(ImageEnhance.Brightness(tile).enhance(0.84), w, h, scale=0.45), 0.16, 4.0)
    blouse_mask = Image.new("L", (w, h), 0)
    bd = ImageDraw.Draw(blouse_mask)
    bd.polygon([
        (cx - 64, 84), (cx + 64, 84),
        (cx + 88, 124), (cx + 60, 136),
        (cx + 52, 186), (cx - 52, 186),
        (cx - 60, 136), (cx - 88, 124),
    ], fill=255)
    # Neckline cutout showing linen mannequin chest
    bd.pieslice([cx - 32, 62, cx + 32, 114], 0, 180, fill=0)
    bg.paste(blouse_tex, (0, 0), blouse_mask)

    # 2. Pleated lower saree skirt draped over mannequin lower frame
    skirt_tex = _tile_to_size(tile, w, h, scale=0.55)
    bot_border = _make_border_strip(tile, w, 46, gold=gold)
    skirt_tex.paste(bot_border, (0, 424))
    skirt_tex = _apply_fold_shading(skirt_tex, strength=0.34, freq=14.0)

    skirt_mask = Image.new("L", (w, h), 0)
    sd = ImageDraw.Draw(skirt_mask)
    sd.polygon([(cx - 54, 184), (cx + 54, 184), (cx + 96, 470), (cx - 96, 470)], fill=255)
    bg.paste(skirt_tex, (0, 0), skirt_mask)

    # 3. Diagonal draped pallu across shoulder & hanging panel with tassels
    pallu_tex = _make_pallu(tile, w, h, gold=gold)
    pallu_tex = _apply_fold_shading(pallu_tex, strength=0.24, freq=8.0)
    pallu_mask = Image.new("L", (w, h), 0)
    pd = ImageDraw.Draw(pallu_mask)
    pd.polygon([(cx - 84, 296), (cx + 28, 76), (cx + 76, 84), (cx + 96, 456), (cx + 16, 456), (cx + 16, 218), (cx - 64, 332)], fill=255)
    bg.paste(pallu_tex, (0, 0), pallu_mask)

    draw = ImageDraw.Draw(bg)
    draw.line([(cx - 84, 296), (cx + 28, 76)], fill=gold, width=4)
    draw.line([(cx + 76, 84), (cx + 96, 456)], fill=gold, width=4)
    # Pallu tassels
    for tx in range(cx + 20, cx + 96, 8):
        draw.line([(tx, 456), (tx - 2, 472)], fill=gold, width=2)
    draw.text((24, 488), f"Saree Mannequin Draping  |  {region}", fill=(104, 28, 43))
    return bg


def _draw_kurta_silhouette(tile: Image.Image, bg: Image.Image, region: str) -> Image.Image:
    w, h = bg.size
    cx = w // 2
    gold = (198, 161, 91)
    bg = _draw_mannequin_base(bg, show_stand=True)
    tex = _tile_to_size(tile, w, h, scale=0.55)
    hem = _make_border_strip(tile, w, 40, gold=gold)
    tex.paste(hem, (0, 405))
    tex = _apply_fold_shading(tex, strength=0.22, freq=6.0)

    mask = Image.new("L", (w, h), 0)
    d = ImageDraw.Draw(mask)
    d.polygon([
        (cx - 52, 82), (cx + 52, 82), (cx + 126, 200), (cx + 86, 220), (cx + 60, 152),
        (cx + 76, 445), (cx - 76, 445), (cx - 60, 152), (cx - 86, 220), (cx - 126, 200),
    ], fill=255)
    d.pieslice([cx - 24, 68, cx + 24, 104], 0, 180, fill=0)
    bg.paste(tex, (0, 0), mask)
    draw = ImageDraw.Draw(bg)
    draw.line([(cx, 104), (cx, 182)], fill=gold, width=4)
    draw.text((24, 488), f"Kurta Mannequin Silhouette  |  {region}", fill=(104, 28, 43))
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
            bg = _draw_mannequin_base(bg, show_stand=True)
            draw = ImageDraw.Draw(bg)
            cx = 380
            gold = (198, 161, 91)
            # Drape dupatta/stole over mannequin shoulders down both sides
            drape_tex = _apply_fold_shading(_tile_to_size(tile, 760, 520, scale=0.5), strength=0.24, freq=8.0)
            drape_mask = Image.new("L", (760, 520), 0)
            dd = ImageDraw.Draw(drape_mask)
            # Left & right shoulder scarf panels + neck wrap
            dd.polygon([(cx - 64, 84), (cx - 26, 78), (cx - 20, 415), (cx - 82, 415)], fill=255)
            dd.polygon([(cx + 26, 78), (cx + 64, 84), (cx + 82, 415), (cx + 20, 415)], fill=255)
            dd.polygon([(cx - 56, 84), (cx + 56, 84), (cx + 38, 152), (cx - 38, 152)], fill=255)
            bg.paste(drape_tex, (0, 0), drape_mask)
            draw.line([(cx - 82, 415), (cx - 20, 415)], fill=gold, width=4)
            draw.line([(cx + 20, 415), (cx + 82, 415)], fill=gold, width=4)
            draw.text((24, 488), f"{product_type} Mannequin Draping  |  {region}", fill=(104, 28, 43))
            out = bg
        elif product_type == "Lehenga":
            bg = _draw_mannequin_base(bg, show_stand=False)
            draw = ImageDraw.Draw(bg)
            cx = 380
            gold = (198, 161, 91)
            # Choli (blouse) on mannequin upper torso
            choli_tex = _apply_fold_shading(_tile_to_size(ImageEnhance.Brightness(tile).enhance(0.88), 760, 520, scale=0.45), 0.16, 4.0)
            choli_mask = Image.new("L", (760, 520), 0)
            cd = ImageDraw.Draw(choli_mask)
            cd.polygon([(cx - 60, 84), (cx + 60, 84), (cx + 50, 165), (cx - 50, 165)], fill=255)
            cd.pieslice([cx - 28, 66, cx + 28, 110], 0, 180, fill=0)
            bg.paste(choli_tex, (0, 0), choli_mask)
            # Flared Lehenga skirt
            skirt = _tile_to_size(tile, 320, 290, scale=0.55)
            border = _make_border_strip(tile, 320, 54)
            skirt.paste(border, (0, 236))
            skirt = _apply_fold_shading(skirt, strength=0.28, freq=10.0)
            mask = Image.new("L", (320, 290), 0)
            mdraw = ImageDraw.Draw(mask)
            mdraw.polygon([(110, 0), (210, 0), (320, 290), (0, 290)], fill=255)
            bg.paste(skirt, (cx - 160, 178), mask)
            draw.polygon([(cx - 50, 178), (cx + 50, 178), (cx + 160, 468), (cx - 160, 468)], outline=gold, width=3)
            draw.text((24, 488), f"Lehenga Mannequin Draping  |  {region}", fill=(104, 28, 43))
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
