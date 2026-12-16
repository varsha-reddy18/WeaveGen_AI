"""Interactive non-destructive design editor endpoint."""
import base64
import io
from typing import Literal

import numpy as np
from fastapi import APIRouter, Depends, HTTPException, status
from PIL import Image, ImageEnhance
from pydantic import BaseModel, Field

from app.database.dependencies import CurrentUser, get_current_user
from app.utils.pattern_renderer import _apply_symmetry, render_preview_pattern

router = APIRouter(prefix="/api/editor", tags=["editor"])


class EditRequest(BaseModel):
    pattern_data_url: str | None = None
    motif: str = "Floral"
    colors: list[str] = Field(default_factory=lambda: ["#681C2B", "#C6A15B", "#FAF6EF"])
    symmetry: Literal["Horizontal", "Vertical", "Radial", "None"] = "Horizontal"
    pattern_density: Literal["Low", "Medium", "High"] = "Medium"
    mirror: Literal["None", "Horizontal", "Vertical"] = "None"
    motif_scale: float = Field(default=1.0, ge=0.5, le=2.0)
    contrast: float = Field(default=1.0, ge=0.5, le=2.0)
    brightness: float = Field(default=1.0, ge=0.5, le=1.8)
    regenerate_with_palette: bool = False


@router.post("/apply-changes")
def apply_changes(payload: EditRequest, _user: CurrentUser = Depends(get_current_user)):
    """Apply non-destructive edits and return the updated PNG data URL (original preserved client-side)."""
    if payload.regenerate_with_palette or not (payload.pattern_data_url and "," in payload.pattern_data_url):
        base_bytes = render_preview_pattern(
            motif=payload.motif,
            colors=payload.colors,
            symmetry=payload.symmetry,
            density=payload.pattern_density,
            size=256,
        )
    else:
        try:
            base_bytes = base64.b64decode(payload.pattern_data_url.split(",", 1)[1])
        except Exception as exc:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid image encoding") from exc

    img = Image.open(io.BytesIO(base_bytes)).convert("RGB")
    w, h = img.size

    # Motif scale / tile zoom
    if abs(payload.motif_scale - 1.0) > 0.01:
        tw = max(48, int(w / payload.motif_scale))
        th = max(48, int(h / payload.motif_scale))
        scaled = img.resize((tw, th), Image.Resampling.LANCZOS)
        canvas = Image.new("RGB", (w, h))
        for y in range(0, h, th):
            for x in range(0, w, tw):
                canvas.paste(scaled, (x, y))
        img = canvas

    if payload.mirror == "Horizontal":
        img = img.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    elif payload.mirror == "Vertical":
        img = img.transpose(Image.Transpose.FLIP_TOP_BOTTOM)

    img = _apply_symmetry(img, payload.symmetry)
    img = ImageEnhance.Contrast(img).enhance(payload.contrast)
    img = ImageEnhance.Brightness(img).enhance(payload.brightness)

    buf = io.BytesIO()
    img.save(buf, format="PNG")
    data_url = "data:image/png;base64," + base64.b64encode(buf.getvalue()).decode("ascii")
    return {"image_url": data_url, "applied": payload.model_dump(exclude={"pattern_data_url"})}
