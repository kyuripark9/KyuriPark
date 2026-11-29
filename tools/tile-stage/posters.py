"""Makes Editorial Collection's Work tile: its posters hung on an old stone wall (README.md here).

    python3 tools/tile-stage/posters.py              # assets/images/pieces/editorial-posters*
    python3 tools/tile-stage/posters.py --out DIR    # somewhere else, to compare

Since 2026-11-28 (the user's ask, with a gougoucore.com tile of a banner hung on an old stone
wall: "포스터들로 ... 같은 배경 위에 포스터 여러개가 번갈아가며 나오게"; the WAVE LENGTH font
book before, book.html). On the wall a poster hangs from two black binder clips on strings, as
the user's own mockup in Archive (019) hangs its posters; every 1.2 s it is swapped for the next,
cut like a GIF's frames, so all five show in the loop. Each hangs a little differently, as if hung
by hand (a little moved and turned, its top sagging more or less between the clips, its paper
waving a little). One tile (since that night, the user's ask: "Editorial collection 이 지금은
두칸을 차지하고 있는데, 한칸으로 줄여줘"): the wall's middle half, so its stones and the poster
keep their size; before, the wide tile, the whole wall, a poster in each half, the halves taking
turns.

The posters are the print files (POSTERS, below): Regine Schumann's and ZINO VATNAYA's for MMCA
Seoul 2020, and the Just Jerk dance festival's three (節度, yellow, dark).

Wall (since that evening, the user's ask: "좀더 realistic한 회색 돌벽으로"; worn beige concrete
for an afternoon, the user's ask for a background as if photographed by hand, and a photo of an
old stone wall before that, flat in overcast light): Poly Haven's "Rock Wall 08" by Amal Kumar,
CC0 (no credit needed), weathered stones in rough courses, a scan of a real wall. Its 4k maps,
the whole of its 1.8 m wide and 1.25 m of its height, are baked into `editorial-wall.jpg` (2880 x
2000) by `--bake` (below): its colors grayed, each stone lit by its own relief (the scan's normal
map) from a soft daylight from the upper left, its joints and hollows darkened by its occlusion
map. So a poster, 31% of the wall's width (62% of the tile's), is an A1 sheet, about four stones wide, as the
banner on gougoucore.com's wall is. The whole frame, posters and all, is then graded as one
phone photo, kept from the afternoon's ask: a soft uneven light, falling off to the corners;
a slightly warm white balance; blacks lifted a little, whites held down; a touch soft; the
sensor's noise, new each shot, and each shot a hair brighter or darker than the last.

    python3 tools/tile-stage/posters.py --bake DIR   # DIR: rock_wall_08_{diff,nor_gl,ao}_4k.jpg
                                                     # from polyhaven.com/a/rock_wall_08

Writes the tile's still (editorial-posters.jpg, 1440 x 2000, the loop's first frame) and its
loop (editorial-posters.mp4, 720 x 1000, 6 s, 30 fps).
Needs numpy, Pillow, and scipy (`python3 -m pip install --user numpy pillow scipy`), an ffmpeg
(as make.py finds one), and the posters' files in POSTER_DIR (default below).
"""
import math
import os
import random
import shutil
import subprocess
import sys
import tempfile

import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as nd

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
POSTER_DIR = os.environ.get("POSTER_DIR", os.path.expanduser("~/Documents/Portfolio/Sejong/poster"))
WALL = os.path.join(HERE, "editorial-wall.jpg")
OUT = "assets/images/pieces/editorial-posters"
sys.path.insert(0, HERE)
from make import find_ffmpeg  # noqa: E402

POSTERS = {
    "regine": "bcd_poster1(smaller).jpg",   # Regine Schumann, MMCA Seoul 2020 (pink)
    "jeoldo": "bcd_poster2(smaller).jpg",   # Just Jerk, 節度 (red over blue)
    "jerk-yellow": "bcd_poster3.jpg",       # Just Jerk (yellow)
    "zino": "외주-02.jpg",                  # ZINO VATNAYA, MMCA Seoul 2020 (blue)
    "jerk-dark": "외주-03.jpg",             # Just Jerk (dark, orange)
}

