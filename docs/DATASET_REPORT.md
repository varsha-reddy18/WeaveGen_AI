# Dataset Inventory (Deduplicated Regional Handloom Dataset)

Replaced previous dataset with your curated Google Drive handloom archive, deduplicated via exact MD5 + perceptual `dhash` (`ml/deduplicate_and_replace.py`), keeping **one unique copy** of each image (**206 unique images total**, **106 near-duplicates removed**, **0 corrupt**).

| Folder | Mapped Region (`region_label`) | Unique Images | Corrupt | Exact Dups | Near-Dup Pairs |
|---|---|---|---|---|---|
| `pochampally handloom designs` | Telangana | 33 | 0 | 0 | 0 |
| `kanchipuram silk designs` | Tamil Nadu | 33 | 0 | 0 | 0 |
| `Mekhela chador` | Assam | 33 | 0 | 0 | 0 |
| `baluchari narrative paisley designs` | West Bengal | 26 | 0 | 0 | 0 |
| `mangalagiri handloom designs` | Andhra Pradesh | 23 | 0 | 0 | 0 |
| `patola double ikat designs` | Gujarat | 22 | 0 | 0 | 0 |
| `sambalpuri ikat designs` | Odisha | 19 | 0 | 0 | 0 |
| `ilkal temple border designs` | Karnataka | 17 | 0 | 0 | 0 |

## Conditioning & Limitations
- The cGAN now conditions directly on `region_label` (9-dim one-hot), K-Means dominant RGB color (3-dim), symmetry (3-dim), and pattern density (3-dim) — `COND_DIM = 18`.
- Selecting **Telangana (Pochampally)** in Generate Design conditions the cGAN directly on `Telangana` (`pochampally handloom designs`).
- With 17–33 unique images per region, aggressive augmentation + Colab GPU training (`ml/WeaveGen_cGAN_Colab.ipynb`) is recommended.
