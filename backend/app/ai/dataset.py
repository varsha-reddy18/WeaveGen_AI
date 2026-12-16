"""Read-only Neural-Loom dataset scanner with leak-free source-photo grouping."""
import hashlib
from pathlib import Path
from typing import Any

from PIL import Image

IMAGE_EXTS = {".jpg", ".jpeg", ".png", ".bmp", ".webp"}


def _source_group(rel_path: Path) -> str:
    """Group cropped mekhela images by their parent photo folder to prevent train/val leakage."""
    parts = rel_path.parts
    if len(parts) >= 3 and parts[0] == "mekhela_cropped_imgs":
        # e.g. mekhela_cropped_imgs/mekhela_cropped_imgs/mekhela_cropped_imgs20180831_112159.jpg/cropped_1.jpg
        return parts[-2]
    return rel_path.stem


def scan_dataset(root_dir: str | Path = "data/neural_loom") -> list[dict[str, Any]]:
    """Scan `root_dir` and return verified image records without modifying any source files."""
    root = Path(root_dir)
    if not root.exists():
        return []

    records: list[dict[str, Any]] = []
    seen_md5: set[str] = set()

    for path in sorted(root.rglob("*")):
        if not path.is_file() or path.suffix.lower() not in IMAGE_EXTS:
            continue
        rel = path.relative_to(root)
        source_folder = rel.parts[0] if len(rel.parts) > 1 else "root"

        raw = path.read_bytes()
        md5 = hashlib.md5(raw).hexdigest()
        is_exact_dup = md5 in seen_md5
        seen_md5.add(md5)

        try:
            with Image.open(path) as im:
                im.verify()
            with Image.open(path) as im:
                width, height = im.size
                fmt = im.format or path.suffix.lstrip(".").upper()
                mode = im.mode
        except Exception as exc:
            records.append({
                "filename": path.name,
                "relative_path": rel.as_posix(),
                "source_folder": source_folder,
                "source_group": _source_group(rel),
                "corrupt": True,
                "error": str(exc)[:100],
            })
            continue

        records.append({
            "filename": path.name,
            "relative_path": rel.as_posix(),
            "source_folder": source_folder,
            "source_group": _source_group(rel),
            "width": width,
            "height": height,
            "format": fmt,
            "mode": mode,
            "size_bytes": len(raw),
            "md5": md5,
            "is_exact_duplicate": is_exact_dup,
            "corrupt": False,
        })

    return records


def split_by_source_group(
    records: list[dict[str, Any]],
    val_ratio: float = 0.15,
) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    """Split valid, non-duplicate records into train/val keeping all crops of a photo together."""
    valid = [r for r in records if not r.get("corrupt") and not r.get("is_exact_duplicate")]
    groups = sorted({r["source_group"] for r in valid})
    val_count = max(1, int(len(groups) * val_ratio)) if groups else 0
    val_groups = set(groups[-val_count:]) if val_count else set()

    train = [r for r in valid if r["source_group"] not in val_groups]
    val = [r for r in valid if r["source_group"] in val_groups]
    return train, val
