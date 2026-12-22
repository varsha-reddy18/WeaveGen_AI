"""Inference helper for loading a trained cGAN Generator and generating variations."""
import io
import time
from pathlib import Path
from typing import Any

import numpy as np
from PIL import Image

from app.ai.conditions import encode_condition
from app.ai.postprocess import postprocess_cgan_image


class ModelNotTrainedError(RuntimeError):
    """Raised honestly when no trained cGAN generator checkpoint exists yet."""


def generator_checkpoint_path(checkpoint_dir: str | Path = "checkpoints") -> Path:
    return Path(checkpoint_dir) / "generator.keras"


def is_model_trained(checkpoint_dir: str | Path = "checkpoints") -> bool:
    return generator_checkpoint_path(checkpoint_dir).exists()


def generate_variations(
    num_variations: int = 6,
    region: str = "Telangana",
    dominant_hex: str = "#681C2B",
    symmetry_label: str = "Horizontal",
    density_label: str = "Medium",
    palette_hex: list[str] | None = None,
    apply_postprocess: bool = True,
    checkpoint_dir: str | Path = "checkpoints",
    latent_dim: int = 100,
    seed: int | None = None,
    output_size: int = 256,
) -> dict[str, Any]:
    """Generate `num_variations` PNG images from the trained cGAN checkpoint.

    Raises ModelNotTrainedError if no checkpoint is present (never fakes AI outputs).
    """
    ckpt = generator_checkpoint_path(checkpoint_dir)
    if not ckpt.exists():
        raise ModelNotTrainedError(
            "No trained cGAN checkpoint found at checkpoints/generator.keras. "
            "Train the model locally or with ml/WeaveGen_cGAN_Colab.ipynb first."
        )

    import tensorflow as tf

    t0 = time.perf_counter()
    generator = tf.keras.models.load_model(ckpt, compile=False)

    cgan_sym = symmetry_label if symmetry_label in ("Horizontal", "Vertical", "None") else "Horizontal"
    base_seed = int(seed if seed is not None else time.time_ns() % 1_000_000)
    cond = encode_condition(
        region=region,
        dominant_hex=dominant_hex,
        symmetry_label=cgan_sym,
        density_label=density_label,
    )
    cond_batch = np.repeat(cond[None, :], num_variations, axis=0)
    variation_seeds = [base_seed + idx * 97 for idx in range(num_variations)]
    noise = np.stack([
        np.random.default_rng(s).standard_normal(latent_dim).astype(np.float32)
        for s in variation_seeds
    ])

    preds = generator([noise, cond_batch], training=False).numpy()
    imgs_bytes: list[bytes] = []
    post_steps: list[str] = []
    effective_palette = palette_hex or [dominant_hex]
    for arr in preds:
        rgb = np.clip((arr + 1.0) * 127.5, 0, 255).astype(np.uint8)
        if apply_postprocess:
            png_bytes, post_steps = postprocess_cgan_image(
                rgb=rgb,
                palette_hex=effective_palette,
                symmetry=symmetry_label,
                density=density_label,
                output_size=output_size,
            )
            imgs_bytes.append(png_bytes)
        else:
            im = Image.fromarray(rgb, mode="RGB").resize((output_size, output_size), Image.Resampling.BICUBIC)
            buf = io.BytesIO()
            im.save(buf, format="PNG")
            imgs_bytes.append(buf.getvalue())

    elapsed_ms = int((time.perf_counter() - t0) * 1000)
    return {
        "model_version": "cgan-v1-keras",
        "processing_ms": elapsed_ms,
        "images_png": imgs_bytes,
        "seeds": variation_seeds,
        "conditions_applied": {
            "region": region,
            "dominant_hex": dominant_hex,
            "symmetry_label": cgan_sym,
            "density_label": density_label,
        },
        "post_processing": post_steps,
        "conditions": {
            "region": region,
            "dominant_hex": dominant_hex,
            "symmetry_label": symmetry_label,
            "density_label": density_label,
        },
    }
