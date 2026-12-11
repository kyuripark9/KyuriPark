"""The Regine Schumann poster (the Editorial page's editorial-2) with its lights switched on:
an MP4 loop in which the poster's neon tubes, sunbursts and rings dim out, come back on, their
glow flaring out and settling, and later flicker twice, the glow swelling brighter and wider each
time (since 2026-12-10, the user's asks, with a screenshot of the poster: "불빛이 나오는 부분이
켜지고, 살짝 깜빡이는 듯한 연출을 Gif 느낌으로 추가해줘"; then, of a first version where every
light started up on its own, blinking at its own times, "지금은 너무 조잡해. 더 깔끔한 연출로.
그리고 불빛이 약간 깜빡일때 불빛이 더 환하게 퍼지게"; then, of a second where all of them cut
out and back on together, a level a frame at 12 fps, "꺼졌다 켜지는게 너무 급작스러워.
점진적으로, 어느정도 각 불빛이 조금씩 다르게 작동해도 돼").

    python3 tools/editorial/flicker.py assets/images/pieces/editorial-2.webp \\
        assets/images/pieces/editorial-2.mp4 [--preview=DIR]

The poster is one flat image (no layers), so its lights are taken out of it:
  - the background without them (BACK): each channel with its dark strokes closed over (the
    letters, the frame), then opened at BACK px, which takes away every bright thing narrower
    than that, the lights and their glow, and blurred smooth;
  - the light: the poster less that background, where it is brighter. In a light's core
    (picked where the poster is much brighter and whiter than just round it, inside the box or
    ring TUBES, SUNS and RINGS give each light) it is taken as it is; round it only its smooth
    part, so the poster's own grain stays when a light is out;
  - each light's share of it: falling off with the distance from its core (REACH by kind), the
    shares never adding to more than the whole where two lights' glows meet.
A frame at a level under 1 is the poster less the light times how far it is out: out (0) leaves
the glass of a tube at GLASS of its light, as an unlit tube, and none of its glow. Lit (1) is the
poster itself, unchanged, so the loop's lit frames are the still. Over 1 a light flares: its
core brightens, by a part of its own light, and a bloom of its own colors, blurred at FLARE's
three widths, is screened over the poster, so the glow is brighter and reaches further the higher the level.
The thin black lines, the arc and the long vertical hairline are drawn lines, not lights, and
stay as they are.

Timing (curve, plan): each light's level eased from one key to the next, 24 frames a second.
Between a version where every light dimmed out together and came back (too sudden, a moment
all dark) and one where each went on its own, one after another, all through the loop (the
user, 2026-12-11: "지금은 또 너무 제각각 비슷한 느낌으로 쭉 유지되는 느낌이다. 지금과 이전의
중간 정도로 다시 조정해줘"): one WAVE, then its stragglers, then a calm.
  - the wave: two of every three lights, down the poster from its top (FALL, and a little
    chance, JITTER), dim out, a moment dark, and come back as a fluorescent tube starts,
    slowed (a tube up halfway, a sag, up into a flare that settles; a sunburst or the rings
    rise straight into it); about a third of them breathe once more, later;
  - the rest (every third light down the poster) stay lit through it and swell as it passes
    them, then go on their own, in turn: a restart or two soft dips;
  - the last of them settling as the next wave starts: no calm, all lit, between (the user,
    of a version with about 0.7 s of it at the end: "맨 마지막 다 같이 켜져있는 부분이 너무
    오래 유지됨"). Each light's keys run on past SECONDS; what runs on is laid over the
    start of the loop, so the loop has no seam.
Each light's pace and brightness are a little its own. Never all out at once: at most about
half the lights are dark at the wave's deepest. (Before: the user's "다꺼지는 순간이 없게
해줘. 좀더 개별이 다채롭게 작동되게"; "꺼진 부분과, 마지막 모두 켜진 부분이 너무 오래
유지돼".)

Encoded as H.264, crf CRF, -tune grain (the poster's grain), moov first, silent; the size of
the poster, so the lightbox shows the same image moving.
Needs numpy, scipy, Pillow and ffmpeg with libx264 (FFMPEG, imageio-ffmpeg, or one on the PATH).
"""
import os
import shutil
import subprocess
import sys

import numpy as np
from PIL import Image
from scipy import ndimage as ndi

