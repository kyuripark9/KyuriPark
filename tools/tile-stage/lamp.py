"""Makes Light Life's Work tile: the lamp itself in a sky (README.md here).

    python3 tools/tile-stage/lamp.py              # assets/images/light-life/stage.jpg + .mp4
    python3 tools/tile-stage/lamp.py --out DIR    # somewhere else, to compare
    python3 tools/tile-stage/lamp.py --raster     # the render's pixels keyed, as until 2026-12-14

Since 2026-12-14 the lamp is drawn as shapes, as on Light Life's page's first screen
(tools/light-life/vector.py; the user's ask: "썸네일 이미지도 이렇게 바꿔줘", once the page's was):
its edges sharp, its head's turn going up eased (coming down, the render's own), its base's top face always there with the sky in it, its
base's light on the floor in its own color; the video 1440 x 2000 as the other tiles' (720 x
1000 before), dithered by half a level, at -crf 19.

Since 2026-11-28 (the user's asks: the product, not its app; then in a sky, "sunlight 에 관련된
작업이니"; the moving shadow under it kept). The lamp is its own 2024 render, `linked_1.252.avi`
(1500 x 844, 6 s, a light gray studio): the head turned down upright, the base's flash, its color
coming in. It is keyed off the studio (the render draws a dark outline round the lamp, so all
the frame's border reaches without crossing a dark pixel is studio; the base, which never moves,
is one clean pill), and floats in a sky (`light-life-sky.jpg`, below; overcast until 2026-12-11,
a sunny day's blue with white clouds since; a soft sunset tried and turned back: SKY_TIME) with the
render's own floor shadow and floor light laid on the sky under it (each pixel of the studio
floor against the studio's unlit gray, per channel, so the base's color shows), so they move as
the lamp does. Its sun spills a little light into the gray round the head.

The loop (180 frames, 30 fps), opening on the still: lit; its light going out; the head turned
up and set back down; the base's flash; its color coming in; lit.

Sky: "Cloudy Sky (Via Andrea Costa) in 2024.01.jpg" by CAPTAIN RAJU, Wikimedia Commons, CC0
(no credit needed), cropped to the clouds left of its streetlight and above its roofs
(x 965 to 3699, y 0 to 3797 of 5792 x 4344) and set to 1440 x 2000.

Needs numpy, Pillow, and scipy (`python3 -m pip install --user numpy pillow scipy`), an ffmpeg
(as make.py finds one), and the render at LAMP_AVI (default below).
"""
import os
import shutil
import subprocess
import sys
import tempfile

import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as nd

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
AVI = os.environ.get("LAMP_AVI", os.path.expanduser(
    "~/Documents/Portfolio/Sejong/light life/linked_1.252.avi"))
SKY = os.path.join(HERE, "light-life-sky.jpg")
OUT = "assets/images/light-life/stage"
sys.path.insert(0, HERE)
from make import find_ffmpeg  # noqa: E402

# The sky's time of day, from the same cloud photo: its darker parts made the sky between the
# clouds, its brighter parts the clouds (tint_sky), each a ramp from overhead (0) to the foot (1).
# None: the overcast photo as it is, as from 2026-11-28. "day": a sunny day, from 2026-12-11 (the
# user's ask: the site read dark and gloomy; they want to come across as a positive designer
# people want to work with), its blue at full saturation but lighter (muted blues, tried that
# afternoon to sit with the rest of Work, read gray and gloomy). "dusk": a soft sunset (periwinkle
# overhead, lavender, peach, pale gold at the foot, the clouds lit warm), the user's pick later
# on 2026-12-11 ("연한 노을로 해줘"), then turned back to the day's blue the same afternoon ("다시
# 파란색으로 되돌려줘"); kept here to compare.
SKY_TIME = "day"
SKIES = {
    "day": {"ease": .85,
            "sky": [(0, (93, 151, 221)), (1, (202, 227, 245))],
            "cloud": [(0, (250, 250, 248)), (1, (250, 250, 248))]},
    "dusk": {"ease": 1,
             "sky": [(0, (120, 146, 196)), (.4, (196, 176, 204)), (.72, (246, 186, 158)),
                     (1, (252, 214, 170))],
             "cloud": [(0, (250, 238, 236)), (.5, (255, 236, 226)), (1, (255, 240, 214))]},
}


def tint_sky(img, time):
    """The overcast photo in SKIES[time]: by its lightness, from its 20th percentile (all sky) to
    its 92nd (all cloud), eased so the clouds keep soft edges."""
    c = np.asarray(img).astype(np.float32)
    l = c.mean(2)
    lo, hi = np.percentile(l, 20), np.percentile(l, 92)
    m = (np.clip((l - lo) / (hi - lo), 0, 1) ** 1.6)[..., None]
    t = SKIES[time]
    y = np.linspace(0, 1, c.shape[0], dtype=np.float32) ** t["ease"]

    def ramp(stops):
        at = [p for p, _ in stops]
        return np.stack([np.interp(y, at, [col[i] for _, col in stops]) for i in range(3)],
                        1)[:, None, :].astype(np.float32)
    return Image.fromarray((ramp(t["sky"]) * (1 - m) + ramp(t["cloud"]) * m).clip(0, 255).astype(np.uint8))


