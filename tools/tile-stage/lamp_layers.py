"""Light Life's lamp as layers, for the lamp beside the app on its project page (README.md here).

    python3 tools/tile-stage/lamp_layers.py          # assets/prototypes/light-life/lamp/*.webp

Since 2026-12-11 (the user's ask: the product on the left in a day going by, the app on the
right, both changing together as the app is set, so it reads as one connected product). The
lamp is its own 2024 render, as lamp.py uses it (`linked_1.252.avi`, the front view): frame 172
both lights on, frame 60 the base's light off. The render never turns the head's light off, so
its unlit head is drawn here from the render's own tones: the tube's inside the darkest gray of
its face, the glass a frosted gray, lit from above. The page puts the layers back together
(lamp.css): the lamp unlit, dimmed by the daylight round it; the head lit over it as strong as
the app's sunlight; the base's light in the app's color, as strong as its color light, and its
white-hot middle; the floor's shadow and the base's light on the floor.

All layers share one box of the render, x 250 to 1250 and y 20 to 844 (1000 x 824):
    off.webp          the lamp, both lights off (RGBA)
    head.webp         its head, lit (RGBA)
    base.webp         where the base's light is, and how strong (a white mask)
    core.webp         its white-hot middle (a white mask)
    floor-light.webp  the base's light on the floor (a white mask)
    shadow.webp       the floor's shadow (gray, to multiply; white where there is none)
and clouds.webp, the clouds of lamp.py's sky photo (a white mask, 720 x 1000), for the sky the
page painted in the day's colors (no longer used since that evening, nor kept in the site: the
lamp stands alone on the app's head's frame's colors).

Needs what lamp.py needs (numpy, Pillow, scipy, an ffmpeg, the render at LAMP_AVI).
"""
import os
import subprocess
import sys
import tempfile
import shutil

import numpy as np
from PIL import Image
from scipy import ndimage as nd

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, HERE)
import lamp  # noqa: E402
from make import find_ffmpeg  # noqa: E402

OUT = os.path.join(ROOT, "assets/prototypes/light-life/lamp")
LIT, BASE_OFF = 172, 60
X0, Y0, X1, Y1 = 250, 20, 1250, 844           # the layers' box in the render
DISC = (750, 352, 197)                       # the head's round glass: middle and radius
HEAD_BOT = 566                               # the head's foot (the base's top is 568)


def save_rgba(a, path):
    Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(path, "WEBP", quality=88, method=6)


def save_mask(m, path):
    m = np.clip(m, 0, 1)
    a = np.dstack([np.full(m.shape, 255.0)] * 3 + [m * 255])
    save_rgba(a, path)


def main():
    os.makedirs(OUT, exist_ok=True)
    ff = find_ffmpeg()
    tmp = tempfile.mkdtemp(prefix="lamp-layers-")
    try:
        subprocess.run([ff, "-loglevel", "error", "-i", lamp.AVI, os.path.join(tmp, "%04d.png")], check=True)
        pill = lamp.pill(tmp)
        alpha, lit = lamp.key(lamp.load(tmp, LIT), pill)
        _, off = lamp.key(lamp.load(tmp, BASE_OFF), pill)
    finally:
        shutil.rmtree(tmp)

    H, W = alpha.shape
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    head = (yy < HEAD_BOT) & (alpha > 0)
    base = (yy >= HEAD_BOT) & (alpha > 0)
    L = lamp.lum(lit)

    # The unlit head. Its face (inside the dark outline): the tube's inside the darkest gray the
    # face shows, a little lighter at the top, where the studio's light falls, and darker into
    # its corners, away from the glass; the glass a frosted gray, lighter in the middle and at the
    # top, a soft shade at its rim where it sits in the tube.
    face = head & (L > 85)
    g = np.percentile(lit[face], 3, axis=0)
    cx, cy, r = DISC
    d = np.hypot(xx - cx, yy - cy) / r
    shade = (1.12 - 0.22 * np.clip((yy - 108) / 460, 0, 1)) * (1 - 0.16 * np.clip((d - 1.02) / 0.4, 0, 1))
    tube = g * shade[..., None]
    glass = (182 - 26 * d ** 2 + 10 * np.clip((cy - yy) / r, -1, 1))[..., None] * np.array([.985, .99, 1.01])
    glass = glass - (34 * np.clip((d - .94) / .06, 0, 1) ** 2)[..., None]
    inside = nd.gaussian_filter((d < 1).astype(np.float32), 1.2)[..., None]
    unlit = tube * (1 - inside) + glass * inside
    unlit = np.where(face[..., None], unlit, lit)

    lamp_off = np.where(head[..., None], unlit, off)
    rgba = lambda c, a: np.dstack([c, a * 255])
    box = (slice(Y0, Y1), slice(X0, X1))
    save_rgba(rgba(lamp_off, alpha)[box], os.path.join(OUT, "off.webp"))
    save_rgba(rgba(lit, alpha * head)[box], os.path.join(OUT, "head.webp"))

    # The base's light: how much the lit frame is over the unlit one, its brightest channel (the
    # render's light is a yellow; the page colors it), and the middle where it goes white.
    gain = np.clip(lit - off, 0, None).max(2)
    save_mask(np.where(base, gain / np.percentile(gain[base], 99.5), 0)[box], os.path.join(OUT, "base.webp"))
    save_mask(np.where(base, (L - 205) / 45, 0)[box], os.path.join(OUT, "core.webp"))

    # The floor: its shadow, the studio floor against the studio's unlit gray in the frame with
    # the base dark, as lamp.py lays it on the sky; and the base's light on it.
    around = lamp.FLOOR * (1 - alpha)
    ratio = np.clip(lamp.lum(off) / lamp.STUDIO, 0, 1)
    shadow = 1 - (1 - ratio ** 2.6) * around
    shadow = nd.gaussian_filter(shadow, 2.5)
    save_rgba(rgba(np.dstack([shadow * 255] * 3), np.ones_like(shadow))[box], os.path.join(OUT, "shadow.webp"))
    spill = nd.gaussian_filter(np.clip(lit - off, 0, None).max(2) * around, 3)
    save_mask((spill / spill.max())[box], os.path.join(OUT, "floor-light.webp"))

    # The sky's clouds, by lightness, as lamp.py's tint_sky finds them, half size.
    sky = np.asarray(Image.open(lamp.SKY).convert("RGB")).astype(np.float32)
    s = sky.mean(2)
    lo, hi = np.percentile(s, 20), np.percentile(s, 92)
    m = np.clip((s - lo) / (hi - lo), 0, 1) ** 1.6
    m = np.asarray(Image.fromarray((m * 255).astype(np.uint8)).resize((720, 1000), Image.LANCZOS)) / 255
    save_mask(m, os.path.join(OUT, "clouds.webp"))
    for f in sorted(os.listdir(OUT)):
        print(os.path.join(OUT, f), os.path.getsize(os.path.join(OUT, f)) // 1024, "KB")


if __name__ == "__main__":
    main()
