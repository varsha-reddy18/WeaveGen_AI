"""Generate the regional handloom annotation manifest and sample visualization grid."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "backend"))

import matplotlib.pyplot as plt
from PIL import Image

from app.ai.annotation import build_annotation_manifest


def main():
    manifest = build_annotation_manifest("data/neural_loom", "data/processed/dataset_manifest.json")
    print(f"Manifest entries: {len(manifest)}")

    folders = sorted({m["source_folder"] for m in manifest})
    fig, axes = plt.subplots(len(folders), 4, figsize=(10, max(6, len(folders) * 2.0)))
    axes = axes if len(folders) > 1 else [axes]
    fig.suptitle("Deduplicated Regional Handloom Dataset Samples", fontsize=13)

    for r_idx, folder in enumerate(folders):
        items = [m for m in manifest if m["source_folder"] == folder][:4]
        for c_idx in range(4):
            ax = axes[r_idx][c_idx]
            ax.axis("off")
            if c_idx < len(items):
                im = Image.open(Path("data/neural_loom") / items[c_idx]["relative_path"]).convert("RGB")
                im.thumbnail((256, 256))
                ax.imshow(im)
                ax.set_title(f"{items[c_idx]['region_label']} | {items[c_idx]['density_label']}", fontsize=8)

    Path("ml/reports").mkdir(parents=True, exist_ok=True)
    plt.tight_layout()
    plt.savefig("ml/reports/dataset_samples.png", dpi=120)
    print("Saved ml/reports/dataset_samples.png")


if __name__ == "__main__":
    main()
