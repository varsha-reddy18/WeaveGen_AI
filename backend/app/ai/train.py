"""Conditional GAN training script (TensorFlow / Keras).

Supports local CPU baseline verification and longer GPU runs in Google Colab.
Saves checkpoints (.keras), training loss history (JSON), loss curve plot, and sample grids.
"""
import argparse
import json
import time
from pathlib import Path

import matplotlib.pyplot as plt
import numpy as np

from app.ai.conditions import COND_DIM, encode_manifest_row
from app.ai.discriminator import build_discriminator
from app.ai.generator import build_generator
from app.ai.preprocessing import augment_image, load_and_normalize


def load_training_data(
    manifest_path: str | Path,
    dataset_root: str | Path,
    img_size: int = 64,
    val_ratio: float = 0.15,
):
    """Load images and condition vectors from the manifest, grouped by source photo."""
    manifest = json.loads(Path(manifest_path).read_text(encoding="utf-8"))
    root = Path(dataset_root)

    groups = sorted({row["source_group"] for row in manifest})
    val_count = max(1, int(len(groups) * val_ratio)) if groups else 0
    val_groups = set(groups[-val_count:]) if val_count else set()

    x_train, c_train = [], []
    x_val, c_val = [], []

    for row in manifest:
        img_path = root / row["relative_path"]
        if not img_path.exists():
            continue
        img = load_and_normalize(img_path, target_size=img_size)
        cond = encode_manifest_row(row)
        if row["source_group"] in val_groups:
            x_val.append(img)
            c_val.append(cond)
        else:
            x_train.append(img)
            c_train.append(cond)

    return (
        np.asarray(x_train, dtype=np.float32),
        np.asarray(c_train, dtype=np.float32),
        np.asarray(x_val, dtype=np.float32),
        np.asarray(c_val, dtype=np.float32),
    )