# Which poster hangs when, in seconds of the 6 s loop: each in turn for 1.2 s, the two blue ones
# (節度, ZINO VATNAYA) never one after the other, the loop opening on Regine Schumann's.
SCHEDULE = [(0, "regine"), (1.2, "jeoldo"), (2.4, "jerk-yellow"), (3.6, "zino"), (4.8, "jerk-dark")]
SEED = 11        # picks how each poster happens to hang
FPS, SECONDS = 30, 6

# The still's size, a tile's (the loop is half of it), out of the baked wall's middle
W, H = 1440, 2000
WALL_W = 2880                    # the baked wall's width (bake), its height H
PW = round(W * 0.62)             # a poster's width; its height is A-size's, √2 of it
PH = round(PW * math.sqrt(2))
TOP = 292                        # its top edge's height on the wall
CLIP_AT = 0.075                  # the clips' places along its top, from either side
# the wall's light (bake): from the upper left, a little toward you, soft (ambient + direct)
SUN = np.array([-0.5, 0.42, 0.76])
SUN = SUN / np.linalg.norm(SUN)


def bake(src):
    """editorial-wall.jpg from Rock Wall 08's 4k maps in src: the scan's colors grayed (a little
    of its warmth kept), lit by SUN through its normal map, its hollows by its occlusion map."""
    Image.MAX_IMAGE_PIXELS = None

    def load(name):
        im = Image.open(os.path.join(src, f"rock_wall_08_{name}_4k.jpg")).convert("RGB")
        h = round(im.width / (WALL_W / H))             # the whole width, the wall's height
        return np.asarray(im.crop((0, 0, im.width, h)).resize((WALL_W, H), Image.LANCZOS),
                          np.float32) / 255
    albedo, nor, ao = load("diff"), load("nor_gl"), load("ao")[..., 0]
    g = albedo.mean(axis=2, keepdims=True)
    albedo = g + (albedo - g) * 0.55                   # gray stone, a hint of its own color
    n = nor * 2 - 1                                    # OpenGL: x right, y up, z out
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    direct = np.clip((n * SUN).sum(axis=2), 0, None) / SUN[2]   # a flat face: 1
    shade = (0.4 + 0.6 * direct) * ao ** 0.75
    wall = np.clip(albedo * shade[..., None] * 1.55, 0, 1)
    Image.fromarray((wall * 255 + 0.5).astype(np.uint8)).save(WALL, quality=90)
    print("wrote", WALL)


def wall_lit():
    """The wall, baked (bake), its middle a tile wide: its light comes with the frame's (light,
    grade)."""
    x0 = (WALL_W - W) // 2
    return np.asarray(Image.open(WALL).convert("RGB").crop((x0, 0, x0 + W, H)), np.float32) / 255


def light():
    """The room's light on the wall and the posters alike: a soft pool a little left of middle and
    above it, falling off unevenly to the corners, as a phone's photo of a wall in a room is."""
    y, x = np.mgrid[0:H, 0:W].astype(np.float32)
    u, v = x / W, y / H
    pool = np.exp(-(((u - 0.4) / 0.6) ** 2 + ((v - 0.42) / 0.72) ** 2))
    return (0.62 + 0.46 * pool) * (1.03 - 0.1 * v)


def grade(img, shot):
    """The frame as one phone photo (img in 0..1, H x W x 3): warm, flat, soft, noisy; `shot`
    seeds this shot's noise and exposure."""
    rng = np.random.default_rng(1000 + shot)
    img = img * (1 + rng.uniform(-0.015, 0.015))
    img = img * np.array([1.02, 1.0, 0.96], np.float32)                 # a little warm
    g = img.mean(axis=2, keepdims=True)
    img = g + (img - g) * 0.88                                          # a little less color
    img = 0.035 + 0.92 * img                                            # blacks up, whites down
    img = nd.gaussian_filter(img, (0.8, 0.8, 0))                        # a touch soft
    noise = rng.normal(0, 0.016, (H, W, 1)) + rng.normal(0, 0.006, (H, W, 3))
    img = img + nd.gaussian_filter(noise, (0.6, 0.6, 0))
    return np.clip(img, 0, 1)


