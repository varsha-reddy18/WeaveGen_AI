"""Design generation endpoints (cGAN inference with honest preview fallback option)."""
import base64
import time
import uuid
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field

from app.ai.inference import ModelNotTrainedError, generate_variations, is_model_trained
from app.config import get_settings
from app.database.dependencies import CurrentUser, get_current_user
from app.database.supabase_client import get_supabase_admin
from app.utils.pattern_renderer import render_preview_pattern

router = APIRouter(prefix="/api/generation", tags=["generation"])


class GenerateRequest(BaseModel):
    motif: str = "Floral"
    region: str = "Telangana"
    colors: list[str] = Field(default_factory=lambda: ["#681C2B", "#C6A15B", "#FAF6EF"])
    symmetry: Literal["Horizontal", "Vertical", "Radial", "None"] = "Horizontal"
    pattern_density: Literal["Low", "Medium", "High"] = "Medium"
    num_variations: int = Field(default=6, ge=1, le=9)
    allow_procedural_preview: bool = True


# In-memory job cache for fast retrieval even if Supabase schema isn't migrated yet
_JOB_CACHE: dict[str, dict] = {}


@router.post("/generate")
def generate_design(payload: GenerateRequest, user: CurrentUser = Depends(get_current_user)):
    """Generate handloom pattern variations from the trained cGAN.

    If no trained checkpoint exists yet and `allow_procedural_preview` is False,
    returns 503 honestly. If True, returns clearly-labeled procedural previews
    (`is_ai_generated=False`) so the full UI workflow can still be tested.
    """
    settings = get_settings()
    ckpt_dir = settings.model_checkpoint_dir
    job_id = str(uuid.uuid4())
    t0 = time.perf_counter()

    trained = is_model_trained(ckpt_dir)
    variations: list[dict] = []
    source = "cgan"
    is_ai_generated = True
    model_version = "cgan-v1-keras"
    notice = None

    if trained:
        try:
            res = generate_variations(
                num_variations=payload.num_variations,
                region=payload.region,
                dominant_hex=payload.colors[0] if payload.colors else "#681C2B",
                symmetry_label=payload.symmetry if payload.symmetry != "Radial" else "Horizontal",
                density_label=payload.pattern_density,
                checkpoint_dir=ckpt_dir,
            )
            model_version = res["model_version"]
            for idx, png in enumerate(res["images_png"], start=1):
                variations.append({
                    "id": str(uuid.uuid4()),
                    "variation_index": idx,
                    "image_url": "data:image/png;base64," + base64.b64encode(png).decode("ascii"),
                    "is_ai_generated": True,
                    "source": "cgan",
                    "conditions": payload.model_dump(exclude={"allow_procedural_preview", "num_variations"}),
                })
        except ModelNotTrainedError:
            trained = False

    if not trained:
        if not payload.allow_procedural_preview:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Trained cGAN checkpoint not found. Train with ml/WeaveGen_cGAN_Colab.ipynb first.",
            )
        source = "procedural_preview"
        is_ai_generated = False
        model_version = "procedural-preview-v1"
        notice = (
            "No trained cGAN checkpoint (checkpoints/generator.keras) was found. "
            "Showing deterministic textile previews so you can test the workflow — these are NOT cGAN outputs."
        )
        base_seed = int(time.time()) % 10000
        for idx in range(1, payload.num_variations + 1):
            png = render_preview_pattern(
                motif=payload.motif,
                colors=payload.colors,
                symmetry=payload.symmetry,
                density=payload.pattern_density,
                seed=base_seed + idx * 17,
            )
            variations.append({
                "id": str(uuid.uuid4()),
                "variation_index": idx,
                "image_url": "data:image/png;base64," + base64.b64encode(png).decode("ascii"),
                "is_ai_generated": False,
                "source": "procedural_preview",
                "conditions": payload.model_dump(exclude={"allow_procedural_preview", "num_variations"}),
            })

    processing_ms = int((time.perf_counter() - t0) * 1000)
    job = {
        "job_id": job_id,
        "user_id": user.id,
        "status": "completed",
        "source": source,
        "is_ai_generated": is_ai_generated,
        "model_version": model_version,
        "processing_ms": processing_ms,
        "notice": notice,
        "variations": variations,
    }
    _JOB_CACHE[job_id] = job

    # Persist job metadata to Supabase when tables exist (best-effort without blocking response)
    client = get_supabase_admin()
    if client is not None:
        try:
            client.table("generation_jobs").insert({
                "id": job_id,
                "user_id": user.id,
                "status": "completed",
                "motif": payload.motif,
                "region": payload.region,
                "color_palette": payload.colors,
                "symmetry": payload.symmetry,
                "pattern_density": payload.pattern_density,
                "num_variations": payload.num_variations,
                "model_version": model_version,
                "processing_ms": processing_ms,
            }).execute()
        except Exception:
            pass

    return job


@router.get("/status/{job_id}")
def get_job_status(job_id: str, user: CurrentUser = Depends(get_current_user)):
    job = _JOB_CACHE.get(job_id)
    if not job or job["user_id"] != user.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Generation job not found")
    return {
        "job_id": job["job_id"],
        "status": job["status"],
        "source": job["source"],
        "is_ai_generated": job["is_ai_generated"],
        "model_version": job["model_version"],
        "processing_ms": job["processing_ms"],
        "notice": job["notice"],
    }


@router.get("/{job_id}/variations")
def get_job_variations(job_id: str, user: CurrentUser = Depends(get_current_user)):
    job = _JOB_CACHE.get(job_id)
    if not job or job["user_id"] != user.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Generation job not found")
    return {"job_id": job_id, "variations": job["variations"], "notice": job["notice"]}
