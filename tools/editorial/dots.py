"""The Editorial page's "Museum of scale, in motion" loop (editorial-dots*), clean and sharp: the
white shapes with their blue dots, squeezing and stretching, from Archive 005's GIF, with the
light bleeding round them as before (archive-grade's motion.LOOK) but no grain, and drawn at
1440 x 2000 (1080 x 1500 before) with edges as crisp as the shapes are flat.

    python3 tools/editorial/dots.py            # the cell's loop and the whole loop, and stills
    python3 tools/editorial/dots.py --frame=N  # one frame of each, as PNGs in the scratch dir

Since 2026-12-14, the user's ask, with a screenshot of the cell: "그래인 효과 없애줘. 화질 좋게".
Until then the files were Archive 005's (motion.py, 2026-11-30 / 12-01): its grain baked into
every frame, the 848px GIF blown up 1.7 times with a blur to hide its stepped edges, at CRF 27.

How: the GIF (848 x 848, 16 frames, flat colors, each edge anti-aliased over a pixel) has no
larger original (~/Documents/Portfolio/Archive/New archive/Motion/005.gif is the same drawing,
860 x 852, with the logo card the site's copy cut off). Each frame is enlarged to twice the
size it's shown at (bicubic), then every edge is redrawn sharp: per channel, each pixel's value
taken between the darkest and lightest round it (a source pixel and a half each way) and pushed
toward the nearer of them, so an edge between two flat colors falls within about a pixel, a thin
outline keeps its own gray and width; then halved (2 x 2 mean), so the edges are anti-aliased at
the shown size. Then the frame is fitted and graded as motion.py did (motion.fit's carried edges,
grade.tone with LOOK) but with no grain, a lighter soften (the edges are no longer stepped) and
the fringe scaled with the frame, and the cell is cut out of the graded frame with the same box
as before (118, 194, 800, 1111 of the 1080 x 1500 frame), now at 1.8 times.

Banding: with no grain to hide it, grade.py's blurs, which round to 8 bits, drew the light
bleeding into the black in steps; here they are worked out in floats (fblur), and the frame is
dithered by a level each way (fixed, the same every frame, so it doesn't crawl) before it is
rounded, and encoded with -tune film at CRF 17 (checked with the darks raised 6 times: smooth,
where 8-bit blurs, half a level of dither and -tune animation showed steps). 1.8 MB for the
cell's loop (1.9 with the grain, at 1080 x 1500).

Needs numpy, scipy, Pillow and ffmpeg (imageio-ffmpeg), as motion.py.
"""
import os
import subprocess
import sys

import numpy as np
from PIL import Image
from scipy import ndimage

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, os.path.join(ROOT, "tools", "archive-grade"))
import grade  # noqa: E402
import motion  # noqa: E402

SRC = os.path.join(ROOT, "assets", "images", "archive", "005.gif")
OUT = os.path.join(ROOT, "assets", "images", "pieces")

W, H = 1440, 2000          # both files' size (the cell's and the whole loop's)
OLD = (1080, 1500)         # the frame the box was given in
BOX = (118, 194, 800, 1111)
FPS, CRF = 30, 17
SUPER = 2                  # drawn at twice the shown size, then halved
EVEN, REACH = 0.6, 2.0     # sharp()'s blur and the reach of its darkest / lightest, source px

# motion.LOOK, but no grain; soften 1.3 → 0.5 of the old frame's pixels (it hid the GIF's
# stepped edges, which are now smooth); soften and fringe are in pixels, so scaled with the frame.
LOOK = dict(motion.LOOK, grain=0.0)
SOFTEN = 0.5


def sharp(a, f):
    """An RGB float frame (0 to 1) enlarged f times with its edges redrawn sharp."""
    h, w, _ = a.shape
    nw, nh = round(w * f), round(h * f)
    up = np.stack([np.asarray(Image.fromarray(np.ascontiguousarray(a[..., k]))
                              .resize((nw, nh), Image.BICUBIC)) for k in range(3)], -1)
    # A light blur first (EVEN source px): a hairline the GIF drew now in one white pixel, now
    # split over two gray ones, comes out the same all round, not thick and thin by turns.
    up = ndimage.gaussian_filter(up, (EVEN * f, EVEN * f, 0))
    size = 2 * int(np.ceil(REACH * f)) + 1  # REACH source px each way
    out = np.empty_like(up)
    for k in range(3):
        c = up[..., k]
        lo = ndimage.minimum_filter(c, size=size)
        hi = ndimage.maximum_filter(c, size=size)
        span = hi - lo
        t = np.where(span > 1e-3, (c - lo) / np.maximum(span, 1e-3), 0.0)
        # the edge's ramp (about 1.5 source px after the blur) made about 2 px wide at this
        # size: 1 px when halved
        g = max(1.0, 0.75 * f)
        t = np.clip((t - 0.5) * g + 0.5, 0, 1)
        t = t * t * (3 - 2 * t)
        out[..., k] = np.where(span > 0.02, lo + t * span, c)
    return np.clip(out, 0, 1)


