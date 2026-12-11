"""The opening's prints carried out to the sides, so a wide window shows each whole, top to bottom
(2026-12-10, the user's ask: "짤리는 것보다는 이미지를 너가 확장을 해서 보여주는 게 나을 것";
since 2026-12-11 the prints are kaylapark_Letters_KR_..._1 and _2, see plates.py).

Each print (city-clean.png, bean-clean.png from plates.py, 1904 x 2544) goes in the middle of a
16:9 canvas, 4524 x 2544, and the sides are its own, patch by patch (quilt.py): each patch from
the print at about the same height, the one of many tried that best goes on from what's beside
and above it, none from where one came before close by. So the city's towers, their windows and
the street's lights under them go on out to the sides; and beside the Bean, the towers behind
it go down to the plaza (their bodies from the print's towers over the Bean), and the plaza is
the print's own, dark, its few lights.
The Bean's left end, which the print cuts off, is its right end mirrored, drawn out wider and a
little taller (the left end is nearer), joined to the print where their tops are as high and as
steep. The far sides are a little darker, so the print in the middle holds the eye.

    python3 tools/opening/extend.py <folder>

Writes city-wide.png and bean-wide.png into <folder>.
"""
import sys
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter, binary_dilation
from quilt import quilt

S = sys.argv[1]
EW = 4524               # canvas width (16:9 at the print's height)


def load(name):
    return np.asarray(Image.open(f"{S}/{name}-clean.png").convert("RGB"), np.float32) / 255


def save(a, name):
    Image.fromarray((np.clip(a, 0, 1) * 255).round().astype(np.uint8)).save(f"{S}/{name}-wide.png")


def far_dark(a, ox, w, k=0.3):
    """The far sides a little darker, so the print in the middle holds the eye."""
    xs = np.arange(a.shape[1], dtype=np.float32)
    d = np.maximum(0, np.maximum(ox - xs, xs - (ox + w - 1))) / ox
    return a * (1 - k * d ** 1.5)[None, :, None]


def ramp(t):
    t = np.clip(t, 0, 1)
    return t * t * (3 - 2 * t)


def widen(print_, own, spread, seed, canvas=None, keep=None, band=200, **kw):
    """The print in the middle of the canvas and both sides quilted out from it: the right as it
    is, the left on the canvas turned round (so it, too, goes on from the print outward); quilted
    from `band` px inside the print's edges, and the print fading out over that band into what's
    quilted there (so what the print's edge cuts through, a tower, a light, fades, not cut off).
    `canvas` holds what's put there first, and `keep` (0 to 1) where it, or the print, stays as it
    is. The quilted sides' brightest lights toned down, so none stands out twice."""
    h, w, _ = print_.shape
    ox = (EW - w) // 2
    out = np.zeros((h, EW, 3), np.float32) if canvas is None else canvas.copy()
    out[:, ox:ox + w] = print_
    base = out.copy()
    holes = np.ones((h, EW), bool)
    holes[:, ox + band:ox + w - band] = False
    if keep is not None:
        holes &= keep < 0.98
    right = (ox + w - band, 0, EW, h)
    out = quilt(out, [right], holes, own, spread, src=print_, seed=seed, reuse=0.004, **kw)
    out = quilt(out[:, ::-1].copy(), [right], holes[:, ::-1].copy(), own[:, ::-1].copy(), spread,
                src=print_[:, ::-1].copy(), seed=seed + 1, reuse=0.004, **kw)[:, ::-1]
    out[:, ox + band:ox + w - band] = print_[:, band:w - band]  # the patches' overlaps off it
    lum = out.mean(2, keepdims=True)
    toned = out * np.where(lum > 0.4, (0.4 + 0.4 * (lum - 0.4)) / np.maximum(lum, 1e-6), 1)
    out = np.where(holes[..., None], toned, out)
    k = ramp(np.arange(band) / band)[None, :, None]
    out[:, ox:ox + band] = print_[:, :band] * k + out[:, ox:ox + band] * (1 - k)
    out[:, ox + w - band:ox + w] = print_[:, w - band:] * k[:, ::-1] + out[:, ox + w - band:ox + w] * (1 - k[:, ::-1])
    if keep is not None:
        out = base * keep[..., None] + out * (1 - keep[..., None])
    return out, ox


def bright(a, t=0.42, grow=40):
    """Where the print is brightest, broadly (a tower's lit crown, a big light), and round it:
    not to be taken into the sides, where it would come again."""
    return binary_dilation(gaussian_filter(a.mean(2), 6) > t, iterations=grow)


