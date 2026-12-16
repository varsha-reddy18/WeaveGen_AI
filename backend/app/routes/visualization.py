"""Product visualization endpoint (multi-region Saree / Dupatta / Stole / Lehenga / Fabric)."""
import base64
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel

from app.database.dependencies import CurrentUser, get_current_user
from app.services.visualization_service import png_bytes_to_data_url, render_product_view
from app.utils.pattern_renderer import render_preview_pattern

router = APIRouter(prefix="/api/visualization", tags=["visualization"])


class VisualizeRequest(BaseModel):
    pattern_data_url: str | None = None
    motif: str = "Floral"
    colors: list[str] = ["#681C2B", "#C6A15B", "#FAF6EF"]
    symmetry: str = "Horizontal"
    pattern_density: str = "Medium"
    product_type: Literal["Saree", "Dupatta", "Fabric (Meter)", "Stole", "Lehenga", "Other"] = "Saree"
    region: str = "Telangana (Pochampally)"
    view: Literal["Full View", "Close-up View", "Pallu View", "Border View", "Body View"] = "Full View"


@router.post("/render")
def render_visualization(payload: VisualizeRequest, _user: CurrentUser = Depends(get_current_user)):
    """Apply a generated pattern to the chosen textile product and view region."""
    pattern_bytes: bytes
    if payload.pattern_data_url and "," in payload.pattern_data_url:
        try:
            pattern_bytes = base64.b64decode(payload.pattern_data_url.split(",", 1)[1])
        except Exception as exc:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid pattern image encoding",
            ) from exc
    else:
        pattern_bytes = render_preview_pattern(
            motif=payload.motif,
            colors=payload.colors,
            symmetry=payload.symmetry,
            density=payload.pattern_density,
        )

    rendered = render_product_view(
        pattern_bytes,
        product_type=payload.product_type,
        view=payload.view,
        region=payload.region,
    )
    return {
        "image_url": png_bytes_to_data_url(rendered),
        "product_type": payload.product_type,
        "region": payload.region,
        "view": payload.view,
    }