FPS = 24
SECONDS = 4.125       # 99 frames; the last lights' glow still settles past it, into the next wave
WAVE = 0.0            # s: when the wave starts, at the poster's top
FALL = 0.9            # s: how much later it reaches the foot
JITTER = 0.3          # s: and a little more or less, by chance, for each light
SEED = 3
# each light's event, keys (s, level) from its start; by kind where kinds differ
EVENTS = {
    "restart": {
        "tube": [(0, 1), (0.45, 0), (0.7, 0), (0.95, 0.55), (1.1, 0.3), (1.5, 1.45), (2.2, 1)],
        "sun": [(0, 1), (0.5, 0), (0.75, 0), (1.45, 1.35), (2.15, 1)],
        "ring": [(0, 1), (0.6, 0.1), (0.8, 0.1), (1.6, 1.3), (2.3, 1)],
    },
    "flicker": [(0, 1), (0.25, 0.4), (0.45, 0.85), (0.6, 0.45), (0.95, 1.3), (1.5, 1)],
    "swell": [(0, 1), (0.3, 1.4), (0.6, 1.05), (0.85, 1.28), (1.3, 1)],
}
BREATH = [(0, 1), (0.7, 1.3), (1.4, 1)]   # a smaller one, later
GLASS = 0.15          # what is left of a tube's core when it is out
BACK = 241            # px: opened away, the lights and their glow (at 121 the glow
                      # round the N, the bars and LIGHT stayed as soft blocks, lights out)
CORE = {"tube": 0.06, "sun": 0.04, "ring": 0.05}   # how much brighter than round it a core is
REACH = {"tube": 100, "sun": 45, "ring": 110}        # px: a light's glow, where it falls to 1/e
# the flare: a bloom of the cores' own colors at three widths (px, gain), by kind (a sunburst's
# rays and the rings' long lines have more core to bloom than a tube), and how much a core
# brightens at a level of 2, as a part of its own light
FLARE = ((10, 1.4), (34, 2.4), (90, 2.6))
FLARE_KIND = {"tube": 1.0, "sun": 0.55, "ring": 0.6}
WHITEN = {"tube": 0.7, "sun": 0.8, "ring": 0.6}
CRF = 20

# The poster's lights, in its pixels (1448 x 2048): tubes and the rings in boxes, sunbursts as
# rings (center x, y, inner and outer radius).
TUBES = [
    ("top1", 122, 50, 142, 285), ("top2", 491, 50, 511, 285), ("top3", 873, 50, 893, 285),
    ("tr1", 1178, 44, 1408, 64), ("tr2", 1178, 246, 1408, 268),
    ("T", 122, 955, 142, 1190), ("R", 491, 955, 511, 1190), ("N", 712, 952, 898, 1192),
    *((f"bar{k}", 1178, y - 12, 1418, y + 14)
      for k, y in enumerate((965, 1161, 1368, 1573, 1777, 1998))),
    *((n, x - 11, 1772, x + 11, 2012)
      for n, x in (("L", 50), ("I", 225), ("H1", 537), ("H2", 701), ("T2", 821))),
]
SUNS = [("sun1", 260, 240, 60, 165), ("sun2", 260, 440, 60, 165),
        ("sun3", 486, 1484, 85, 200), ("sun4", 1061, 1307, 60, 152)]
RINGS = ("rings", 600, 25, 1448, 830)
# columns a sunburst's ring leaves to what crosses it: the vertical hairline (sun4), tube top1
NOT_SUN = {"sun4": (1052, 1070), "sun1": (120, 145), "sun2": (120, 145)}
# and sun4's ring stops short of the bars' words (COLOR, LIGHT SPACE) at its right
SUN_RIGHT = {"sun4": 1172}


def find_ffmpeg():
    if os.environ.get("FFMPEG"):
        return os.environ["FFMPEG"]
    try:
        import imageio_ffmpeg
        return imageio_ffmpeg.get_ffmpeg_exe()
    except ImportError:
        pass
    if shutil.which("ffmpeg"):
        return shutil.which("ffmpeg")
    sys.exit("Needs ffmpeg with libx264: python3 -m pip install --user imageio-ffmpeg, "
             "or set FFMPEG to one.")


def tophat(x, close=15, wide=25):
    """How much brighter than round it each pixel is, dark strokes closed over first."""
    x = ndi.grey_closing(ndi.median_filter(x, 3), size=(close, close))
    return x - ndi.grey_opening(x, size=(wide, wide))


