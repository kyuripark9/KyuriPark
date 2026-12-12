"""A photo printed on tracing paper (vellum), the same print several times, the sheets stacked in a
tidy pile on a lightbox, the light coming up through them, as an Archive cell (18:25, 1800 x 2500).
002's vellum.py turned over: there the sheets lie on black under a light from above and each one
adds light; here the light is under them and each one takes some away.

How the light is worked out, in linear light: the lightbox gives L (brightest a little above the
middle, falling off toward the frame's edges). Each sheet lets T of the light through its paper and
its print's ink lets through what the print is (its white bare paper, its blacks almost nothing);
the paper scatters, so what arrives at a sheet from the sheets under it is softened before that
sheet's own print is laid over it. So the top sheet's print is sharp and the prints under it come
through as soft, darker echoes, and the more sheets, the grayer: their edges show round the top one
as strips, one gray darker than the next, each sheet's cut edge a faint line. A little of the
room's light comes back off the paper (front), so the blacks are not quite black. Then the lightbox's
glare spilling over the edges of the pile (glow), a highlight shoulder, a faint tooth, a fine grain.

    python3 tools/archive-grade/lightbox.py SRC OUT [--name=value ...] [--seed=N]

Archive 018 (Light and shade, the field and the white truck seen from under the trees), 2026-12-11,
the user's ask ("Archive 에 이 이미지를 [002] 이미지처럼 조명이 나오는 흰 배경 위에 올려둔 반투명한
포스터로 수정해줘"). Made from the full-size original (4032 x 3024, Archive/New archive/Photograph/
Photography.png), at first cut upright to a letter sheet round the truck (--whole=0). Then
("너무 사진이 침침하고 뿌예보여") the photo clear again: printed at its own density (ink 0.72
had lifted its blacks), the room's light off the paper a quarter as much (0.055 to 0.015), the prints
under it fainter (0.25 to 0.18), the lightbox brighter (2.0 to 2.5) so the top sheet is near white;
the sheets' cut edges stronger (0.22 to 0.4), so the pile still shows round it. Then ("원본 사진은
가로버전이니 가로버전으로") the whole photo, lying, on a sheet of its own shape, wider (90% of the
frame), the lightbox above and below it:

    python3 tools/archive-grade/lightbox.py ".../Photograph/Photography.png" assets/images/archive/018-print.jpg --size=0.9
    sips -Z 800 assets/images/archive/018-print.jpg --out assets/images/archive/018-print-small.jpg

Archive 001 (Where water falls, the waterfall under the stone footbridge), the same day, the user's
ask ("이 사진에도 적용해줘. 이 사진은 세로 사진이니 세로 버전으로"): its grade (shade.py) without
its grain, as this adds its own, then the whole photo, upright, with the defaults:

    python3 tools/archive-grade/shade.py ".../Photograph/001.webp" /tmp/001-graded.png --grain=0
    python3 tools/archive-grade/lightbox.py /tmp/001-graded.png assets/images/archive/001-print.jpg
    sips -Z 800 assets/images/archive/001-print.jpg --out assets/images/archive/001-print-small.jpg

The sheets lie as 002's do (vellum.SHEETS: one upside down, two face down, the top one the right
way). Needs numpy, scipy and Pillow, and grade.py and vellum.py next to it.
"""
import os
import sys
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, binary_erosion

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import grade  # noqa: E402  (grain, lum, parse)
import vellum  # noqa: E402  (place, to_lin, to_srgb, SHEETS)

DEFAULTS = dict(
    W=1800, H=2500,      # the file, 18:25
    size=0.78,           # a sheet's width, of the frame's
    whole=1.0,           # 1: the whole photo, in its own shape (upright or lying); 0: cut to aspect
    aspect=0.773,        # with whole=0, a sheet's width over its height (letter, as 002's poster)
    margin=0.06,         # bare paper round the photo, of the sheet's shorter side
    focus=0.5,           # with whole=0, where across the photo the cut is centered (0-1)
    rise=0.0,            # the pile's middle above the frame's, of the height
    T=0.70,              # what one sheet's paper lets through (linear); the rest it sends back
    ink=1.0,             # the print's density: >1 darker, <1 lighter, as printed for a lightbox
    echo=0.18,           # how much of the prints under the top sheet comes through (0: blank sheets)
    diffuse=5.0,         # px: how soft what's under a sheet comes up through it (each sheet adds)
    back=0.55,           # a face-down sheet's print, seen through its own paper: this much of its ink
    back_blur=2.0,       # px: and this soft
    cut=0.4,             # each sheet's cut edge, a faint darker line
    front=0.015,         # the room's light coming back off the paper (linear)
    box=2.5,             # the lightbox's strength (over 1: its bare glass blown white)
    pool=0.22,           # how much it falls off toward the frame's edges
    pool_r=0.62,         # its reach, of the frame's diagonal
    glow=0.22,           # the lightbox's glare spilling over the pile's edges
    glow_r=26.0,         # px: how far
    shoulder=0.7,        # where the highlights start to roll off to white (linear, as shown)
    tooth=0.012,         # the paper's fibres, seen against the light
    grain=0.03, grain_ends=0.8, grain_lights=0.25,
)


def upright(src, w, h, focus):
    """The photo cut to w:h round focus (across), at w x h: float RGB, 0-1."""
    im = Image.open(src).convert("RGB")
    cw = min(im.width, round(im.height * w / h))
    ch = round(cw * h / w)
    x0 = round(np.clip(focus * im.width - cw / 2, 0, im.width - cw))
    y0 = (im.height - ch) // 2
    im = im.crop((x0, y0, x0 + cw, y0 + ch)).resize((w, h), Image.LANCZOS)
    return np.asarray(im, np.float32) / 255