def load_poster(name):
    src = Image.open(os.path.join(POSTER_DIR, POSTERS[name]))
    src.draft("RGB", (PW * 2, PH * 2))                  # decode a large JPEG at a fraction
    img = src.convert("RGB").resize((PW, PH), Image.LANCZOS)
    a = np.asarray(img, np.float32) / 255
    # printed, on paper, in daylight: a little less saturated, its whites the paper's
    g = a.mean(axis=2, keepdims=True)
    a = g + (a - g) * 0.93
    return a * 0.96 + 0.01


def hang(rng):
    """How a poster happens to hang: shift, turn, sag between the clips, waves in its paper."""
    return dict(dx=rng.uniform(-7, 7), dy=rng.uniform(-6, 6), turn=rng.uniform(-0.55, 0.55),
                sag=rng.uniform(6, 14), phase=rng.uniform(0, 2 * math.pi),
                waves=rng.uniform(1.1, 1.9), wave=rng.uniform(0.03, 0.05))


def place(poster, h, cx):
    """The poster on the wall at center x cx: its colors (RGB), its coverage (alpha), the box it
    lies in, and where its clips are. Each wall pixel is mapped back onto the paper."""
    ang = math.radians(h["turn"])
    c, s = math.cos(ang), math.sin(ang)
    ox, oy = cx + h["dx"], TOP + PH / 2 + h["dy"]
    r = math.hypot(PW, PH) / 2 + 24
    x0, x1 = int(ox - r), int(ox + r) + 1
    y0, y1 = int(oy - r), int(oy + r) + 1
    y, x = np.mgrid[y0:y1, x0:x1].astype(np.float32)
    # back to the paper: un-turn, then lift by the sag (the top drooping between the clips)
    px = c * (x - ox) + s * (y - oy) + PW / 2
    py = -s * (x - ox) + c * (y - oy) + PH / 2
    uu = np.clip(px / PW, 0, 1)
    sag = h["sag"] * np.sin(np.pi * np.clip((uu - CLIP_AT) / (1 - 2 * CLIP_AT), 0, 1))
    py = py - sag * np.exp(-np.maximum(py, 0) / (PH * 0.18))
    edge = np.minimum.reduce([px + 0.5, PW - px + 0.5, py + 0.5, PH - py + 0.5])
    alpha = np.clip(edge, 0, 1)
    rgb = np.stack([nd.map_coordinates(poster[..., k], [py, px], order=1, mode="nearest")
                    for k in range(3)], axis=-1)
    # its light: the paper's waves (soft vertical folds), the tension from each clip, a little
    # more light at the top and left, and its grain
    u, v = px / PW, np.clip(py / PH, 0, 1)
    # waves: the curl left from its roll, broad, stronger toward its free foot
    shade = 1 + h["wave"] * (np.sin(2 * np.pi * h["waves"] * u + h["phase"])
                             + 0.4 * np.sin(2 * np.pi * h["waves"] * 2.3 * u + 2 * h["phase"])) * (0.3 + 0.7 * v)
    # the top bowing away from the wall between the clips: a soft shade just under it
    mid = np.sin(np.pi * np.clip((u - CLIP_AT) / (1 - 2 * CLIP_AT), 0, 1))
    shade -= 0.05 * mid * np.exp(-np.maximum(py, 0) / (PH * 0.035)) * (h["sag"] / 10)
    # the pull from each clip: a few fine diagonal ridges fanning into the paper
    for cu in (CLIP_AT, 1 - CLIP_AT):
        d = np.hypot((u - cu) * PW, py) / (PW * 0.2)
        diag = np.sin(((u - cu) * PW * np.sign(0.5 - cu) - py) / 22)
        shade += 0.04 * diag * np.exp(-d * d)
    shade *= 1.04 - 0.09 * v - 0.04 * u
    # its foot curling a little off the wall: darker along the bottom edge
    shade -= 0.06 * np.exp(-np.maximum(PH - py, 0) / (PH * 0.02))
    rgb = rgb * shade[..., None]
    rgb += np.random.default_rng(int(h["phase"] * 1000)).normal(0, 0.008, rgb.shape[:2])[..., None]
    clips = []
    for cu in (CLIP_AT, 1 - CLIP_AT):
        lx, ly = cu * PW - PW / 2, -PH / 2
        clips.append((ox + c * lx - s * ly, oy + s * lx + c * ly))
    return np.clip(rgb, 0, 1), alpha, (x0, y0, x1, y1), clips, h["turn"]


