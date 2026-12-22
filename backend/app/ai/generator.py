"""Conditional GAN Generator network (TensorFlow / Keras).

Inputs:
- noise vector z: shape (latent_dim,)
- condition vector c: shape (cond_dim,)
Output:
- generated RGB handloom pattern image: shape (img_size, img_size, 3) in [-1, 1].
"""
from app.ai.conditions import COND_DIM


def build_generator(latent_dim: int = 100, cond_dim: int = COND_DIM, img_size: int = 64):
    """Build and return the Keras Conditional Generator model."""
    import tensorflow as tf
    from tensorflow.keras import layers

    if img_size not in (64, 128):
        raise ValueError("img_size must be 64 or 128")

    noise_in = layers.Input(shape=(latent_dim,), name="noise_input")
    cond_in = layers.Input(shape=(cond_dim,), name="condition_input")

    # Concatenate latent noise with condition vector
    x = layers.Concatenate(name="noise_cond_concat")([noise_in, cond_in])
    x = layers.Dense(4 * 4 * 256, use_bias=False)(x)
    x = layers.BatchNormalization()(x)
    x = layers.LeakyReLU(0.2)(x)
    x = layers.Reshape((4, 4, 256))(x)

    # Upsample with bilinear UpSampling2D + Conv2D to avoid Conv2DTranspose checkerboard artifacts
    for filters in (128, 64, 32, 16):
        x = layers.UpSampling2D(size=(2, 2), interpolation="bilinear")(x)
        x = layers.Conv2D(filters, kernel_size=3, strides=1, padding="same", use_bias=False)(x)
        x = layers.BatchNormalization()(x)
        x = layers.LeakyReLU(0.2)(x)

    if img_size == 128:
        x = layers.UpSampling2D(size=(2, 2), interpolation="bilinear")(x)
        x = layers.Conv2D(16, kernel_size=3, strides=1, padding="same", use_bias=False)(x)
        x = layers.BatchNormalization()(x)
        x = layers.LeakyReLU(0.2)(x)

    out = layers.Conv2D(3, kernel_size=3, padding="same", activation="tanh", name="generated_image")(x)
    return tf.keras.Model([noise_in, cond_in], out, name="WeaveGen_cGAN_Generator")