def save_sample_grid(generator, latent_dim: int, sample_conds: np.ndarray, out_path: Path, epoch: int):
    import tensorflow as tf

    noise = tf.random.normal([len(sample_conds), latent_dim], seed=42)
    preds = generator([noise, tf.convert_to_tensor(sample_conds, dtype=tf.float32)], training=False).numpy()
    imgs = np.clip((preds + 1.0) * 127.5, 0, 255).astype(np.uint8)

    cols = 4
    rows = max(1, (len(imgs) + cols - 1) // cols)
    fig, axes = plt.subplots(rows, cols, figsize=(cols * 2.2, rows * 2.2))
    axes = np.atleast_2d(axes)
    for idx in range(rows * cols):
        ax = axes[idx // cols, idx % cols]
        ax.axis("off")
        if idx < len(imgs):
            ax.imshow(imgs[idx])
    fig.suptitle(f"cGAN Samples - Epoch {epoch}", fontsize=11)
    plt.tight_layout()
    out_path.parent.mkdir(parents=True, exist_ok=True)
    plt.savefig(out_path, dpi=110)
    plt.close(fig)


def train_cgan(
    manifest_path: str = "data/processed/dataset_manifest.json",
    dataset_root: str = "data/neural_loom",
    checkpoint_dir: str = "backend/checkpoints",
    reports_dir: str = "ml/reports",
    epochs: int = 10,
    batch_size: int = 16,
    img_size: int = 64,
    latent_dim: int = 100,
    save_every: int = 5,
):
    """Run alternating Discriminator/Generator training and save checkpoints + history."""
    import tensorflow as tf

    x_train, c_train, x_val, c_val = load_training_data(manifest_path, dataset_root, img_size=img_size)
    if len(x_train) == 0:
        raise RuntimeError("No training images found. Run the Phase 5 manifest builder first.")

    print(f"Loaded train={len(x_train)} val={len(x_val)} | img_size={img_size} | cond_dim={COND_DIM}")

    generator = build_generator(latent_dim=latent_dim, cond_dim=COND_DIM, img_size=img_size)
    discriminator = build_discriminator(cond_dim=COND_DIM, img_size=img_size)

    bce = tf.keras.losses.BinaryCrossentropy(from_logits=True)
    g_opt = tf.keras.optimizers.Adam(learning_rate=2e-4, beta_1=0.5)
    d_opt = tf.keras.optimizers.Adam(learning_rate=2e-4, beta_1=0.5)

    @tf.function
    def train_step(real_imgs, conds):
        b_size = tf.shape(real_imgs)[0]
        noise = tf.random.normal([b_size, latent_dim])

        # 1. Train Discriminator (real vs fake) with mild label smoothing (0.9)
        with tf.GradientTape() as d_tape:
            fake_imgs = generator([noise, conds], training=True)
            real_logits = discriminator([real_imgs, conds], training=True)
            fake_logits = discriminator([fake_imgs, conds], training=True)

            d_loss_real = bce(tf.ones_like(real_logits) * 0.9, real_logits)
            d_loss_fake = bce(tf.zeros_like(fake_logits), fake_logits)
            d_loss = d_loss_real + d_loss_fake

        d_grads = d_tape.gradient(d_loss, discriminator.trainable_variables)
        d_opt.apply_gradients(zip(d_grads, discriminator.trainable_variables))

        # 2. Train Generator (fool discriminator)
        noise2 = tf.random.normal([b_size, latent_dim])
        with tf.GradientTape() as g_tape:
            gen_imgs = generator([noise2, conds], training=True)
            gen_logits = discriminator([gen_imgs, conds], training=True)
            g_loss = bce(tf.ones_like(gen_logits), gen_logits)

        g_grads = g_tape.gradient(g_loss, generator.trainable_variables)
        g_opt.apply_gradients(zip(g_grads, generator.trainable_variables))
        return d_loss, g_loss

    history = {"epochs": [], "d_loss": [], "g_loss": [], "epoch_seconds": []}
    rng = np.random.default_rng(42)
    sample_conds = c_val[:8] if len(c_val) >= 8 else c_train[:8]

    ckpt_path = Path(checkpoint_dir)
    ckpt_path.mkdir(parents=True, exist_ok=True)
    rep_path = Path(reports_dir)
    rep_path.mkdir(parents=True, exist_ok=True)

    for epoch in range(1, epochs + 1):
        t0 = time.perf_counter()
        perm = rng.permutation(len(x_train))
        d_losses, g_losses = [], []

        for start in range(0, len(x_train), batch_size):
            idx = perm[start : start + batch_size]
            batch_imgs = np.stack([augment_image(x_train[i], rng) for i in idx])
            batch_conds = c_train[idx]
            dl, gl = train_step(batch_imgs, batch_conds)
            d_losses.append(float(dl.numpy()))
            g_losses.append(float(gl.numpy()))

        elapsed = round(time.perf_counter() - t0, 2)
        mean_d = round(float(np.mean(d_losses)), 4)
        mean_g = round(float(np.mean(g_losses)), 4)
        history["epochs"].append(epoch)
        history["d_loss"].append(mean_d)
        history["g_loss"].append(mean_g)
        history["epoch_seconds"].append(elapsed)
        print(f"Epoch {epoch:03d}/{epochs} | D_loss={mean_d:.4f} | G_loss={mean_g:.4f} | {elapsed}s")

        if epoch % save_every == 0 or epoch == epochs:
            generator.save(ckpt_path / "generator.keras")
            discriminator.save(ckpt_path / "discriminator.keras")
            save_sample_grid(generator, latent_dim, sample_conds, rep_path / f"cgan_samples_epoch_{epoch:03d}.png", epoch)

    # Save training history + loss curve
    (ckpt_path / "training_history.json").write_text(json.dumps(history, indent=2), encoding="utf-8")
    fig, ax = plt.subplots(figsize=(7, 4))
    ax.plot(history["epochs"], history["d_loss"], label="Discriminator Loss")
    ax.plot(history["epochs"], history["g_loss"], label="Generator Loss")
    ax.set_xlabel("Epoch")
    ax.set_ylabel("BCE Loss")
    ax.set_title("WeaveGen AI cGAN Training Loss")
    ax.legend()
    plt.tight_layout()
    plt.savefig(rep_path / "cgan_losses.png", dpi=120)
    plt.close(fig)
    print(f"Saved checkpoints to {ckpt_path} and reports to {rep_path}")
    return history


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Train the WeaveGen AI cGAN model")
    parser.add_argument("--manifest", default="data/processed/dataset_manifest.json")
    parser.add_argument("--dataset", default="data/neural_loom")
    parser.add_argument("--checkpoints", default="backend/checkpoints")
    parser.add_argument("--reports", default="ml/reports")
    parser.add_argument("--epochs", type=int, default=10)
    parser.add_argument("--batch-size", type=int, default=16)
    parser.add_argument("--img-size", type=int, default=64, choices=[64, 128])
    parser.add_argument("--latent-dim", type=int, default=100)
    parser.add_argument("--save-every", type=int, default=5)
    args = parser.parse_args()

    train_cgan(
        manifest_path=args.manifest,
        dataset_root=args.dataset,
        checkpoint_dir=args.checkpoints,
        reports_dir=args.reports,
        epochs=args.epochs,
        batch_size=args.batch_size,
        img_size=args.img_size,
        latent_dim=args.latent_dim,
        save_every=args.save_every,
    )
