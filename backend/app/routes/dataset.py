"""Dataset inventory, random sampling, and admin annotation verification endpoints."""
import base64
import io
import json
import random
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException, Query, status
from PIL import Image
from pydantic import BaseModel

from app.ai.annotation import verify_annotation
from app.ai.conditions import folder_to_region
from app.database.dependencies import CurrentUser, get_current_user, require_roles

router = APIRouter(prefix="/api/dataset", tags=["dataset"])

MANIFEST_PATH = Path("..") / "data" / "processed" / "dataset_manifest.json"
DATASET_ROOT = Path("..") / "data" / "neural_loom"


def _resolve_manifest() -> Path:
    if MANIFEST_PATH.exists():
        return MANIFEST_PATH
    return Path("data/processed/dataset_manifest.json")


def _resolve_dataset_root() -> Path:
    if DATASET_ROOT.exists():
        return DATASET_ROOT
    return Path("data/neural_loom")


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


@router.get("/sample")
def get_random_sample(
    region: str | None = Query(default=None),
    exclude_id: str | None = Query(default=None),
    _user: CurrentUser = Depends(get_current_user),
):
    """Return a random image from the local Neural-Loom dataset, avoiding `exclude_id`."""
    manifest_path = _resolve_manifest()
    dataset_root = _resolve_dataset_root()
    if not manifest_path.exists() or not dataset_root.exists():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Dataset images are not available on this server.",
        )

    rows = json.loads(manifest_path.read_text(encoding="utf-8"))
    if not rows:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Dataset manifest is empty.")

    candidates = rows
    if region and region.strip().lower() != "other":
        reg_lower = region.strip().lower()
        regional = [
            r for r in rows
            if folder_to_region(r.get("source_folder")).lower() == reg_lower
            or reg_lower in (r.get("source_folder") or "").lower()
        ]
        if regional:
            candidates = regional

    if exclude_id and len(candidates) > 1:
        filtered = [r for r in candidates if r.get("id") != exclude_id]
        if filtered:
            candidates = filtered

    rng = random.SystemRandom()
    rng.shuffle(candidates)

    chosen = None
    chosen_path = None
    for row in candidates:
        p = dataset_root / row.get("relative_path", "")
        if p.exists():
            chosen = row
            chosen_path = p
            break

    if chosen is None or chosen_path is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No dataset image files found on disk.")

    with Image.open(chosen_path) as im:
        rgb = im.convert("RGB")
        rgb.thumbnail((768, 768), Image.Resampling.LANCZOS)
        buf = io.BytesIO()
        rgb.save(buf, format="PNG")
    data_url = "data:image/png;base64," + base64.b64encode(buf.getvalue()).decode("ascii")

    palette = [c.get("hex") for c in (chosen.get("dominant_colors") or []) if c.get("hex")]
    return {
        "id": chosen.get("id"),
        "filename": chosen.get("filename"),
        "source_folder": chosen.get("source_folder"),
        "region": chosen.get("region_label") or folder_to_region(chosen.get("source_folder")),
        "dominant_colors": palette,
        "image_url": data_url,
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
