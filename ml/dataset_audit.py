"""Dataset inventory: counts, formats, sizes, corrupt files, duplicates, colour stats.
Read-only: never modifies the dataset.
Usage:  python ml/dataset_audit.py data/neural_loom  ml/reports
"""
import sys, os, json, hashlib, collections
import numpy as np
from PIL import Image

EXTS = {".jpg", ".jpeg", ".png", ".bmp", ".webp"}

def dhash(im, s=8):
    """Tiny perceptual hash: similar photos give hashes that differ in only a few bits."""
    a = np.asarray(im.convert("L").resize((s + 1, s)), dtype=np.int16)
    return (a[:, 1:] > a[:, :-1]).flatten()

def audit(root, out_dir):
    groups = collections.defaultdict(list)
    for dp, _, fs in os.walk(root):
        for f in fs:
            if os.path.splitext(f)[1].lower() in EXTS:
                p = os.path.join(dp, f)
                groups[os.path.relpath(p, root).split(os.sep)[0]].append(p)
    report = {}
    for g, paths in sorted(groups.items()):
        sizes, modes, bad, md5s, hashes, means, stds = (collections.Counter(), collections.Counter(), [],
                                                      collections.defaultdict(list), {}, [], [])
        for p in paths:
            md5s[hashlib.md5(open(p, "rb").read()).hexdigest()].append(p)
            try:
                with Image.open(p) as im: im.verify()
                with Image.open(p) as im:
                    sizes[f"{im.size[0]}x{im.size[1]}"] += 1; modes[im.mode] += 1
                    t = im.convert("RGB"); t.thumbnail((128, 128))
                    a = np.asarray(t, dtype=np.float32); means.append(a.mean((0, 1))); stds.append(a.std())
                    hashes[p] = dhash(im)
            except Exception as e:
                bad.append({"file": p, "error": str(e)[:80]})
        keys = list(hashes); H = np.array([hashes[k] for k in keys]) if keys else np.zeros((0, 64))
        near = sum(int((H[i + 1:] != H[i]).sum(1).__le__(3).sum()) for i in range(len(keys)))
        report[g] = {
            "files": len(paths), "corrupt": bad, "modes": dict(modes), "distinct_sizes": len(sizes),
            "exact_duplicate_files": sum(len(v) - 1 for v in md5s.values() if len(v) > 1),
            "near_duplicate_pairs": near,
            "mean_rgb": np.mean(means, 0).round(1).tolist() if means else None,
            "avg_contrast_std": round(float(np.mean(stds)), 1) if stds else None,
            "total_mb": round(sum(os.path.getsize(p) for p in paths) / 1e6, 1),
        }
    os.makedirs(out_dir, exist_ok=True)
    with open(os.path.join(out_dir, "dataset_inventory.json"), "w") as f: json.dump(report, f, indent=2)
    return report

if __name__ == "__main__":
    root = sys.argv[1] if len(sys.argv) > 1 else "data/neural_loom"
    out = sys.argv[2] if len(sys.argv) > 2 else "ml/reports"
    for g, r in audit(root, out).items():
        print(f"{g}: {r['files']} files | corrupt={len(r['corrupt'])} | exact dups={r['exact_duplicate_files']} | near-dup pairs={r['near_duplicate_pairs']}")