# the render: its studio's unlit gray, the base (rows), the base's top face (seen while the
# head is tilted), and the box the lamp is cut to
STUDIO = 233.0
BASE_TOP, BASE_BOT, FACE_TOP = 568, 741, 528
BX, BY, BW, BH = 500, 20, 610, 730
# the box's scale and place in the 720 x 1000 tile
S0, X0, Y0 = .87, 142, 152


def R(a, b, s=1):
    return list(range(a, b + (1 if s > 0 else -1), s))


SEQ = [172] * 20 + R(132, 86, -2) + R(24, 1, -1) + [1] * 6 + R(1, 24) + R(25, 47) + R(78, 132) + R(133, 136)
assert len(SEQ) == 180


def lum(a):
    return a[..., 0] * .299 + a[..., 1] * .587 + a[..., 2] * .114


def load(frames, n):
    return np.asarray(Image.open(f"{frames}/{n:04d}.png").convert("RGB")).astype(np.float32)


def pill(frames):
    """The base, from a frame with its light off: every row between its outline's ends."""
    l = lum(load(frames, 60))
    m = np.zeros(l.shape, bool)
    for y in range(BASE_TOP, BASE_BOT + 1):
        d = np.where(l[y, 480:1020] < 85)[0]
        if len(d):
            m[y, 480 + d.min():480 + d.max() + 1] = True
    return m


def key(a, base):
    """The lamp's alpha (0..1) in a studio frame, and the frame with its base's top face dimmed."""
    l = lum(a)
    dark = nd.binary_dilation(l < 85, iterations=1)
    lab, _ = nd.label(~dark)
    border = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
    fg = nd.binary_fill_holes(~np.isin(lab, border[border > 0]))
    fg = nd.binary_opening(fg, iterations=2)
    lab2, k2 = nd.label(fg)
    if k2 > 1:
        fg = lab2 == (1 + int(np.argmax(nd.sum(fg, lab2, range(1, k2 + 1)))))
    fg[BASE_TOP:] = base[BASE_TOP:]
    face = (l < 200) & ~fg
    face[:FACE_TOP] = False
    face[BASE_TOP + 4:] = False
    face[:, :519] = False
    face[:, 981:] = False
    lab3, _ = nd.label(face)
    touch = np.unique(lab3[nd.binary_dilation(fg, iterations=2) & face])
    face = np.isin(lab3, touch[touch > 0])
    a = a.copy()
    a[face] *= .55
    fg = nd.binary_erosion(fg | face, iterations=1)
    return nd.gaussian_filter(fg.astype(np.float32), 0.7), a


yy, xx = np.mgrid[0:844, 0:1500].astype(np.float32)
# where the floor's shadow and light are kept: round the base's foot, fading out
FLOOR = np.clip(1 - (((xx - 750) / 480) ** 2 + ((yy - 735) / 150) ** 2), 0, 1) ** 1.5 \
    * np.clip((844 - yy) / 70, 0, 1)


def tile(a, alpha, sky_img, W):
    k = W / 720
    return place(a, alpha, sky_img, W, round(W * 25 / 18), S0 * k, X0 * k, Y0 * k, k)