def lights(a):
    """Each light: its kind, the box it works in, its share of the light there and its soft
    core; and the light layer."""
    H, W, _ = a.shape
    back = np.empty_like(a)
    for c in range(3):
        ch = ndi.grey_closing(ndi.median_filter(a[..., c], 3), size=(15, 15))
        back[..., c] = ndi.gaussian_filter(ndi.grey_opening(ch, size=(BACK, BACK)), BACK / 8)
    light = np.clip(a - back, 0, None)
    bright = np.maximum(tophat(a.mean(2)), tophat(a.min(2)))
    # a sunburst's rays, a few px wide and close together near its middle, where the 25 px
    # opening keeps them (the rays came out broken, and flared in dashes): a finer one
    fine = np.maximum(tophat(a.mean(2), 5, 9), tophat(a.min(2), 5, 9))

    yy, xx = np.mgrid[0:H, 0:W]
    taken = np.zeros((H, W), bool)
    cores = []
    regions = ([(n, "tube", ("box", *b)) for n, *b in TUBES]
               + [(n, "sun", ("sun", *s)) for n, *s in SUNS]
               + [(RINGS[0], "ring", ("box", *RINGS[1:]))])
    for name, kind, reg in regions:
        r = np.zeros((H, W), bool)
        if reg[0] == "box":
            x0, y0, x1, y1 = reg[1:]
            r[y0:y1, x0:x1] = True
        else:
            cx, cy, r0, r1 = reg[1:]
            d = np.hypot(xx - cx, yy - cy)
            r = (d > r0) & (d < r1)
            if name in NOT_SUN:
                lo, hi = NOT_SUN[name]
                r &= ~((xx > lo) & (xx < hi))
            if name in SUN_RIGHT:
                r &= xx < SUN_RIGHT[name]
        c = ((fine if kind == "sun" else bright) > CORE[kind]) & r & ~taken
        if kind == "ring":
            c &= ~ndi.binary_dilation(taken, iterations=6)
        c = ndi.binary_opening(c, np.ones((2, 2)))
        taken |= c
        cores.append((name, kind, c))

    # the smooth part of the light round the cores, from outside them only, so a bright line's
    # own blur isn't taken off its sides (that left a dark groove beside the rings' lines)
    wide = ndi.binary_dilation(taken, iterations=2)
    keep = (~wide).astype(np.float32)
    smooth = (ndi.gaussian_filter(light * keep[..., None], (3, 3, 0))
              / np.maximum(ndi.gaussian_filter(keep, 3), 1e-3)[..., None])
    soft_all = np.zeros((H, W), np.float32)
    falls, softs = [], []
    for name, kind, c in cores:
        d = ndi.distance_transform_edt(~c)
        falls.append(np.exp(-(d / REACH[kind]) ** 2).astype(np.float32))
        s = ndi.gaussian_filter(ndi.binary_dilation(c, iterations=1).astype(np.float32), 1.0)
        softs.append(s)
        soft_all += s
    soft_all = np.clip(soft_all, 0, 1)
    layer = soft_all[..., None] * light + (1 - soft_all[..., None]) * smooth
    total = np.maximum(1, sum(falls))
    out = []
    for (name, kind, c), f, s in zip(cores, falls, softs):
        share = f / total
        ys, xs = np.nonzero(share > 0.003)
        box = (slice(ys.min(), ys.max() + 1), slice(xs.min(), xs.max() + 1))
        out.append(dict(name=name, kind=kind, box=box, share=share[box], soft=s[box],
                        y=float(np.nonzero(c)[0].mean()) / H))
    return out, layer


def flare_fields(a, parts, layer):
    """Each light's flare at a level of 2, in a box round it: how much its core brightens and
    the bloom it gives. The brightening follows the core's own light, as it is (smooth along a
    thin ray's edge); a mask of the cores, thresholded, beaded the sunbursts' rays."""
    H, W, _ = a.shape
    pad = int(3 * FLARE[-1][0])
    for p in parts:
        own = (p["share"] > 0.5).astype(np.float32)
        near = ndi.gaussian_filter(ndi.binary_dilation(p["soft"] * own > 0.05, iterations=3)
                                   .astype(np.float32), 1.5)
        p["lift"] = (WHITEN[p["kind"]] * near)[..., None] * layer[p["box"]]
        ys, xs = np.nonzero(p["soft"] * own > 0.05)
        y0, x0 = p["box"][0].start, p["box"][1].start
        bb = (slice(max(0, y0 + ys.min() - pad), min(H, y0 + ys.max() + 1 + pad)),
              slice(max(0, x0 + xs.min() - pad), min(W, x0 + xs.max() + 1 + pad)))
        src = np.zeros((bb[0].stop - bb[0].start, bb[1].stop - bb[1].start, 3), np.float32)
        oy, ox = y0 - bb[0].start, x0 - bb[1].start
        h, w = p["soft"].shape
        src[oy:oy + h, ox:ox + w] = (FLARE_KIND[p["kind"]] * p["soft"] * own)[..., None] \
            * a[p["box"]]
        p["bloom_box"] = bb
        p["bloom"] = sum(g * ndi.gaussian_filter(src, (r, r, 0)) for r, g in FLARE)


def ease(u):
    return u * u * (3 - 2 * u)