def half(a, n):
    """An n-times-larger float frame brought down by an n x n mean."""
    h, w, c = a.shape
    h, w = h // n * n, w // n * n
    return a[:h, :w].reshape(h // n, n, w // n, n, c).mean((1, 3))


def frames():
    return [(np.asarray(img).astype(np.float32) / 255, ms) for img, ms in motion.frames(SRC)]


def fitted(a, FW, FH):
    """The GIF frame (float) drawn sharp and fitted whole into FW x FH, its outer rows carried
    out (motion.fit, without its Lanczos)."""
    h, w, _ = a.shape
    s = min(FW / w, FH / h)
    big = half(sharp(a, s * SUPER), SUPER)
    nh, nw = min(big.shape[0], FH), min(big.shape[1], FW)
    big = big[:nh, :nw]
    top, left = (FH - nh) // 2, (FW - nw) // 2
    return np.pad(big, ((top, FH - nh - top), (left, FW - nw - left), (0, 0)), mode="edge")


def fblur(x, r):
    """grade.blur in floats: grade.py's rounds to 8 bits, which, with no grain over it, drew
    the light bleeding into the black in steps. Wide ones worked out on a smaller copy."""
    x = np.clip(x, 0, 1).astype(np.float32)
    d = max(1, int(r / 6))
    if d == 1:
        return ndimage.gaussian_filter(x, r, mode="nearest")
    h, w = x.shape
    sm = np.asarray(Image.fromarray(x).resize((max(1, w // d), max(1, h // d)), Image.BOX))
    sm = ndimage.gaussian_filter(sm, r / d, mode="nearest")
    return np.asarray(Image.fromarray(np.ascontiguousarray(sm)).resize((w, h), Image.BILINEAR))


def graded(a, FW, FH):
    """motion.py's grade at FW x FH (soften and fringe scaled from the old frame), no grain."""
    k = FW / OLD[0]
    P = dict(LOOK, soften=SOFTEN * k, fringe=LOOK["fringe"] * k)
    img = Image.fromarray(np.clip(a * 255 + 0.5, 0, 255).astype(np.uint8))
    blur, grade.blur = grade.blur, fblur
    try:
        return grade.tone(img, P)
    finally:
        grade.blur = blur


# A triangular dither of a level each way, fixed (the same every frame, so it doesn't crawl).
_r = np.random.default_rng(5)
DITHER = ((_r.uniform(-0.5, 0.5, (H, W, 1)) + _r.uniform(-0.5, 0.5, (H, W, 1)))
          .astype(np.float32) / 255)


def to8(a):
    return np.clip((a + DITHER) * 255 + 0.5, 0, 255).astype(np.uint8)


def whole(a):
    return to8(graded(fitted(a, W, H), W, H))


def cell(a):
    k = W / BOX[2]  # 1.8: the frame the box is cut from, so the box is W x H
    FW, FH = round(OLD[0] * k), round(OLD[1] * k)
    g = graded(fitted(a, FW, FH), FW, FH)
    x, y = round(BOX[0] * k), round(BOX[1] * k)
    return to8(g[y:y + H, x:x + W])


def encode(path, shots, plan):
    ff = subprocess.Popen(
        [motion.find_ffmpeg(), "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24",
         "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-an", "-c:v", "libx264",
         "-preset", "slow", "-tune", "film", "-crf", str(CRF), "-pix_fmt", "yuv420p",
         "-movflags", "+faststart", path], stdin=subprocess.PIPE)
    for i in plan:
        ff.stdin.write(shots[i].tobytes())
    ff.stdin.close()
    if ff.wait():
        sys.exit("ffmpeg failed.")


def still(a, path, small):
    img = Image.fromarray(a)
    img.save(path, quality=92, subsampling=0, optimize=True, progressive=True)
    s = img.resize((small, round(small * H / W)), Image.LANCZOS)
    s.save(path.replace(".jpg", "-small.jpg"), quality=85, optimize=True, progressive=True)


def main():
    src = frames()
    for arg in sys.argv[1:]:
        if arg.startswith("--frame="):
            n = int(arg.split("=")[1])
            d = os.environ.get("OUT_DIR", ".")
            Image.fromarray(cell(src[n][0])).save(os.path.join(d, f"dots-cell-{n:02d}.png"))
            Image.fromarray(whole(src[n][0])).save(os.path.join(d, f"dots-whole-{n:02d}.png"))
            return
    plan = []
    for i, (_, ms) in enumerate(src):
        plan += [i] * max(1, round(ms * FPS / 1000))
    for name, make, small in (("editorial-dots-cell", cell, 576), ("editorial-dots", whole, 576)):
        shots = [make(a) for a, _ in src]
        encode(os.path.join(OUT, name + ".mp4"), shots, plan)
        still(shots[0], os.path.join(OUT, name + ".jpg"), small)
        print(f"{name}.mp4: {len(plan)} frames, {len(plan) / FPS:.2f} s")


if __name__ == "__main__":
    main()
