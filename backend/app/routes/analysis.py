"""Design analysis endpoints using OpenCV, Pillow, NumPy, and K-Means clustering."""
import base64
import io
import tempfile
from pathlib import Path
from typing import Any

import cv2
import numpy as np
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel

from app.ai.preprocessing import (
    compute_pattern_density,
    compute_symmetry_scores,
    extract_dominant_colors,
)
from app.database.dependencies import CurrentUser, get_current_user
from app.utils.pattern_renderer import render_preview_pattern

router = APIRouter(prefix="/api/analysis", tags=["analysis"])


class AnalysisRequest(BaseModel):
    pattern_data_url: str | None = None
    reference_data_url: str | None = None
    target_colors: list[str] = ["#681C2B", "#C6A15B", "#FAF6EF"]
    motif: str = "Floral"
    region: str = "Telangana"
    symmetry: str = "Horizontal"
    pattern_density: str = "Medium"


def _decode_image_bytes(data_url: str | None, fallback_req: AnalysisRequest | None = None) -> bytes:
    if data_url and "," in data_url:
        try:
            return base64.b64decode(data_url.split(",", 1)[1])
        except Exception as exc:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid image data URL") from exc
    if fallback_req is not None:
        return render_preview_pattern(
            motif=fallback_req.motif,
            colors=fallback_req.target_colors,
            symmetry=fallback_req.symmetry,
            density=fallback_req.pattern_density,
        )
    raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Missing image data")


def _hex_to_rgb(h: str) -> np.ndarray:
    c = (h or "").strip().lstrip("#")
    if len(c) != 6:
        return np.array([104.0, 28.0, 43.0])
    try:
        return np.array([int(c[0:2], 16), int(c[2:4], 16), int(c[4:6], 16)], dtype=np.float32)
    except ValueError:
        return np.array([104.0, 28.0, 43.0])


def _color_distance(extracted: list[dict[str, Any]], target_hexes: list[str]) -> float:
    if not extracted or not target_hexes:
        return 0.0
    targets = [_hex_to_rgb(h) for h in target_hexes]
    dists = []
    for c in extracted:
        rgb = np.array(c["rgb"], dtype=np.float32)
        dists.append(min(float(np.linalg.norm(rgb - t)) for t in targets))
    return round(float(np.mean(dists)), 2)


def _histogram_similarity(img_a_bytes: bytes, img_b_bytes: bytes) -> float:
    a = cv2.imdecode(np.frombuffer(img_a_bytes, np.uint8), cv2.IMREAD_COLOR)
    b = cv2.imdecode(np.frombuffer(img_b_bytes, np.uint8), cv2.IMREAD_COLOR)
    if a is None or b is None:
        return 0.0
    a_hsv = cv2.cvtColor(a, cv2.COLOR_BGR2HSV)
    b_hsv = cv2.cvtColor(b, cv2.COLOR_BGR2HSV)
    hist_a = cv2.calcHist([a_hsv], [0, 1], None, [32, 32], [0, 180, 0, 256])
    hist_b = cv2.calcHist([b_hsv], [0, 1], None, [32, 32], [0, 180, 0, 256])
    cv2.normalize(hist_a, hist_a)
    cv2.normalize(hist_b, hist_b)
    corr = float(cv2.compareHist(hist_a, hist_b, cv2.HISTCMP_CORREL))
    return round(max(0.0, min(1.0, (corr + 1.0) / 2.0)), 4)


def _analyze_bytes(img_bytes: bytes, req: AnalysisRequest) -> dict[str, Any]:
    with tempfile.NamedTemporaryFile(suffix=".png", delete=False) as tf:
        tf.write(img_bytes)
        tmp_path = Path(tf.name)
    try:
        colors = extract_dominant_colors(tmp_path, k=5)
        sym = compute_symmetry_scores(tmp_path)
        dens = compute_pattern_density(tmp_path)
    finally:
        tmp_path.unlink(missing_ok=True)

    # Radial symmetry estimate (average of horizontal & vertical scores)
    radial = round((sym["horizontal_symmetry"] + sym["vertical_symmetry"]) / 2.0, 4)
    c_dist = _color_distance(colors, req.target_colors)

    if req.reference_data_url:
        ref_bytes = _decode_image_bytes(req.reference_data_url)
        sim_score = _histogram_similarity(img_bytes, ref_bytes)
        sim_method = "HSV 2D color histogram correlation against uploaded reference image"
    else:
        max_dist = float(np.sqrt(3.0 * (255.0 ** 2)))
        sim_score = round(max(0.0, 1.0 - c_dist / max_dist), 4)
        sim_method = "Palette proximity (1 - normalized mean RGB Euclidean distance to requested colors)"

    insights = [
        f"Dominant color palette has {len(colors)} K-Means clusters; primary tone is {colors[0]['hex']} ({colors[0]['percentage']}%).",
        f"Estimated mirror symmetry: horizontal {round(sym['horizontal_symmetry']*100)}%, vertical {round(sym['vertical_symmetry']*100)}%.",
        f"Pattern edge density is {dens['density_label']} ({round(dens['density_score']*100, 1)}% Canny edge coverage).",
        "Note: Semantic motif classification is not claimed here because no dedicated motif classifier has been trained on verified labels.",
    ]

    return {
        "dominant_colors": colors,
        "color_distance": c_dist,
        "horizontal_symmetry": sym["horizontal_symmetry"],
        "vertical_symmetry": sym["vertical_symmetry"],
        "radial_symmetry": radial,
        "symmetry_label": sym["symmetry_label"],
        "pattern_density_score": dens["density_score"],
        "density_label": dens["density_label"],
        "similarity_score": sim_score,
        "similarity_method": sim_method,
        "traditional_style_note": f"Styled with {req.region} metadata; visual metrics are computed directly from pixels.",
        "insights": insights,
    }


@router.post("/analyze")
def analyze_design(payload: AnalysisRequest, _user: CurrentUser = Depends(get_current_user)):
    img_bytes = _decode_image_bytes(payload.pattern_data_url, payload)
    return _analyze_bytes(img_bytes, payload)


@router.post("/colors")
def analyze_colors(payload: AnalysisRequest, _user: CurrentUser = Depends(get_current_user)):
    img_bytes = _decode_image_bytes(payload.pattern_data_url, payload)
    res = _analyze_bytes(img_bytes, payload)
    return {"dominant_colors": res["dominant_colors"], "color_distance": res["color_distance"]}


@router.post("/symmetry")
def analyze_symmetry(payload: AnalysisRequest, _user: CurrentUser = Depends(get_current_user)):
    img_bytes = _decode_image_bytes(payload.pattern_data_url, payload)
    res = _analyze_bytes(img_bytes, payload)
    return {
        "horizontal_symmetry": res["horizontal_symmetry"],
        "vertical_symmetry": res["vertical_symmetry"],
        "radial_symmetry": res["radial_symmetry"],
        "symmetry_label": res["symmetry_label"],
    }


@router.post("/similarity")
def analyze_similarity(payload: AnalysisRequest, _user: CurrentUser = Depends(get_current_user)):
    img_bytes = _decode_image_bytes(payload.pattern_data_url, payload)
    res = _analyze_bytes(img_bytes, payload)
    return {"similarity_score": res["similarity_score"], "similarity_method": res["similarity_method"]}