def curve(keys, t):
    """The level at time t, eased between keys (time, level)."""
    if t <= keys[0][0]:
        return keys[0][1]
    for (t0, v0), (t1, v1) in zip(keys, keys[1:]):
        if t <= t1:
            return v0 + (v1 - v0) * ease((t - t0) / (t1 - t0)) if t1 > t0 else v1
    return keys[-1][1]


def plan(parts):
    """Each light's keys over one loop."""
    rng = np.random.default_rng(SEED)

    def place(start, shape, kind, pace, lift):
        shape = shape[kind] if isinstance(shape, dict) else shape
        return [(start + t * pace, 1 + (v - 1) * lift if v > 1 else v) for t, v in shape]

    down = sorted(range(len(parts)), key=lambda k: parts[k]["y"])
    rest = [k for n, k in enumerate(down) if n % 3 == 1]
    later = []
    for n, k in enumerate(down):
        p = parts[k]
        pace = 0.85 + 0.3 * rng.random()
        lift = 0.85 + 0.3 * rng.random()
        passes = WAVE + FALL * p["y"] + JITTER * rng.random()   # when the wave is here
        if k in rest:
            keys = [(0, 1)] + place(passes + 0.45, EVENTS["swell"], p["kind"], pace, lift)
            later.append((k, keys, pace, lift))
        else:
            keys = [(0, 1)] + place(passes, EVENTS["restart"], p["kind"], pace, lift)
            breath = place(keys[-1][0] + 0.2 + 0.3 * rng.random(), BREATH, p["kind"], pace,
                           lift)
            if rng.random() < 0.35 and breath[-1][0] < SECONDS + passes - 0.1:
                keys += breath
            p["keys"] = keys
            p["event"] = "wave"
    # the rest, in turn after the wave, shuffled: the restarts first (they take longer), then
    # the dips; the last settling into the next wave
    rng.shuffle(later)
    for n, (k, keys, pace, lift) in enumerate(later):
        start = 2.4 + n * (0.9 / max(1, len(later) - 1)) + 0.1 * rng.random()
        kind = "restart" if n < len(later) // 2 else "flicker"
        keys += place(max(start, keys[-1][0] + 0.2), EVENTS[kind], parts[k]["kind"],
                      pace, lift)
        parts[k]["keys"] = keys
        parts[k]["event"] = "after: " + kind


def frame_at(a, parts, layer, t):
    sub = np.zeros_like(a)
    add = np.zeros_like(a)
    bloom = np.zeros_like(a)
    for p in parts:
        # this loop's keys, and the last loop's still running on into this one
        i = max(0.0, curve(p["keys"], t) + curve(p["keys"], t + SECONDS) - 1)
        if i < 1:
            glass = GLASS if p["kind"] == "tube" else GLASS * 0.6
            core = glass + (1 - glass) * i
            w = p["share"] * ((1 - i) * (1 - p["soft"]) + (1 - core) * p["soft"])
            sub[p["box"]] += w[..., None] * layer[p["box"]]
        elif i > 1:
            add[p["box"]] += (i - 1) * p["lift"]
            bloom[p["bloom_box"]] += (i - 1) * p["bloom"]
    lit = a - sub + add
    return 1 - (1 - lit) * (1 - np.clip(bloom, 0, 1))


def main(src, out, preview=None):
    a = np.asarray(Image.open(src).convert("RGB")).astype(np.float32) / 255
    H, W, _ = a.shape
    parts, layer = lights(a)
    flare_fields(a, parts, layer)
    plan(parts)
    frames = round(FPS * SECONDS)
    print(f"{len(parts)} lights; {frames} frames at {FPS} fps")
    ff = subprocess.Popen(
        [find_ffmpeg(), "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24",
         "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-an", "-c:v", "libx264",
         "-preset", "slow", "-tune", "grain", "-crf", str(CRF), "-pix_fmt", "yuv420p",
         "-vf", "scale=out_color_matrix=bt709:out_range=tv",
         "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
         "-color_range", "tv", "-movflags", "+faststart", out], stdin=subprocess.PIPE)
    if preview:
        os.makedirs(preview, exist_ok=True)
    for f in range(frames):
        frame = (np.clip(frame_at(a, parts, layer, f / FPS), 0, 1) * 255).round().astype(np.uint8)
        ff.stdin.write(frame.tobytes())
        if preview:
            Image.fromarray(frame).save(os.path.join(preview, f"{f:03d}.png"))
    ff.stdin.close()
    if ff.wait():
        sys.exit("ffmpeg failed.")
    print(out)


if __name__ == "__main__":
    args = [x for x in sys.argv[1:] if not x.startswith("--")]
    opts = dict(x[2:].split("=", 1) for x in sys.argv[1:] if x.startswith("--"))
    if len(args) != 2:
        sys.exit("usage: flicker.py POSTER OUT.mp4 [--preview=DIR]")
    main(*args, preview=opts.get("preview"))
