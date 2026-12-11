"""TypeLab's page, the parts of its screens that are about the letters (2026-12-11, the user's ask: the page read as
made by AI, the same whole app window seven times over, its cream, yellow buttons and small capitals saying "Claude"
louder than the letters; so it shows the part of each window its words are about, the letters, cut close, and the
window's chrome stays out). Since the same evening (the user's ask: shorter, a recruiter seeing it at once) the six
are one grid, three across, each one line under it, so each is cut to 16:10, the grid's frame: from a box of that
shape where the screen allows, else from the box given with the screen's own paper added round it ("pad", where that
paper is one flat color or near enough). Cuts from screens.mjs's windows, taken at four times the pixels (DPR=4,
My designs at LIBRARY_H=1000 so its twelve fonts are all in it), and from screen-site.jpg (this site's Work page, 2x):

  crop-style     Start with a style: the six cards of the first rows, Geometric picked
  crop-grid      Ink Trap Display's Q on its construction grid, the resize cursor on the line of a circle, its tip
  crop-points    the same Q in Points with Only Q, the tail's 14 points picked; cut so the Q is as tall as in crop-grid
  crop-effects   Poster's sentence with the Halftone fill (padded at its sides with its flat canvas)
  crop-library   My designs, the twelve fonts' cards (padded over and under with the page's paper)
  crop-export    Vogue's Export window, whole, off the dimmed editor behind it
  crop-site      the sentence at the top of this site's Work page, set in Amibes Display (not in the grid)

Each box is [x0, y0, x1, y1] in CSS pixels of its window ("w" wide), scaled by the picture's own pixels; a cut wider than
MAX pixels is made smaller (Lanczos), so none is larger than a 2x screen shows it. Run after screens.mjs and cursor.py:

    python3 tools/typelab-figures/crops.py <screens.mjs's raw folder>
    python3 build.py images                                              # their -small copies
"""
import os
import sys

from PIL import Image, ImageStat

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "..", "assets", "images", "typelab")
MAX = 2800
GRID = 16 / 10

raw = sys.argv[1]
CUTS = {  # name: (window, its CSS width, box, pad to GRID)
    "crop-style":   (f"{raw}/style.png",   1280, (237.6, 271.7, 898.4, 684.8), False),
    "crop-grid":    (f"{raw}/points.png",  1280, (206, 238, 903.6, 674), False),
    "crop-points":  (f"{raw}/pen.png",     1280, (263, 198, 859.8, 571), False),
    "crop-effects": (f"{raw}/effects.png", 1280, (213, 107, 813, 622), True),
    "crop-library": (f"{raw}/library.png", 1280, (50, 188, 1230, 818), True),
    "crop-export":  (f"{raw}/export.png",  1280, (191, 120, 1089, 681), False),
    "crop-site":    (os.path.join(OUT, "screen-site.jpg"), 1440, (20, 58, 1420, 222), False),
}


def pad(cut, aspect):
    """The cut in the middle of a picture of that shape, the rest its own edge's color (the mean of its outer pixels)."""
    w, h = cut.size
    W, H = (round(h * aspect), h) if w / h < aspect else (w, round(w / aspect))
    ring = [cut.crop(b) for b in ((0, 0, w, 2), (0, h - 2, w, h), (0, 0, 2, h), (w - 2, 0, w, h))]
    color = tuple(round(sum(ImageStat.Stat(r).mean[i] for r in ring) / 4) for i in range(3))
    out = Image.new("RGB", (W, H), color)
    out.paste(cut, ((W - w) // 2, (H - h) // 2))
    return out


for name, (src, w, box, padded) in CUTS.items():
    im = Image.open(src).convert("RGB")
    k = im.width / w
    cut = im.crop(tuple(round(v * k) for v in box))
    if padded:
        cut = pad(cut, GRID)
    if cut.width > MAX:
        cut = cut.resize((MAX, round(cut.height * MAX / cut.width)), Image.LANCZOS)
    path = os.path.join(OUT, name + ".jpg")
    cut.save(path, quality=88, optimize=True, progressive=True)
    print(name, cut.size, f"{os.path.getsize(path) // 1024} KB")
