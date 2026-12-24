"""One of Light Life's page pictures (2026-12-23), from the 2024 renders, whole:

  three-wide.webp   the three lamps on the page's own soft yellow and blue (images.py's field and relight),
                    over two of the page's three columns

    python3 tools/light-life/wide.py"""
import os
import sys

import numpy as np
from PIL import Image
from scipy import ndimage as nd

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import images  # noqa: E402

images.SOURCE = os.environ.get("LIGHT_LIFE", os.path.expanduser("~/Documents/Career/Portfolio/Sejong/light life"))
Image.MAX_IMAGE_PIXELS = None
W, H = 2100, 1336
BG = 215
def ease(t):
    t = np.clip(t, 0, 1)
    return t * t * (3 - 2 * t)


def foot_row(a):
    """The floor's last rows as one, its grain smoothed (or it draws stripes down)."""
    n = a.shape[1] / 40
    return nd.gaussian_filter1d(a[-60:].mean(axis=0, keepdims=True), n, axis=1, mode="nearest")


def studio(a, x0, x1, foot, at):
    """The render's columns x0 to x1, its gray wall carried up and its floor down, its lamps' foot (y) at
    this share of the height."""
    a = a[:, x0:x1]
    h = round((x1 - x0) * H / W)
    up = round(at * h - foot)
    a = np.concatenate([np.full((max(up, 0), a.shape[1], 3), BG, np.float32), a[max(-up, 0):]])
    down = h - a.shape[0]
    if down > 0:
        a = np.concatenate([a, np.repeat(foot_row(a), down, axis=0)])
    return Image.fromarray(np.clip(a[:h] + .5, 0, 255).astype(np.uint8)).resize((W, H), Image.LANCZOS)


def grain(im, amount=2.2):
    """A fine grain, so the soft grounds do not band."""
    a = np.asarray(im).astype(np.float32)
    n = nd.gaussian_filter(np.random.default_rng(5).normal(0, 1, a.shape[:2]), .6)
    return Image.fromarray(np.clip(a + (n / n.std() * amount)[..., None] + .5, 0, 255).astype(np.uint8))


def three():
    a = np.asarray(Image.open(images.src("Image/A-1.254.jpg")).convert("RGB")).astype(np.float32)
    g = images.field(W, H, [(.55, .06, .32, images.YELLOW, .9), (.53, 0, .13, images.DEEP, .45),
                            (0, 1, .32, images.BLUE, .9)])
    images.save(grain(images.relight(studio(a, 0, 1500, 594, .73), g, BG)), "three-wide", quality=92)


if __name__ == "__main__":
    os.makedirs(images.OUT, exist_ok=True)
    three()
