"""Character drawings made into die-cut stickers printed on tracing paper (vellum), laid out together
on black, a little overlapping, so each shows what lies under it through it, as an Archive cell
(18:25, 1800 x 2500). The paper, its light and the black under it are vellum.py's (Archive 002's
sheets), so the two read as one.

Each drawing (a character on white) is cut out along its outline: the dark outline, closed and
filled, makes the silhouette; what lies outside it (the white, a cloud, a pencil off to one side) is
left out. The sticker is cut a border's width round the silhouette, its narrow gaps closed and its
corners rounded, as a die-cut sticker is. The drawing is printed on the sticker as it is; the border
round it is bare paper. Then, as in vellum.py, in linear light: a sticker gives back R of the light
and lets T through each way, so where it lies on black it is a gray, and where it lies on another
sticker it shows that one's drawing come up through it, softened and fainter. The ink darkens what
its sticker gives back. One light from above, a faint tooth, a fine grain.

    python3 tools/archive-grade/stickers.py OUT SRC1 SRC2 SRC3 SRC4 [--name=value ...] [--seed=N]

Archive 034 (the character 용천이, four drawings of it), 2026-12-04, the user's ask ("이 네 개의
캐릭터 이미지를 스티커로 바꿔서, 하나의 이미지에 배치해주고, [Archive 002] 이렇게 트레이싱지
느낌이 나는 스티커 네개가 있는 걸로"):

    B=~/Documents/Portfolio/Sejong/branding
    python3 tools/archive-grade/stickers.py assets/images/archive/034.jpg \\
        $B/용천이1.jpg $B/용천이2.jpg $B/용천이3.jpg $B/용천이4.jpg
    sips -Z 800 assets/images/archive/034.jpg --out assets/images/archive/034-small.jpg

Laid out in a loose zigzag, each sticker over the edge of the one before it, every face clear (a
tight pile hid faces; a 2 x 2 apart had no overlaps, so nothing showed through). Vellum.py's paper
and light made one sticker on black a dull gray (a stack is what makes 002's top sheet white), so
the light is stronger and the paper a touch thinner.

Needs numpy, scipy and Pillow, and grade.py and vellum.py next to it.
"""
import os
import sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import grade  # noqa: E402  (grain, parse)
from vellum import to_lin, to_srgb, place  # noqa: E402

DEFAULTS = dict(
    W=1800, H=2500,      # the file, 18:25
    scale=0.5,           # the drawings' size on the stickers, of the source files' (all alike)
    outline=0.6,         # what counts as the drawing's outline: darker than this (0-1)
    border=34.0,         # px (in the file): the bare paper round the drawing
    round=40.0,          # px: gaps and hollows in the cut narrower than about this are closed
    R=0.28,              # what a sticker gives back of the light (linear; vellum.py's 0.30)
    T=0.68,              # what it lets through, each way
    diffuse=6.0,         # px: how soft what's under a sticker comes up through it
    ground=0.012,        # the black under the stickers (0-1, as shown)
    light=2.1,           # the light's strength (one sticker on black is no stack: more light)
    pool=0.30,           # how much it falls off toward the frame's edges
    pool_r=0.55,         # its reach, of the frame's diagonal
    shade=0.05,          # each sticker a touch lighter or darker than the next
    tooth=0.010,         # the paper's surface
    grain=0.035, grain_ends=0.85, grain_lights=0.3,
)

# the stickers, bottom to top: which source (0-3), its middle (x, y) of the frame's width and
# height, its turn in degrees
LAYOUT = [
    (1, 0.68, 0.35, 4.0),    # reading, under the waving one's right foot
    (0, 0.30, 0.24, -5.0),   # waving
    (2, 0.33, 0.62, 4.0),    # flying, its head over the waving one's feet
    (3, 0.66, 0.76, -3.0),   # with the lamp, the lamp over the flying one's tail
]