def shoulder(x, k):
    """Linear light to 0-1: straight up to k, then rolling off to white (no hard clip)."""
    over = np.maximum(x - k, 0)
    return np.where(x <= k, x, k + (1 - k) * (1 - np.exp(-over / (1 - k))))


def make(src, P, seed=7):
    W, H = int(P["W"]), int(P["H"])
    sw = round(W * P["size"])
    if P["whole"]:   # the sheet the photo's own shape, the margin round it
        with Image.open(src) as im:
            pa = im.width / im.height
        m = round(P["margin"] * min(sw, sw / pa))
        pw = sw - 2 * m; ph = round(pw / pa); sh = ph + 2 * m
    else:
        sh = round(sw / P["aspect"]); m = round(sw * P["margin"])
        pw, ph = sw - 2 * m, sh - 2 * m
    photo = upright(src, pw, ph, P["focus"])
    # the print as what its ink lets through: the photo's lightest is bare paper
    lin = vellum.to_lin(photo)
    t = np.clip(lin / np.percentile(lin, 99.5, axis=(0, 1)), 0, 1) ** P["ink"]
    sheet = np.ones((sh, sw, 3), np.float32)
    sheet[m:sh - m, m:sw - m] = t
    rng = np.random.default_rng(seed + 1)
    tooth = gaussian_filter(rng.standard_normal((sh, sw)).astype(np.float32), 1.0)
    tooth = Image.fromarray(np.clip(128 + 30 * tooth / max(float(tooth.std()), 1e-6), 0, 255)
                            .astype(np.uint8)).convert("RGBA")   # the fibres, as an image to lay down

    def paper(x):
        a = np.concatenate([np.clip(x, 0, 1), np.ones((sh, sw, 1), np.float32)], -1)
        return Image.fromarray((a * 255 + 0.5).astype(np.uint8))
    under = 1 - P["echo"] * (1 - sheet)          # a sheet under the top one: its print fainter
    back = 1 - P["back"] * (1 - np.stack([gaussian_filter(under[..., c], P["back_blur"])
                                          for c in range(3)], -1))
    top, low = paper(sheet), paper(under)
    lies = {"up": low,
            "turned": low.transpose(Image.Transpose.ROTATE_180),
            "down": paper(back).transpose(Image.Transpose.FLIP_LEFT_RIGHT),
            "down-turned": paper(back).transpose(Image.Transpose.FLIP_TOP_BOTTOM)}

    # the lightbox: brightest a little above the middle
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    d = np.hypot(xx - W / 2, yy - H * 0.46) / np.hypot(W, H)
    L = P["box"] * (1 - P["pool"] * np.clip(d / P["pool_r"], 0, 1) ** 2)
    ink = np.ones((H, W, 3), np.float32)        # what the prints let through, from the bottom up
    count = np.zeros((H, W), np.float32)        # how many sheets over each point
    cuts = np.ones((H, W), np.float32)
    cx0, cy0 = W / 2, H / 2 - P["rise"] * H
    n = len(vellum.SHEETS)
    for i, (dx, dy, turn, lie) in enumerate(vellum.SHEETS):
        img = top if i == n - 1 else lies[lie]
        s = vellum.place(img, W, H, cx0 + dx * W, cy0 + dy * H, turn)
        f, a = s[..., :3], s[..., 3]
        # the paper's fibres and its cut edge, both seen against the light
        tt = vellum.place(tooth, W, H, cx0 + dx * W, cy0 + dy * H, turn)
        fib = 1 + (tt[..., 0] * 255 - 128) / 30 * P["tooth"] * (tt[..., 3] > 0)
        inside = binary_erosion(a > 0.5, iterations=2)
        edge = gaussian_filter(((a > 0.5) & ~inside).astype(np.float32), 0.8)
        # what comes up from the sheets under this one, softened by its paper, then its own print
        came = np.stack([gaussian_filter(ink[..., c], P["diffuse"]) for c in range(3)], -1)
        ink = ink * (1 - a[..., None]) + came * f * fib[..., None] * a[..., None]
        cuts *= 1 - P["cut"] * edge
        count += a
    # the paper alone: n sheets that scatter, not absorb, let through 1 / (1 + n R/T) (the light
    # going back and forth between them), so a pile of tracing paper grays, not blackens
    r = (1 - P["T"]) / P["T"]
    out = (L / (1 + count * r))[..., None] * ink * cuts[..., None]
    out = out + P["front"] * np.clip(count, 0, 1)[..., None]

    # the glare spilling over the pile's edges: the brightest parts, spread
    hot = np.clip(out - 0.95, 0, None)
    out = out + P["glow"] * np.stack([gaussian_filter(hot[..., c], P["glow_r"]) for c in range(3)], -1)
    a = vellum.to_srgb(shoulder(out, P["shoulder"])).astype(np.float32)
    a = grade.grain(a, P, seed)
    return Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8))


if __name__ == "__main__":
    src, out = sys.argv[1], sys.argv[2]
    P, seed = grade.parse(sys.argv[3:], DEFAULTS)
    img = make(src, P, seed)
    if out.lower().endswith((".jpg", ".jpeg")):
        img.save(out, quality=90, subsampling=0, optimize=True, progressive=True)
    else:
        img.save(out)