def clip_sprite(turn):
    """A black binder clip seen from the front, its front wire handle folded up over it; drawn at
    4 times and brought down, so its edges are soft. Returns RGBA and its anchor (the jaw's
    middle, on the paper's top edge) and the handle's top (where the string is tied)."""
    k = 4
    w, h = 96 * k, 140 * k
    im = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    ax, ay = w // 2, 84 * k                              # the jaw's middle, on the paper's edge
    bw_top, bw_bot = 25 * k, 28 * k                      # the body's half widths
    top_y, bot_y = ay - 9 * k, ay + 30 * k               # it grips the paper, mostly over it
    # the handles: two loops of steel wire folded up, seen from the front as one ∩, their feet
    # hooked into the body's rolled top
    hw, hy = 19 * k, top_y - 44 * k
    wire = int(3.4 * k)
    for col, wd in (((52, 52, 54, 255), wire + 2 * k), ((206, 206, 208, 255), wire),
                    ((245, 245, 246, 255), max(wire // 3, 1))):
        for sx in (-1, 1):
            d.line([(ax + sx * hw, top_y + 3 * k), (ax + sx * (hw - 3 * k), hy + 12 * k)],
                   fill=col, width=wd)
        d.arc([ax - hw + 3 * k - wd // 2, hy, ax + hw - 3 * k + wd // 2, hy + 24 * k],
              180, 360, fill=col, width=wd)
    # the body: black steel, its top rolled (a fold catching the light), a line where it bends
    # round the paper, its bottom edge
    d.polygon([(ax - bw_top, top_y), (ax + bw_top, top_y), (ax + bw_bot, bot_y), (ax - bw_bot, bot_y)],
              fill=(17, 17, 18, 255))
    d.rectangle([ax - bw_top, top_y, ax + bw_top, top_y + 6 * k], fill=(36, 36, 38, 255))
    d.line([(ax - bw_top + 2 * k, top_y + k), (ax + bw_top - 2 * k, top_y + k)], fill=(112, 112, 116, 255), width=k)
    d.line([(ax - bw_top - k, top_y + 9 * k), (ax + bw_top + k, top_y + 9 * k)], fill=(44, 44, 46, 255), width=k)
    d.line([(ax - bw_bot + 2 * k, bot_y - k), (ax + bw_bot - 2 * k, bot_y - k)], fill=(58, 58, 60, 255), width=k)
    for sx in (-1, 1):                                   # the wire's feet in the roll
        x = ax + sx * hw
        d.ellipse([x - 3 * k, top_y, x + 3 * k, top_y + 6 * k], fill=(170, 170, 174, 255))
    im = im.rotate(-turn, resample=Image.BICUBIC, center=(ax, ay))
    im = im.resize((w // k, h // k), Image.LANCZOS)
    a = math.radians(turn)
    ty = (hy - ay) / k + 1
    knot = (-math.sin(a) * ty, math.cos(a) * ty)
    return im, (ax // k, ay // k), knot


def frame(wall, lit, hangs, shot):
    """The wall with its posters (hangs = [(poster, hang, cx), ...]; one now), in the room's
    light (lit), graded as the shot'th photo."""
    img = wall.copy()
    shadow = np.zeros((H, W), np.float32)
    layers = []
    for poster, h, cx in hangs:
        rgb, alpha, (x0, y0, x1, y1), clips, turn = place(poster, h, cx)
        layers.append((rgb, alpha, (x0, y0, x1, y1), clips, turn))
        full = np.zeros((H, W), np.float32)
        cx0, cy0, cx1, cy1 = max(x0, 0), max(y0, 0), min(x1, W), min(y1, H)
        full[cy0:cy1, cx0:cx1] = alpha[cy0 - y0:cy1 - y0, cx0 - x0:cx1 - x0]
        # paper a little off the wall: a soft shadow down and right, a closer one under it
        far = nd.gaussian_filter(nd.shift(full, (24, 15), order=1), 22)
        near = nd.gaussian_filter(nd.shift(full, (6, 4), order=1), 5)
        shadow = np.maximum(shadow, 0.42 * far + 0.2 * near)
        for (kx, ky) in clips:
            sx, sy = int(kx), int(ky)
            # the strings' shadows, faint, beside them on the wall
            line = np.zeros((H, W), np.float32)
            line[:max(sy - 30, 0), sx + 10:sx + 12] = 1
            shadow = np.maximum(shadow, 0.18 * nd.gaussian_filter(line, 2.5))
    img *= (1 - np.clip(shadow, 0, 0.75))[..., None]
    out = Image.fromarray((img * 255 + 0.5).astype(np.uint8))
    for rgb, alpha, (x0, y0, x1, y1), clips, turn in layers:
        tile = Image.fromarray((rgb * 255 + 0.5).astype(np.uint8))
        out.paste(tile, (x0, y0), Image.fromarray((alpha * 255 + 0.5).astype(np.uint8)))
    d = ImageDraw.Draw(out, "RGBA")
    for rgb, alpha, box, clips, turn in layers:
        sprite, (axx, ayy), knot = clip_sprite(turn)
        for (kx, ky) in clips:
            # the string, from the handle's top straight up past the tile's top
            tx, ty = kx + knot[0], ky + knot[1]
            d.line([(tx, ty + 2), (tx, -2)], fill=(214, 208, 198, 255), width=2)
            d.line([(tx + 1.2, ty + 2), (tx + 1.2, -2)], fill=(150, 145, 138, 150), width=1)
            # the clip's own small shadow on the paper and wall, then the clip
            sh = sprite.split()[3].filter(ImageFilter.GaussianBlur(4))
            dark = Image.new("RGBA", sprite.size, (0, 0, 0, 0))
            dark.putalpha(sh.point(lambda p: int(p * 0.45)))
            out.paste(dark, (int(kx - axx + 5), int(ky - ayy + 8)), dark)
            out.paste(sprite, (int(round(kx - axx)), int(round(ky - ayy))), sprite)
    img = np.asarray(out, np.float32) / 255 * lit[..., None]
    return Image.fromarray((grade(img, shot) * 255 + 0.5).astype(np.uint8))


def main():
    args = sys.argv[1:]
    out_dir = None
    if "--bake" in args:
        return bake(os.path.expanduser(args[args.index("--bake") + 1]))
    if "--out" in args:
        out_dir = os.path.abspath(args[args.index("--out") + 1])
        os.makedirs(out_dir, exist_ok=True)
    base = (os.path.join(out_dir, os.path.basename(OUT)) if out_dir else os.path.join(ROOT, OUT))
    ff = find_ffmpeg()
    wall, lit = wall_lit(), light()
    rng = random.Random(SEED)
    posters = {n: load_poster(n) for n in POSTERS}
    hangs = {name: hang(rng) for _, name in SCHEDULE}   # one way of hanging each poster
    cuts = [t for t, _ in SCHEDULE] + [SECONDS]
    work = tempfile.mkdtemp(prefix="tile-posters-")
    try:
        seq = os.path.join(work, "seq")
        os.makedirs(seq)
        n = 0
        for shot, ((a, name), b) in enumerate(zip(SCHEDULE, cuts[1:])):
            print(f"{a}-{b} s", flush=True)
            img = frame(wall, lit, [(posters[name], hangs[name], W / 2)], shot)
            if shot == 0:
                img.save(base + ".jpg", quality=82)
            small = img.resize((W // 2, H // 2), Image.LANCZOS)
            still = os.path.join(work, f"cut-{shot}.png")
            small.save(still)
            for _ in range(round(b * FPS) - round(a * FPS)):
                os.symlink(still, os.path.join(seq, f"{n:04d}.png"))
                n += 1
        assert n == FPS * SECONDS
        subprocess.run([ff, "-loglevel", "error", "-y", "-framerate", str(FPS),
                        "-i", os.path.join(seq, "%04d.png"), "-c:v", "libx264", "-preset", "slow",
                        "-crf", "21", "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-an",
                        base + ".mp4"], check=True)
    finally:
        shutil.rmtree(work)
    print("wrote", base + ".jpg", base + ".mp4")


if __name__ == "__main__":
    main()