def sticker(src, P):
    """A source drawing as a sticker: an RGBA image, its color the print (white = bare paper), its
    alpha the cut."""
    img = Image.open(src).convert("RGB")
    s = P["scale"]
    img = img.resize((round(img.width * s), round(img.height * s)), Image.LANCZOS)
    a = np.asarray(img, np.float32) / 255
    L = a[..., 0] * 0.2126 + a[..., 1] * 0.7152 + a[..., 2] * 0.0722
    # the silhouette: the outline, closed and filled; the biggest piece (a pencil apart, left out)
    dark = ndi.binary_closing(L < P["outline"], np.ones((3, 3)), iterations=2)
    fill = ndi.binary_fill_holes(dark)
    lab, n = ndi.label(fill)
    sil = lab == (1 + int(np.argmax(ndi.sum(fill, lab, range(1, n + 1)))))
    # the cut: the border round it, gaps closed (grown by border + round, shrunk by round)
    b, r = P["border"], P["round"]
    pad = int(b + r + 8)
    sil = np.pad(sil, pad)
    a = np.pad(a, ((pad, pad), (pad, pad), (0, 0)), constant_values=1)
    grown = ndi.distance_transform_edt(~sil) < b + r
    inner = ndi.distance_transform_edt(grown)  # how far inside the grown shape
    cut = np.clip(inner - r + 0.5, 0, 1)  # a pixel's soft edge
    cut = ndi.gaussian_filter(cut, 1.2)  # the die's corners a touch round
    cut = np.clip((cut - 0.5) * 2.2 + 0.5, 0, 1)
    # the print: the drawing inside its silhouette (a few px out, for its outline's soft edge),
    # bare paper outside it (the white, and what lay round the character)
    keep = ndi.gaussian_filter((ndi.distance_transform_edt(~sil) < 3).astype(np.float32), 1.0)
    ink = to_lin(a) / np.percentile(to_lin(a), 99.5, axis=(0, 1))
    ink = np.clip(ink, 0, 1) * keep[..., None] + (1 - keep[..., None])
    ys, xs = np.nonzero(cut > 0)
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    out = np.concatenate([ink, cut[..., None]], -1)[y0:y1, x0:x1]
    return out


def make(srcs, P, seed=7):
    W, H = int(P["W"]), int(P["H"])
    rng = np.random.default_rng(seed + 1)
    R, T = P["R"], P["T"]
    stack = np.full((H, W, 3), to_lin(np.float32(P["ground"])), np.float32)
    n = len(LAYOUT)
    for i, (k, x, y, turn) in enumerate(LAYOUT):
        st = sticker(srcs[k], P)
        h, w = st.shape[:2]
        tooth = ndi.gaussian_filter(rng.standard_normal((h, w)).astype(np.float32), 0.8)
        tooth *= P["tooth"] / max(float(tooth.std()), 1e-6)
        st[..., :3] = np.clip(st[..., :3] * (1 + tooth[..., None]), 0, 1)
        im = Image.fromarray((st * 255 + 0.5).astype(np.uint8), "RGBA")
        s = place(im, W, H, x * W, y * H, turn)
        f, m = s[..., :3], s[..., 3:]
        under = np.stack([ndi.gaussian_filter(stack[..., c], P["diffuse"]) for c in range(3)], -1)
        r = R * (1 + P["shade"] * ((i % 2) * 2 - 1))
        mine = f * (r + T * T * under / (1 - r * under))
        stack = stack * (1 - m) + mine * m

    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    d = np.hypot(xx - W / 2, yy - H * 0.46) / np.hypot(W, H)
    light = P["light"] * (1 - P["pool"] * np.clip(d / P["pool_r"], 0, 1) ** 2)
    a = to_srgb(stack * light[..., None]).astype(np.float32)
    a = grade.grain(a, P, seed)
    return Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8))


if __name__ == "__main__":
    out, srcs = sys.argv[1], [a for a in sys.argv[2:] if not a.startswith("--")]
    P, seed = grade.parse([a for a in sys.argv[2:] if a.startswith("--")], DEFAULTS)
    img = make(srcs, P, seed)
    if out.lower().endswith((".jpg", ".jpeg")):
        img.save(out, quality=90, subsampling=0, optimize=True, progressive=True)
    else:
        img.save(out)
