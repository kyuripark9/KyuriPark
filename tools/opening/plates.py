"""The opening's two plates (since 2026-12-11, the user's pick: two of their own Midjourney prints,
kaylapark_Letters_KR_..._1.png, a big K over an R in light over the city at night, and _2.png,
KRR on Chicago's Bean, black, the city's towers behind it and their lights in it), with their
letters taken out, so the opening sets its own words on them (assets/js/intro.js); and the
city's K and R as layers of their own, the light they add to the print, so the opening can show
them filling the window, as the print does.

What was behind the letters is filled with the print's own night, not painted:
  the city's: patch by patch, from the print round the letters at about the same height (the
    letters' own dark gaps, the night beside them, the band of lit buildings between them),
    each patch the one, of many tried, that best meets what's already filled beside and above it;
  the Bean's: the same, from its surface round KRR at about the same height (its reflections
    of the city's lights), each patch also near what the surface round it is like there, broadly.

    python3 tools/opening/plates.py <folder>

<folder> holds city-src.png and bean-src.png (the two prints, 1904 x 2544). Writes there:
city-clean.png and bean-clean.png (the prints without their letters), city-k.png and city-r.png
(the K's and the R's light, on black, each in its own shape, cut out with a margin; where the
letter itself is in each is printed, for intro.js's LETTERS). Then extend.py carries the plates out to 16:9, lights.py takes their
lights into layers of their own, and export.py writes the site's files."""
import sys
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, binary_dilation, label
from quilt import quilt

S = sys.argv[1]


def load(name):
    return np.asarray(Image.open(f"{S}/{name}-src.png").convert("RGB"), np.float32) / 255


def save(a, name):
    Image.fromarray((np.clip(a, 0, 1) * 255).round().astype(np.uint8)).save(f"{S}/{name}.png")


# ---- The city: K over R ----
city = load("city")
H, W, _ = city.shape
L = city.mean(2)
BOXES = {"k": (430, 230, 1545, 1165), "r": (440, 1345, 1805, 2235)}
# the letters' whole boxes (their edges are sparse dots, ragged, no line to follow)
letters = np.zeros((H, W), bool)
for x0, y0, x1, y1 in BOXES.values():
    letters[y0:y1, x0:x1] = True
weight = gaussian_filter(letters.astype(np.float32), 10)

# Patch by patch over the letters' boxes, from where the print is its own (no letter within 30
# px) at about the same height; lower down, the band of buildings between them can come in.
own = ~binary_dilation(letters, iterations=30)
fill = quilt(city, BOXES.values(), letters, own, lambda y: 90 if y < 1000 else 160)
clean = city * (1 - weight[..., None]) + fill * weight[..., None]
save(clean, "city-clean")

# The letters' light: what they add to the print, on black, each in its own shape (where its dots
# are thick, its spray round it; not the city's big lights beside it), cut out with a margin.
D = gaussian_filter((L > 0.35).astype(np.float32), 14)
for name, (x0, y0, x1, y1) in BOXES.items():
    thick = np.zeros((H, W), bool)
    thick[y0:y1, x0:x1] = D[y0:y1, x0:x1] > 0.12
    lab, n = label(thick)
    sizes = np.bincount(lab.ravel())
    sizes[0] = 0
    body = lab == sizes.argmax()                      # the letter
    blobs = (lab > 0) & ~body                          # the city's lights in its box
    shape = binary_dilation(body, iterations=40) & ~binary_dilation(blobs, iterations=20)
    a = gaussian_filter(shape.astype(np.float32), 8)
    light = np.clip(city - clean, 0, 1) * a[..., None]
    ys, xs = np.nonzero(body)
    bx0, by0, bx1, by1 = xs.min(), ys.min(), xs.max() + 1, ys.max() + 1
    M = 60
    cx0, cy0, cx1, cy1 = max(bx0 - M, 0), max(by0 - M, 0), min(bx1 + M, W), min(by1 + M, H)
    save(light[cy0:cy1, cx0:cx1], f"city-{name}")
    cw, ch = cx1 - cx0, cy1 - cy0
    # for intro.js's LETTERS: the letter's own extent in the image, as fractions of it
    print(f"{name}: image {cw} x {ch}, letter at", [round((bx0 - cx0) / cw, 4), round((by0 - cy0) / ch, 4),
          round((bx1 - bx0) / cw, 4), round((by1 - by0) / ch, 4)],
          "letter", (int(bx0), int(by0), int(bx1 - bx0), int(by1 - by0)), "in the print")

# ---- The Bean: KRR on it ----
bean = load("bean")
x0, y0, x1, y1 = 285, 1138, 1625, 1462      # the letters' block, with a margin
hole = np.zeros((H, W), bool)
hole[y0:y1, x0:x1] = True
known = (~hole).astype(np.float32)
# what it should be like, broadly: the surface round it carried in smoothly, coarse to fine
smooth = bean.copy()
for i, sig in enumerate((90, 40, 18)):
    num = gaussian_filter(bean * known[..., None], (sig, sig, 0))
    den = gaussian_filter(known, sig)[..., None]
    est = num / np.maximum(den, 1e-9)
    reach = np.ones_like(den) if i == 0 else np.clip((den - 0.05) / 0.25, 0, 1)
    smooth = np.where(known[..., None] > 0, bean, smooth * (1 - reach) + est * reach)
# and its reflections, patch by patch, from the Bean's surface round it at about the same height
surface = np.zeros((H, W), bool)
surface[1000:1700, 0:1840] = True
own = surface & ~binary_dilation(hole, iterations=20)
fill = quilt(bean, [(x0, y0, x1, y1)], hole, own, lambda y: 130 if y < 1260 else 50, PW=96, PH=64, O=28, TRIES=900,
             guide=smooth)
m = gaussian_filter(hole.astype(np.float32), 10)[..., None]
bean = bean * (1 - m) + fill * m
save(bean, "bean-clean")

for n_ in ("city", "bean"):
    Image.open(f"{S}/{n_}-clean.png").resize((476, 636), Image.LANCZOS).save(f"{S}/{n_}-clean-small.png")
