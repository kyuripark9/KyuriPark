"""Makes Editorial Collection's Work tile: its posters on a raw concrete wall in sunlight (README.md here).

    python3 tools/tile-stage/posters.py              # assets/images/pieces/editorial-posters*
    python3 tools/tile-stage/posters.py --out DIR    # somewhere else, to compare

Since 2026-11-28 (the user's ask, with a gougoucore.com tile of a banner hung on an old stone
wall: "포스터들로 ... 같은 배경 위에 포스터 여러개가 번갈아가며 나오게"; the WAVE LENGTH font
book before, book.html). On the wall a poster, pasted flat; every 1.2 s it is swapped for the
next, cut like a GIF's frames, so all three show in the loop. Each is put up a little differently,
as if by hand (a little moved and turned, its paper lying a little unevenly). One tile (since that
night, the user's ask: "Editorial collection 이 지금은 두칸을 차지하고 있는데, 한칸으로 줄여줘");
the wide tile before, a poster in each half, the halves taking turns.

The posters are the print files (POSTERS, below): Regine Schumann's for MMCA Seoul 2020, and the
Just Jerk dance festival's 節度 and yellow one; since 2026-11-29 only these three (the user's ask,
with the tile showing each: "포스터는 이 세개만 번갈아가며 보여줘"); until then five, with ZINO
VATNAYA's for MMCA Seoul 2020 and the festival's dark one (외주-02.jpg, 외주-03.jpg), every 1.2 s
over a 6 s loop. A poster is 66% of the frame's width (since 2026-11-29: the user's asks for it
to fill the tile more, then "처음과 지금의 중간정도로", 62.5%, then a little bigger, "포스터의 크기를 아주 조금만 더 키워주고, 전체적으로 빛/그림자 환경이 더 선명하고 강렬하고 대비감 있었으면 좋겠어";
47% before, 78% for an hour), its middle a little above the frame's. It is kept crisp, in its own colors and blacks (since 2026-11-29, the
user's ask: "포스터도 빛이 번지는 느낌 없이 선명하[게]"): in the sun at its own colors, not
blurred or flattened with the wall's grade (crisp, below), the loop the still's full size, so it
stays sharp on a 2x screen (half of it before, 720 x 1000).

The wall (since later on 2026-11-28, the user's ask, with a photo of a poster on a raw concrete
wall in sun: "이런 느낌의 배경으로"; that afternoon and evening, worn beige concrete, then a
scanned stone wall, posters hung from binder clips on strings; on 2026-11-29 for two hours a
smoother, cleaner panel of the same scan, then one halfway between, and back since, the user's
ask: "벽, 그림자, 빛과 사진 느낌을 다시 어젯밤 거친 콘크리트로 바꿔줘"): Poly Haven's
"Concrete" by Rob Tuytel, CC0 (no credit needed), a scan of a real cast concrete wall, its form
joints a metre apart, its pores, its streaks. `--bake` (below) cuts 1.4 m of it, a joint near the
left, covers the tie hole's round swirl under the poster and a void by its left edge with the
wall's own surface from beside them (PATCHES), fills its big pores from the concrete round them,
the fine ones left (since later on 2026-11-29, the user's ask, with crops of each: "벽 위에 이런 큰 구멍들과 무늬들이 어색해. 줄여줘"),
makes it a warm gray (since later that day, the user's asks:
"선명하게 된 것은 좋다! 다만 지금은 너무 차가운 색감이라 따뜻한 색감을 조금 다시 놓어줘", then
"배경을 좀 더 따듯하게"; cool for an hour before), its stains and bands as they are,
its face smooth between its pits, and lights it as since later on 2026-11-29 (the user's ask, with a photo of a poster on a raw concrete wall in soft window light, pinterest.com/pin/616500636530585467: "이 예시처럼 좀 더 선명하고 자연스러운 느낌으로, 배경과 빛 설정 등을 수정"):
soft daylight through a window, a hint warm, mostly from the front, the window's mullion a wide,
soft-edged shade slanting down the wall's right, right of the poster (sun_mask; moved right by
SHIFT since the poster grew, so none of it falls on the poster), the light fading off toward the
lower right; its pits and hollows dark (its occlusion map), its relief faint (its normal map,
smoothed). An hour before, a strong warm sun, deep sharp shade (the user's ask: "전체적으로
빛/그림자 환경이 더 선명하고 강렬하고 대비감 있었으면 좋겠어"); before that, a softer warm sun
and a flat, soft phone grade. The poster, flat on the wall, takes the same light. Its paper reads as paper
pasted on the wall (since later on 2026-11-29, the user's ask: "포스터와 벽 사이의 그림자가 더
잘보이게. 지금은 포스터가 붙어있는 종이라는 느낌이 잘 안나"; a faint hairline shadow before), then
lighter and tighter, little gradient in it (the user's ask: "그림자 그라데이션을 줄여줘. 그리고
지금보다 덜 보이게"; for an hour wider, softer, darker): its edges a hair off the wall and its
corners a little more, so it throws a shadow down and left, a dark line where it meets the wall
and a narrow one under its lifted edge, a little deeper at the corners (CONTACT, LIFT, CORNER,
CURL, LIFT_OFF, LIFT_BLUR, AMBIENT); its top and right edges catch the light, its bottom and left a
hair darker, its upper right corner turned a little toward the light and its lower left away. Then the wall is graded as a good phone takes it today: crisp, its tones
as they are, a gentle curve, a little sharpened, a fine noise new each shot, each shot a hair
brighter or darker (the poster too, but not sharpened or noised but faintly).

    python3 tools/tile-stage/posters.py --bake DIR   # DIR: concrete_{diff,nor_gl,ao}_4k.jpg
                                                     # from polyhaven.com/a/concrete

Writes the tile's still (editorial-posters.jpg, 1440 x 2000, the loop's first frame) and its
loop (editorial-posters.mp4, 1440 x 2000, 3.6 s, 30 fps).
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
from PIL import Image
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
}

# Which poster is up when, in seconds of the loop: each in turn for 1.2 s (the pace the five had),
# the loop opening on Regine Schumann's; so the loop is 3.6 s
SCHEDULE = [(0, "regine"), (1.2, "jeoldo"), (2.4, "jerk-yellow")]
SEED = 11        # picks how each poster happens to lie
FPS, SECONDS = 30, 3.6

# The still's size, a tile's (the loop's too)
W, H = 1440, 2000
PW = round(W * 0.66)             # a poster's width; its height is A-size's, √2 of it
PH = round(PW * math.sqrt(2))
CY = round(H * 0.478)            # its middle's height

# The scan's 4k maps: 4000 mm over 4096 px; the cut (x, y, width), so a joint runs near the left
# (x 667 in the scan, at 8%) and its round tie hole (about x 1360, y 3240) shows under the poster
CUT = (552, 1548, 1434)
# Patches over what reads as odd on the wall (since 2026-11-29, the user's ask, with crops of the
# tie hole's round swirl under the poster, of a void by its left edge and of a cluster of big
# pores: "벽 위에 이런 큰 구멍들과 무늬들이 어색해. 줄여줘"), in the cut at W x H: (x, y, half
# width, half height, and how far right the surface that covers it is taken from, negative: left)
PATCHES = [(818, 1730, 175, 200, -380),         # the tie hole's swirl
           (231, 1515, 55, 62, 160)]            # the void by the poster's left edge
JOINTS = (116, 1278)                            # the form joints' x, kept as they are
# The light: the sky's (all over, cool) and the sun's (warm), and the sun's way, from the upper
# right and in front (OpenGL: x right, y up, z out of the wall)
SKY, SUN_RGB = np.array([0.71, 0.705, 0.7]), np.array([0.52, 0.505, 0.47])
SUN = np.array([0.42, 0.45, 0.79])
SUN = SUN / np.linalg.norm(SUN)
CONTACT, LIFT, CORNER = 0.36, 0.13, 0.12  # the paper's shadow: where it meets the wall, under its
CURL = 120                                 # lifted edge, more at its corners (in px, how far)
LIFT_OFF, LIFT_BLUR = (8, -6), 4           # how far down and left that one falls, how soft
AMBIENT = 0.03                             # the paper darkening the wall round it
LIT = 0.82       # the poster under that light: in the light, its own colors, a hair warm
SHIFT = 0.2      # the mullion's band moved right of the poster (its width grown from 47%)


def sun_mask():
    """Where the window's light falls (1) and where its mullion shades it (0): a band slanting a
    little to the right as it goes down, right of the poster, its edges wide and soft (the light
    soft, through a window, not the sun's); and the light fading off toward the lower right."""
    y, x = np.mgrid[0:H, 0:W].astype(np.float32)
    u, v = x / W, y / H
    mid = 0.75 + SHIFT + 0.16 * v                      # the band's middle, across
    half = 0.1 + 0.02 * v                              # its half width
    edge = 0.1 + 0.06 * v                              # its edges, soft, softer lower down
    t = np.clip((half - np.abs(u - mid)) / edge + 0.5, 0, 1)
    band = t * t * (3 - 2 * t)
    t = np.clip((u + 0.6 * v - 1.3) / 0.45, 0, 1)
    fade = 0.6 * t * t * (3 - 2 * t)
    return (1 - band) * (1 - fade)


def bake(src):
    """editorial-wall.jpg (W x H) from the Concrete scan's 4k maps in src (see the docstring)."""
    Image.MAX_IMAGE_PIXELS = None
    x0, y0, w = CUT
    h = round(w * H / W)

    def load(name):
        im = Image.open(os.path.join(src, f"concrete_{name}_4k.jpg")).convert("RGB")
        return np.asarray(im.crop((x0, y0, x0 + w, y0 + h)).resize((W, H), Image.LANCZOS),
                          np.float32) / 255
    albedo, nor, ao = load("diff"), load("nor_gl"), load("ao")[..., 0]
    maps = [albedo, nor, ao[..., None]]
    # the patches (PATCHES): each covered with the wall's own surface from beside it, in the tone
    # of the wall round it (only the finer texture taken from beside it)
    y, x = np.mgrid[0:H, 0:W].astype(np.float32)
    for px, py, rx, ry, dx in PATCHES:
        r = np.hypot((x - px) / rx, (y - py) / ry)
        patch = np.clip((1 - r) / 0.25, 0, 1)[..., None]
        round_it = (r > 1.1).astype(np.float32)[..., None]
        sigma = 0.6 * max(rx, ry)                       # reaching in to the patch's middle
        for m in maps:
            tone = (nd.gaussian_filter(m * round_it, (sigma, sigma, 0))
                    / (nd.gaussian_filter(round_it, (sigma, sigma, 0)) + 1e-6))
            src = np.roll(m, -dx, axis=1)
            detail = src - nd.gaussian_filter(src, (25, 25, 0))
            m[:] = m * (1 - patch) + (tone + detail) * patch
    # the big pores and voids, wider than a few pixels: filled from the concrete round them (most
    # of their depth), the fine ones left as they are
    # (a pore: a patch clearly darker than the wall round it, 30 px or more, not long like a joint)
    g = albedo.mean(axis=2)
    dark = nd.gaussian_filter(g, 12) - g > 0.07
    for jx in JOINTS:
        dark[:, max(jx - 30, 0):jx + 30] = False
    lab, count = nd.label(dark)
    area = nd.sum(dark, lab, range(1, count + 1))
    big = np.zeros(count + 1, bool)
    for i, (sl, a) in enumerate(zip(nd.find_objects(lab), area), 1):
        big[i] = a >= 30 and sl[0].stop - sl[0].start <= 80 and sl[1].stop - sl[1].start <= 80
    core = nd.binary_dilation(big[lab], iterations=3)
    sound = (~nd.binary_dilation(core, iterations=4)).astype(np.float32)[..., None]
    pit = (nd.gaussian_filter(core.astype(np.float32), 1.5) * 0.95)[..., None]
    for m in maps:
        # the tone round each, near and (for the big ones) further out, and the wall's grain
        # laid over it, from a little way off
        tone = []
        for sigma in (8, 24):
            den = nd.gaussian_filter(sound, (sigma, sigma, 0))
            tone.append((nd.gaussian_filter(m * sound, (sigma, sigma, 0)) / (den + 1e-6), den))
        near = np.clip(tone[0][1] / 0.3, 0, 1)
        fill = near * tone[0][0] + (1 - near) * tone[1][0]
        off = np.roll(m, (41, 67), axis=(0, 1))
        fill = fill + off - nd.gaussian_filter(off, (3, 3, 0))
        m[:] = m * (1 - pit) + fill * pit
    ao = np.clip(maps[2][..., 0], 0, 1)
    g = albedo.mean(axis=2, keepdims=True)
    low = nd.gaussian_filter(g, (60, 60, 0))
    g = low.mean() + (low - low.mean()) * 1.1 + (g - low)   # its stains and bands, as they are
    albedo = g + (albedo - albedo.mean(axis=2, keepdims=True)) * 0.15   # a warm gray
    albedo = albedo * np.array([1.025, 1.0, 0.95])
    albedo = albedo / albedo.mean() * 0.64
    n = nd.gaussian_filter(nor * 2 - 1, (1.2, 1.2, 0))   # its face smooth between the pits,
    n[..., :2] *= 0.7                                    # no grit catching the light
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    relief = np.clip((n * SUN).sum(axis=2), 0, None) / SUN[2]   # a flat face: 1
    occ = ao ** 0.9
    lightmap = (SKY * occ[..., None]
                + SUN_RGB * (sun_mask() * relief * occ)[..., None])
    wall = np.clip(albedo * lightmap, 0, 1)
    Image.fromarray((wall * 255 + 0.5).astype(np.uint8)).save(WALL, quality=90)
    print("wrote", WALL)


def wall_lit():
    """The wall, baked and lit (bake)."""
    return np.asarray(Image.open(WALL).convert("RGB"), np.float32) / 255


def falloff():
    """The phone's light falling off a little to the corners."""
    y, x = np.mgrid[0:H, 0:W].astype(np.float32)
    u, v = x / W - 0.5, y / H - 0.47
    return 1.01 - 0.12 * (u * u * 1.2 + v * v * 0.9)


def grade(img, shot):
    """The frame as one phone photo (img in 0..1, H x W x 3): as a good phone takes it today,
    crisp, its tones as they are, a little sharpened, a fine noise; `shot` seeds this shot's
    noise and exposure."""
    rng = np.random.default_rng(1000 + shot)
    img = np.clip(img * (1 + rng.uniform(-0.01, 0.01)), 0, 1)
    s = img * img * (3 - 2 * img)
    img = img + (s - img) * 0.08                                        # a phone's gentle curve
    img = 0.01 + 0.98 * img
    img = img + 0.2 * (img - nd.gaussian_filter(img, (1.5, 1.5, 0)))    # a phone's sharpening
    noise = rng.normal(0, 0.007, (H, W, 1)) + rng.normal(0, 0.0025, (H, W, 3))
    img = img + nd.gaussian_filter(noise, (0.4, 0.4, 0))
    return np.clip(img, 0, 1)


def crisp(img, shot):
    """The poster in the same shot: the same exposure, but sharp, its colors and blacks its own,
    only a faint noise."""
    rng = np.random.default_rng(1000 + shot)
    img = img * (1 + rng.uniform(-0.01, 0.01))           # the shot's exposure (as in grade)
    img = 0.01 + 0.98 * img
    rng = np.random.default_rng(2000 + shot)
    img = img + rng.normal(0, 0.005, (H, W, 1)) + rng.normal(0, 0.002, (H, W, 3))
    return np.clip(img, 0, 1)


def load_poster(name):
    src = Image.open(os.path.join(POSTER_DIR, POSTERS[name]))
    src.draft("RGB", (PW * 2, PH * 2))                  # decode a large JPEG at a fraction
    img = src.convert("RGB").resize((PW, PH), Image.LANCZOS)
    a = np.asarray(img, np.float32) / 255
    return a * 0.97 + 0.008                             # printed: its own colors, its whites the paper's


def lay(rng):
    """How a poster happens to lie: a little moved and turned, its paper a little uneven."""
    return dict(dx=rng.uniform(-8, 8), dy=rng.uniform(-8, 8), turn=rng.uniform(-0.45, 0.45),
                phase=rng.uniform(0, 2 * math.pi), wave=rng.uniform(0.008, 0.016))


def place(poster, h):
    """The poster on the wall: its colors before the light (RGB, W x H) and its coverage (alpha).
    Each wall pixel is mapped back onto the paper."""
    a = math.radians(h["turn"])
    c, s = math.cos(a), math.sin(a)
    ox, oy = W / 2 + h["dx"], CY + h["dy"]
    y, x = np.mgrid[0:H, 0:W].astype(np.float32)
    px = c * (x - ox) + s * (y - oy) + PW / 2
    py = -s * (x - ox) + c * (y - oy) + PH / 2
    alpha = np.clip(np.minimum.reduce([px + 0.5, PW - px + 0.5, py + 0.5, PH - py + 0.5]), 0, 1)
    rgb = np.stack([nd.map_coordinates(poster[..., k], [py, px], order=1, mode="nearest")
                    for k in range(3)], axis=-1)
    # its paper not quite flat: broad, faint waves; and its grain
    u, v = px / PW, py / PH
    shade = 1 + h["wave"] * (np.sin(2 * np.pi * 1.3 * u + h["phase"])
                             + 0.6 * np.sin(2 * np.pi * 0.9 * v + 2 * h["phase"]))
    rgb = rgb * shade[..., None]
    rgb += np.random.default_rng(int(h["phase"] * 1000)).normal(0, 0.003, (H, W))[..., None]
    return np.clip(rgb, 0, 1), alpha, px, py


def frame(wall, sun, poster, h, shot):
    """The wall with the poster on it, in the wall's light, graded as the shot'th photo."""
    rgb, alpha, px, py = place(poster, h)
    # paper on the wall, its edges a hair off it and its corners a little more (lifting where
    # the paste is thinnest): the light, from the upper right, throws its shadow down and left,
    # a dark line where it meets the wall and a soft one under the lifted edge, wider and deeper
    # at the corners; round it the paper darkens the wall a touch (it hides the sky)
    ex = np.minimum(np.abs(px), np.abs(PW - px))         # how far from its nearest side, across
    ey = np.minimum(np.abs(py), np.abs(PH - py))         # and down
    corner = np.exp(-(ex * ex + ey * ey) / (2 * CURL ** 2))
    contact = nd.gaussian_filter(nd.shift(alpha, (4, -3), order=1), 2.2)
    lift = nd.gaussian_filter(nd.shift(alpha, LIFT_OFF, order=1), LIFT_BLUR)
    shadow = CONTACT * contact + (LIFT + CORNER * corner) * lift
    wall = wall * (1 - (np.clip(shadow, 0, 0.8) * (1 - alpha))[..., None])
    wall = wall * (1 - AMBIENT * nd.gaussian_filter(alpha, 14))[..., None]
    # on the paper: its lit edges (top, right) catch the light, its corners turn a little toward
    # it (upper right) or away (lower left)
    rim = alpha * (1 - nd.shift(alpha, (1.5, -1.5), order=1, cval=0))
    dark = alpha * (1 - nd.shift(alpha, (-1.5, 1.5), order=1, cval=0))
    tilt = corner * (np.sign(px - PW / 2) + np.sign(PH / 2 - py)) / 2   # upper right 1, lower left -1
    rgb = rgb * (1 + 0.1 * rim - 0.08 * dark + 0.04 * tilt)[..., None]
    # the paper takes the wall's light: the sky's, and the sun's where it falls (flat: relief 1)
    lit = rgb * (SKY + SUN_RGB * sun[..., None]) * LIT
    fall = falloff()[..., None]
    # the wall graded as a phone's photo, soft and flat; the poster kept crisp, in its own colors
    img = (grade(wall * fall, shot) * (1 - alpha[..., None])
           + crisp(lit * fall, shot) * alpha[..., None])
    return Image.fromarray((np.clip(img, 0, 1) * 255 + 0.5).astype(np.uint8))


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
    wall, sun = wall_lit(), sun_mask()
    rng = random.Random(SEED)
    posters = {n: load_poster(n) for n in POSTERS}
    lays = {name: lay(rng) for _, name in SCHEDULE}      # how each poster lies
    cuts = [t for t, _ in SCHEDULE] + [SECONDS]
    work = tempfile.mkdtemp(prefix="tile-posters-")
    try:
        seq = os.path.join(work, "seq")
        os.makedirs(seq)
        n = 0
        for shot, ((a, name), b) in enumerate(zip(SCHEDULE, cuts[1:])):
            print(f"{a}-{b} s", flush=True)
            img = frame(wall, sun, posters[name], lays[name], shot)
            if shot == 0:
                img.save(base + ".jpg", quality=88)
            still = os.path.join(work, f"cut-{shot}.png")
            img.save(still)
            for _ in range(round(b * FPS) - round(a * FPS)):
                os.symlink(still, os.path.join(seq, f"{n:04d}.png"))
                n += 1
        assert n == round(FPS * SECONDS)
        subprocess.run([ff, "-loglevel", "error", "-y", "-framerate", str(FPS),
                        "-i", os.path.join(seq, "%04d.png"), "-c:v", "libx264", "-preset", "slow",
                        "-crf", "21", "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-an",
                        base + ".mp4"], check=True)
    finally:
        shutil.rmtree(work)
    print("wrote", base + ".jpg", base + ".mp4")


if __name__ == "__main__":
    main()
