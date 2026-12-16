"""Dataset inventory and admin annotation verification endpoints."""
import json
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel

from app.ai.annotation import verify_annotation
from app.database.dependencies import CurrentUser, get_current_user, require_roles

router = APIRouter(prefix="/api/dataset", tags=["dataset"])

MANIFEST_PATH = Path("..") / "data" / "processed" / "dataset_manifest.json"


def _resolve_manifest() -> Path:
    if MANIFEST_PATH.exists():
        return MANIFEST_PATH
    alt = Path("data/processed/dataset_manifest.json")
    return alt


class AnnotateRequest(BaseModel):
    motif_label: str | None = None
    region_label: str | None = None
    symmetry_label: str | None = None
    density_label: str | None = None
    notes: str | None = None


@router.get("/inventory")
def get_inventory(user: CurrentUser = Depends(get_current_user)):
    """Return Neural-Loom dataset summary and annotation verification counts."""
    path = _resolve_manifest()
    if not path.exists():
        return {"total": 0, "verified": 0, "folders": {}, "items": []}

    data = json.loads(path.read_text(encoding="utf-8"))
    folders: dict[str, int] = {}
    verified_count = 0
    for row in data:
        f = row.get("source_folder", "unknown")
        folders[f] = folders.get(f, 0) + 1
        if row.get("verified"):
            verified_count += 1

    return {
        "total": len(data),
        "verified": verified_count,
        "folders": folders,
        "items": data[:50],
    }


@router.post("/annotate/{image_id}")
def annotate_image(
    image_id: str,
    payload: AnnotateRequest,
    _admin: CurrentUser = Depends(require_roles("admin")),
):
    """Verify and update dataset image annotations (Admin only)."""
    path = _resolve_manifest()
    if not path.exists():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Dataset manifest not generated yet")
    try:
        updated = verify_annotation(
            path,
            image_id=image_id,
            motif_label=payload.motif_label,
            region_label=payload.region_label,
            symmetry_label=payload.symmetry_label,
            density_label=payload.density_label,
            notes=payload.notes,
        )
        return updated
    except KeyError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
