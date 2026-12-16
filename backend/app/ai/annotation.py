"""Dataset annotation manifest builder and verification workflow.

Never fabricates motif or regional labels: leaves unverified attributes as None
until reviewed and verified by an administrator or researcher.
"""
import json
from pathlib import Path
from typing import Any

from app.ai.conditions import folder_to_region
from app.ai.dataset import scan_dataset
from app.ai.preprocessing import (
    compute_pattern_density,
    compute_symmetry_scores,
    extract_dominant_colors,
)


def build_annotation_manifest(
    root_dir: str | Path = "data/neural_loom",
    out_path: str | Path = "data/processed/dataset_manifest.json",
    limit: int | None = None,
) -> list[dict[str, Any]]:
    """Build a JSON manifest with computable visual attributes and unverified motif/region fields."""
    records = [r for r in scan_dataset(root_dir) if not r.get("corrupt") and not r.get("is_exact_duplicate")]
    if limit is not None:
        records = records[:limit]

    root = Path(root_dir)
    manifest: list[dict[str, Any]] = []
    for idx, rec in enumerate(records):
        img_path = root / rec["relative_path"]
        colors = extract_dominant_colors(img_path, k=3)
        sym = compute_symmetry_scores(img_path)
        dens = compute_pattern_density(img_path)

        manifest.append({
            "id": f"nl-{idx + 1:04d}",
            "filename": rec["filename"],
            "relative_path": rec["relative_path"],
            "source_folder": rec["source_folder"],
            "source_group": rec["source_group"],
            "width": rec["width"],
            "height": rec["height"],
            "dominant_colors": colors,
            "symmetry_score": sym,
            "symmetry_label": sym["symmetry_label"],
            "density_score": dens["density_score"],
            "density_label": dens["density_label"],
            # Region derived from curated folder name; motif remains unverified until reviewed
            "motif_label": None,
            "region_label": folder_to_region(rec["source_folder"]),
            "verified": False,
            "notes": "",
        })

    out = Path(out_path)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    return manifest


def verify_annotation(
    manifest_path: str | Path,
    image_id: str,
    motif_label: str | None = None,
    region_label: str | None = None,
    symmetry_label: str | None = None,
    density_label: str | None = None,
    notes: str | None = None,
) -> dict[str, Any]:
    """Update and mark a dataset record as verified in the manifest."""
    path = Path(manifest_path)
    data = json.loads(path.read_text(encoding="utf-8"))
    for row in data:
        if row["id"] == image_id:
            if motif_label is not None:
                row["motif_label"] = motif_label
            if region_label is not None:
                row["region_label"] = region_label
            if symmetry_label is not None:
                row["symmetry_label"] = symmetry_label
            if density_label is not None:
                row["density_label"] = density_label
            if notes is not None:
                row["notes"] = notes
            row["verified"] = True
            path.write_text(json.dumps(data, indent=2), encoding="utf-8")
            return row
    raise KeyError(f"Dataset image '{image_id}' not found in manifest")
