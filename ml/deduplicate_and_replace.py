"""Deduplicate downloaded Google Drive dataset (exact MD5 + perceptual dhash) and replace data/neural_loom."""
import hashlib
import shutil
from pathlib import Path

import numpy as np
from PIL import Image

IMAGE_EXTS = {".jpg", ".jpeg", ".png", ".bmp", ".webp"}


def dhash(im: Image.Image, s: int = 8) -> np.ndarray:
    a = np.asarray(im.convert("L").resize((s + 1, s)), dtype=np.int16)
    return (a[:, 1:] > a[:, :-1]).flatten()


def deduplicate_and_replace(
    src_root: str | Path = "data/new_drive_dataset",
    dst_root: str | Path = "data/neural_loom",
    hamming_threshold: int = 3,
):
    src = Path(src_root)
    dst = Path(dst_root)
    if not src.exists():
        raise FileNotFoundError(f"Source directory not found: {src}")

    seen_md5: set[str] = set()
    seen_hashes: list[np.ndarray] = []
    kept_files: list[tuple[Path, Path]] = []
    exact_dups = 0
    near_dups = 0
    corrupt = 0

    for path in sorted(src.rglob("*")):
        if not path.is_file() or path.suffix.lower() not in IMAGE_EXTS:
            continue
        raw = path.read_bytes()
        md5 = hashlib.md5(raw).hexdigest()
        if md5 in seen_md5:
            exact_dups += 1
            continue

        try:
            with Image.open(path) as im:
                im.verify()
            with Image.open(path) as im:
                h = dhash(im)
        except Exception:
            corrupt += 1
            continue

        is_near_dup = any(int(np.sum(h != prev)) <= hamming_threshold for prev in seen_hashes)
        if is_near_dup:
            near_dups += 1
            continue

        seen_md5.add(md5)
        seen_hashes.append(h)
        kept_files.append((path, path.relative_to(src)))

    # Replace dst_root cleanly while preserving .gitkeep
    if dst.exists():
        for child in dst.iterdir():
            if child.name == ".gitkeep":
                continue
            if child.is_dir():
                shutil.rmtree(child)
            else:
                child.unlink()
    dst.mkdir(parents=True, exist_ok=True)

    for src_path, rel_path in kept_files:
        out_path = dst / rel_path
        out_path.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(src_path, out_path)

    print(
        f"Kept {len(kept_files)} unique images | Removed: {exact_dups} exact dups, "
        f"{near_dups} near-dups, {corrupt} corrupt"
    )
    return {
        "kept": len(kept_files),
        "exact_dups_removed": exact_dups,
        "near_dups_removed": near_dups,
        "corrupt_removed": corrupt,
    }


if __name__ == "__main__":
    deduplicate_and_replace()