def place(a, alpha, sky_img, W, H, s, X, Y, k=None):
    """The lamp's box at scale s with its corner at (X, Y) in a W x H frame of the sky (sky_img
    resized to it), its floor's shadow and light on the sky under it and its sun's glow round the
    head (k, the glow's scale, s / S0 by default). The tile's frame is one (tile); Light Life's
    page's first screen another, wide (tools/light-life/hero.py, since 2026-12-14)."""
    k = s / S0 if k is None else k
    sky = np.asarray(sky_img.resize((W, H), Image.LANCZOS)).astype(np.float32)
    # the floor under it: the studio floor against its unlit gray, laid on the sky
    ratio = 1 + (a / STUDIO - 1) * (FLOOR * (1 - alpha))[..., None]
    m = Image.fromarray(np.clip(ratio * 128, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(5))
    m = np.asarray(m.resize((round(1500 * s), round(844 * s)), Image.LANCZOS)).astype(np.float32)
    ox, oy = round(X - BX * s), round(Y - BY * s)
    r = np.full((H, W, 3), 128, np.float32)
    x1, y1 = max(ox, 0), max(oy, 0)
    x2, y2 = min(ox + m.shape[1], W), min(oy + m.shape[0], H)
    r[y1:y2, x1:x2] = m[y1 - oy:y2 - oy, x1 - ox:x2 - ox]
    r /= 128
    sky = sky * np.minimum(r, 1) ** 2.6
    sky = sky + (255 - sky) * np.clip(np.maximum(r - 1, 0) * 3.5, 0, 1)
    # the lamp
    rgba = np.dstack([a, alpha * 255]).clip(0, 255).astype(np.uint8)[BY:BY + BH, BX:BX + BW]
    L = Image.fromarray(rgba).resize((round(BW * s), round(BH * s)), Image.LANCZOS)
    lay = np.zeros((H, W, 4), np.float32)
    x, y = round(X), round(Y)
    lay[y:y + L.size[1], x:x + L.size[0]] = np.asarray(L).astype(np.float32)
    al = lay[..., 3:] / 255
    o = sky * (1 - al) + lay[..., :3] * al
    # its sun's light spilling into the sky round the head
    hot = np.where(lay[..., :3].mean(2) * al[..., 0] > 235, 255, 0).astype(np.uint8)
    glow = np.asarray(Image.fromarray(hot).filter(ImageFilter.GaussianBlur(40 * k))).astype(np.float32)[..., None] / 255
    o = o + (255 - o) * glow * .45
    return Image.fromarray(o.clip(0, 255).astype(np.uint8))


def main():
    args = sys.argv[1:]
    base = os.path.join(ROOT, OUT)
    if "--out" in args:
        d = os.path.abspath(args[args.index("--out") + 1])
        os.makedirs(d, exist_ok=True)
        base = os.path.join(d, "light-life-stage")
    ff = find_ffmpeg()
    tmp = tempfile.mkdtemp(prefix="tile-lamp-")
    try:
        frames, loop = os.path.join(tmp, "frames"), os.path.join(tmp, "loop")
        os.makedirs(frames)
        os.makedirs(loop)
        print("reading the render, ", end="", flush=True)
        subprocess.run([ff, "-loglevel", "error", "-i", AVI, os.path.join(frames, "%04d.png")], check=True)
        sky = Image.open(SKY).convert("RGB")
        if SKY_TIME:
            sky = tint_sky(sky, SKY_TIME)
        if "--raster" in args:
            base_pill = pill(frames)
            print("keying and staging, ", end="", flush=True)
            for n in sorted(set(SEQ)):  # each render frame once; the loop repeats some
                alpha, a = key(load(frames, n), base_pill)
                tile(a, alpha, sky, 720).save(os.path.join(tmp, f"t{n:04d}.png"))
                if n == SEQ[0]:
                    tile(a, alpha, sky, 1440).save(os.path.join(tmp, "still.png"))
        else:
            sys.path.insert(0, os.path.join(ROOT, "tools", "light-life"))
            import vector  # (here: it imports this file)
            W, H, k = 1440, 2000, 2
            sky = np.asarray(sky.resize((W, H), Image.LANCZOS)).astype(np.float32)
            print("fitting the shapes, ", end="", flush=True)
            L = vector.Lamp(frames)
            print("drawing, ", end="", flush=True)
            shots = vector.shots(SEQ)
            for n, fall in sorted(set(shots)):
                o = vector.scene(L, n, sky, S0 * k, X0 * k, Y0 * k, k, fall)
                o = o + np.random.default_rng(2 * n + fall).uniform(-.5, .5, o.shape)
                Image.fromarray(o.clip(0, 255).astype(np.uint8)).save(os.path.join(tmp, f"t{n:04d}{'d' * fall}.png"))
                if (n, fall) == shots[0]:
                    shutil.copy(os.path.join(tmp, f"t{n:04d}.png"), os.path.join(tmp, "still.png"))
        names = [f"t{n:04d}{'d' * fall}.png" for n, fall in vector.shots(SEQ)] if "--raster" not in args \
            else [f"t{n:04d}.png" for n in SEQ]
        for i, name in enumerate(names):
            shutil.copy(os.path.join(tmp, name), os.path.join(loop, f"{i:04d}.png"))
        print("encoding.")
        subprocess.run([ff, "-loglevel", "error", "-y", "-framerate", "30",
                        "-i", os.path.join(loop, "%04d.png"), "-c:v", "libx264", "-preset", "slow",
                        "-crf", "22" if "--raster" in args else "19", "-pix_fmt", "yuv420p",
                        "-movflags", "+faststart", "-an",
                        base + ".mp4"], check=True)
        Image.open(os.path.join(tmp, "still.png")).save(base + ".jpg", quality=88, optimize=True,
                                                         progressive=True)
        print(base + ".jpg", base + ".mp4")
    finally:
        shutil.rmtree(tmp)


if __name__ == "__main__":
    main()
