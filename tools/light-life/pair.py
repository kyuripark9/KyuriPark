"""Light Life's two lamps side by side, their ground drawn smooth (2026-12-24, the user, of the 2024 picture:
"배경이 화질이 나빠보이고 거칠어보여").

  pair-smooth.webp   pair.webp (2024), the same picture and colors: its grainy ground made again as clean
                     gradients, its floor's shadows kept, sharp at the lamps' feet and softer away from them;
                     the lamps cut out by the clean gray render they came from (A-1.259, the same pixel for
                     pixel), their noise smoothed, their edges as they were

    python3 tools/light-life/pair.py [--mask FILE]"""
import os
import sys

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "..", "assets", "images", "light-life")
SOURCE = os.environ.get("LIGHT_LIFE", os.path.expanduser("~/Documents/Career/Portfolio/Sejong/light life"))
W, H = 2800, 1575


def load(path):
    return np.asarray(Image.open(path).convert("RGB")).astype(np.float32)


# where each lamp's base meets the floor (px in the render), from its left side round to its right: there its
# shadow is as dark as it is, so no tone tells them apart
FEET = (
    ((461, 850), (464, 862), (467, 870), (470, 879), (474, 886), (480, 894), (490, 900), (500, 904), (520, 913.5),
     (550, 929), (580, 943.5), (600, 951.5), (620, 948.5), (650, 943), (700, 933), (750, 924.5), (800, 916),
     (860, 905), (880, 902), (905, 897), (912, 894), (920, 889), (926, 881), (931, 870), (933, 860), (934, 850)),
    ((1103, 870), (1105, 880), (1109, 890), (1115, 900), (1122, 905), (1130, 909), (1140, 913.5), (1150, 917),
     (1170, 924), (1190, 931), (1210, 937), (1250, 949), (1300, 965), (1350, 981), (1380, 991.5), (1390, 994.5),
     (1400, 995), (1420, 991), (1460, 980), (1500, 970), (1540, 960), (1580, 950), (1595, 945), (1605, 938),
     (1614, 928), (1622, 914), (1628, 900), (1633, 880), (1636, 860), (1637, 850)),
)
WALL = 215


def lamps(a):
    """Where the lamps are, from the gray render: over the floor, whatever is not its wall's flat gray;
    by the floor, what stands inside FEET."""
    g = nd.gaussian_filter(a.mean(2), .6)
    h, w = g.shape
    y = np.arange(h)[:, None]
    m = np.where(y < 720, np.abs(g - WALL) > 7, (g < np.where(y < 800, 196, 165)) | (g > 228))
    foot = Image.new("L", (w * 4, h * 4))
    pen = ImageDraw.Draw(foot)
    for f in FEET:
        pen.polygon([(x * 4 + 2, y * 4 + 2) for x, y in ((f[0][0], 780), *f, (f[-1][0], 780))], fill=255)
    foot = np.asarray(foot.resize((w, h), Image.BOX)) > 127
    m = np.where(y < 850, m, foot)
    m = nd.binary_opening(nd.binary_fill_holes(nd.binary_closing(m, iterations=2)), iterations=2)
    label, n = nd.label(m)
    size = nd.sum(m, label, range(1, n + 1))
    return np.isin(label, 1 + np.argsort(size)[-2:])


def ground(p, m):
    """The picture without its lamps, blurred more the farther from them, so the grain goes and the
    shadows at their feet stay."""
    keep = (~nd.binary_dilation(m, iterations=2)).astype(np.float32)
    away = nd.distance_transform_edt(keep)
    sigmas = [2.5, 5, 10, 20, 34]
    reach = [0, 12, 34, 80, 170]        # px from a lamp at which each blur is the one used
    at = np.interp(away, reach, range(len(sigmas)))
    out = np.zeros_like(p)
    for i, s in enumerate(sigmas):
        w = nd.gaussian_filter(keep, s, mode="nearest")
        # under the lamps, where a blur finds nothing, the nearest ground
        b = np.dstack([nd.gaussian_filter(p[..., c] * keep, s, mode="nearest") for c in range(3)])
        b /= np.maximum(w, 1e-6)[..., None]
        iy, ix = nd.distance_transform_edt(w < .02, return_distances=False, return_indices=True)
        out += b[iy, ix] * np.clip(1 - np.abs(at - i), 0, 1)[..., None]
    return out


def clean(p, r=4, eps=90.):
    """The lamps' noise smoothed, their edges and ribs kept (a guided filter, by the picture's own gray)."""
    g = p.mean(2)
    box = lambda x: nd.uniform_filter(x, 2 * r + 1)
    mg = box(g)
    var = box(g * g) - mg * mg
    out = np.empty_like(p)
    for c in range(3):
        mp = box(p[..., c])
        k = (box(g * p[..., c]) - mg * mp) / (var + eps)
        out[..., c] = box(k) * g + box(mp - k * mg)
    return out


def big(x):
    if x.ndim == 2:
        return np.asarray(Image.fromarray(x.astype(np.float32)).resize((W, H), Image.LANCZOS))
    return np.dstack([big(x[..., c]) for c in range(3)])


if __name__ == "__main__":
    p = load(os.path.join(OUT, "pair.webp"))
    m = lamps(load(os.path.join(SOURCE, "Image/A-1.259.jpg")))
    if "--mask" in sys.argv:
        v = p.copy()
        v[m ^ nd.binary_erosion(m, iterations=2)] = (255, 0, 0)
        Image.fromarray(v.astype(np.uint8)).save(sys.argv[sys.argv.index("--mask") + 1])
    alpha = np.clip(big(nd.gaussian_filter(m.astype(np.float32), .8)), 0, 1)
    alpha = np.clip((alpha - .2) / .6, 0, 1)[..., None]
    out = big(ground(p, m)) * (1 - alpha) + big(clean(clean(p))) * alpha
    # half a level of dither, unseen, so the gradients do not band
    out += np.random.default_rng(5).uniform(-.5, .5, out.shape[:2])[..., None]
    Image.fromarray(np.clip(out + .5, 0, 255).astype(np.uint8)).save(
        os.path.join(OUT, "pair-smooth.webp"), "WEBP", quality=95, method=6)
