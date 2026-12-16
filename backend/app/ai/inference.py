"""Inference helper for loading a trained cGAN Generator and generating variations."""
import io
import time
from pathlib import Path
from typing import Any

import numpy as np
from PIL import Image

from app.ai.conditions import encode_condition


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

    rng = np.random.default_rng(seed)
    cond = encode_condition(
        region=region,
        dominant_hex=dominant_hex,
        symmetry_label=symmetry_label,
        density_label=density_label,
    )
    cond_batch = np.repeat(cond[None, :], num_variations, axis=0)
    noise = rng.standard_normal((num_variations, latent_dim)).astype(np.float32)

    preds = generator([noise, cond_batch], training=False).numpy()
    imgs_bytes: list[bytes] = []
    for arr in preds:
        rgb = np.clip((arr + 1.0) * 127.5, 0, 255).astype(np.uint8)
        im = Image.fromarray(rgb, mode="RGB").resize((output_size, output_size), Image.Resampling.BICUBIC)
        buf = io.BytesIO()
        im.save(buf, format="PNG")
        imgs_bytes.append(buf.getvalue())

    elapsed_ms = int((time.perf_counter() - t0) * 1000)
    return {
        "model_version": "cgan-v1-keras",
        "processing_ms": elapsed_ms,
        "images_png": imgs_bytes,
        "conditions": {
            "region": region,
            "dominant_hex": dominant_hex,
            "symmetry_label": symmetry_label,
            "density_label": density_label,
        },
    }
