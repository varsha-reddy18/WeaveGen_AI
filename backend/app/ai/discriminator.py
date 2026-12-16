"""Conditional GAN Discriminator network (TensorFlow / Keras).

Inputs:
- image: shape (img_size, img_size, 3) in [-1, 1]
- condition vector c: shape (cond_dim,)
Output:
- real/fake logit: shape (1,)
"""
from app.ai.conditions import COND_DIM


def build_discriminator(cond_dim: int = COND_DIM, img_size: int = 64):
    """Build and return the Keras Conditional Discriminator model."""
    import tensorflow as tf
    from tensorflow.keras import layers

    img_in = layers.Input(shape=(img_size, img_size, 3), name="image_input")
    cond_in = layers.Input(shape=(cond_dim,), name="condition_input")

    # Project condition vector onto a spatial channel matching the image size
    c_map = layers.Dense(img_size * img_size, activation="relu")(cond_in)
    c_map = layers.Reshape((img_size, img_size, 1))(c_map)

    x = layers.Concatenate(axis=-1, name="img_cond_concat")([img_in, c_map])

    for filters in (32, 64, 128, 256):
        x = layers.Conv2D(filters, kernel_size=4, strides=2, padding="same")(x)
        x = layers.LeakyReLU(0.2)(x)
        x = layers.Dropout(0.3)(x)

    x = layers.Flatten()(x)
    out = layers.Dense(1, name="real_fake_logit")(x)
    return tf.keras.Model([img_in, cond_in], out, name="WeaveGen_cGAN_Discriminator")