# ---- The city ----
print("city")
city = load("city")
h, w, _ = city.shape
own = ~bright(city)
out, ox = widen(city, own, lambda y: 140, seed=5)
save(far_dark(out, ox, w, 0.12), "city")

# ---- The Bean ----
print("bean")
bean = load("bean")
h, w, _ = bean.shape
ox = (EW - w) // 2
# its outline in the print, measured off it: its top, its right end, its foot
TOP = [(0, 1135), (100, 1090), (200, 1045), (300, 1005), (400, 968), (500, 937), (600, 915),
       (700, 895), (800, 885), (900, 872), (1000, 878), (1100, 890), (1200, 912), (1300, 939),
       (1400, 974), (1500, 1024), (1600, 1090), (1700, 1198), (1750, 1270), (1800, 1350),
       (1830, 1430), (1845, 1500)]
FOOT = [(1835, 1580), (1790, 1640), (1600, 1680), (1200, 1690), (800, 1720), (400, 1750),
        (0, 1760)]
m = Image.new("L", (w, h), 0)
ImageDraw.Draw(m).polygon(TOP + FOOT, fill=255)
body = np.asarray(m, np.float32) / 255
# its left end: its right end mirrored, from where its top is as high as the print's at its left
# edge (x R0), drawn out K wide and SY tall from the top there, so its slope meets the print's
SEAM_Y, R0, K, SY, END = 1135, 1642, 3.0, 1 / 0.81, 1850
BL = 220                                     # over the print's first BL px, the print comes in
cols = np.arange(ox - int((END - R0) * K), ox + BL)
xr = R0 + (ox - cols) / K                    # the right end's column for each
ys = np.arange(h)
yr = SEAM_Y + (ys - SEAM_Y) / SY             # and its row for each


def sample(img, xr, yr):
    x = np.clip(xr, 0, w - 1.001)
    y = np.clip(yr, 0, h - 1.001)
    x0, y0 = np.floor(x).astype(int), np.floor(y).astype(int)
    fx, fy = (x - x0)[None, :], (y - y0)[:, None]
    if img.ndim == 3:
        fx, fy = fx[..., None], fy[..., None]
    a = img[y0][:, x0] * (1 - fx) + img[y0][:, x0 + 1] * fx
    b = img[y0 + 1][:, x0] * (1 - fx) + img[y0 + 1][:, x0 + 1] * fx
    return a * (1 - fy) + b * fy


piece = sample(bean, xr, yr)
alpha = gaussian_filter(sample(body, xr, yr), 2.5)
canvas = np.zeros((h, EW, 3), np.float32)
left = cols < ox
canvas[:, cols[left]] = piece[:, left] * alpha[:, left, None]
# kept: the left end, and the print's own Bean (its outline a little wider, so its rim stays)
keep = np.zeros((h, EW), np.float32)
keep[:, cols] = alpha
keep[:, ox:ox + w] = np.maximum(keep[:, ox:ox + w],
                                gaussian_filter(binary_dilation(body > 0.5, iterations=14).astype(np.float32), 4))
# the sides: over the Bean's top, the towers at about the same height; beside it, the towers'
# bodies from over it; under, the plaza and its lights
own = ~binary_dilation(body > 0.5, iterations=24) & ~bright(bean)


def bean_rows(y):
    if y < 800:
        return 140
    if y < 1600:
        return (260, 800)
    return (1720, 2380)


out, ox = widen(bean, own, bean_rows, seed=7, canvas=canvas, keep=keep)
# the towers beside it fade into the dark toward the plaza, where they go down behind the trees
side = np.ones(EW, bool)
side[ox:ox + w] = False
fade = 1 - 0.7 * ramp((ys - 1380) / 320)
fade = np.where(ys > 1700, 1.0, fade)
out[:, side] *= fade[:, None, None]
# the left end over the towers quilted round it, the print coming in over it
under = out[:, cols] * (1 - alpha[..., None]) + piece * alpha[..., None]
k = ramp((cols - ox) / BL)[None, :, None]
inside = (cols >= ox)[None, :, None]
out[:, cols] = np.where(inside, under * (1 - k) + bean[:, np.clip(cols - ox, 0, w - 1)] * k, under)
save(far_dark(out, ox, w, 0.12), "bean")
print("bean's left end from", cols[0], "to", ox)
