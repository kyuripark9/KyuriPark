"""Kyuri's portrait in dots (2026-12-20): Home's story ends on it, after POP!.

  assets/about/kyuri-source.jpg   the photo it is drawn from: 800 px square, her head and
                                  shoulders (a crop of IMG_3658, the user's of 2026-12-20). Not
                                  served: only this script reads it.
  assets/about/kyuri-dots.json    the portrait, 72 by 72 in a square 48 of the figures' dots
                                  across ("span"), so each of hers is two thirds of theirs (the
                                  user's ask of 2026-12-21: a little more legible, smaller dots;
                                  it was 48 at their own pitch). Cells as the persimmon's
                                  are: [col, row, size 0-1, "rrggbb"]. Two
                                  colours, and they are names: the ink and the white of the
                                  pied magpie (DotFigure.astro gives them its tokens).

Drawn as the magpie is, not as a photograph: two tones and flat shapes, most dots whole, smaller
only at an outline. Her hair and the denim bow are the ink; her face, the shirt's collar and the
sweater the white. No features are drawn. The one thing taken from the photo's light is the
white dots' size, a little: her face's dots are smaller where it turns into shadow (the eyes
come out as a hint, no more) and the sweater's, smaller still, are its fuzz. The shapes are
outlines traced on the photo; its tones would have run the sweater's folds into the hair.

Run: python3 tools/about/portrait.py [--preview out.png]
"""
import json, os, sys

import numpy as np
from PIL import Image, ImageDraw

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
SRC = os.path.join(ROOT, "assets/about/kyuri-source.jpg")
OUT = os.path.join(ROOT, "assets/about/kyuri-dots.json")

N = 72          # cells across and down
SPAN = 48       # the square, in the story's figure dots (Story.astro: 48 of them across)
DOT = 0.74      # a whole dot's width, of its cell (the magpie's and the persimmon's)
INK, WHITE = "121211", "faf9f6"   # the pied magpie's two (DotFigure: data-ink and .w)
# The white dots' smallest, in the face's darkest light and the sweater's (1 would be flat).
FACE_LEAST, KNIT_LEAST = 0.5, 0.7

# Outlines, in the source's pixels.
PERSON = [(310, 30), (370, 15), (430, 22), (490, 42), (540, 75), (575, 120), (595, 180), (608, 260),
          (612, 350), (608, 440), (600, 520), (594, 560), (620, 590), (670, 650), (710, 730),
          (740, 820), (770, 910), (780, 940), (-20, 940), (-20, 570), (20, 550), (60, 532),
          (100, 485), (140, 425), (160, 360), (175, 280), (185, 200), (200, 132), (225, 82), (270, 42)]
FACE = [(215, 200), (280, 165), (380, 148), (460, 178), (525, 228), (540, 300), (532, 380), (508, 445),
        (462, 495), (412, 525), (402, 550), (280, 548), (245, 492), (225, 410), (196, 320), (192, 240)]
BOW = [  # its wings and knot; the tail that falls; the tail that crosses
    [(202, 517), (270, 545), (340, 572), (380, 584), (430, 570), (480, 546), (532, 554), (550, 610),
     (480, 629), (432, 638), (420, 660), (366, 664), (342, 624), (286, 631), (230, 643), (164, 672), (166, 560)],
    [(366, 660), (406, 658), (444, 796), (488, 898), (506, 960), (424, 960), (416, 897), (398, 786)],
    [(410, 644), (432, 640), (518, 734), (606, 822), (650, 885), (666, 922), (630, 918), (580, 862),
     (486, 774), (404, 674)],
]
# Her shoulders: over this line her head (the hair round the face), under it the sweater.
NECK = [(-20, 525), (60, 505), (140, 498), (200, 512), (280, 545), (340, 560), (400, 555), (470, 526),
        (540, 534), (600, 560), (640, 600), (700, 660), (820, 700), (820, 820), (-20, 820)]
# The shirt's collar under her chin, in the white, so the bow stands apart from her hair.
COLLAR = [(120, 500), (205, 476), (252, 500), (282, 548), (404, 552), (430, 570), (380, 584), (340, 572),
          (270, 545), (202, 517), (166, 560), (130, 530)]


def portrait():
    photo = Image.open(SRC).convert("RGB")
    side = photo.width
    px = np.asarray(photo, np.float32)

    def mask(shapes):
        m = Image.new("L", (side, side), 0)
        d = ImageDraw.Draw(m)
        for shape in shapes:
            d.polygon(shape, fill=255)
        return np.asarray(m, np.float32) / 255

    def down(a):
        """Each cell's share of a shape (or its mean light): the box filter, as a dot covers its cell."""
        return np.asarray(Image.fromarray(np.asarray(a, np.float32), "F").resize((N, N), Image.BOX))

    person, face, bow = mask([PERSON]), mask([FACE]), mask(BOW)
    body = np.clip(mask([NECK]) + mask([COLLAR]), 0, 1)
    ink = np.clip(np.clip(person * (1 - body) - face, 0, 1) + bow * person, 0, 1)
    white = np.clip(person - ink, 0, 1)

    W, K, F, B = down(white), down(ink), down(face), down(body)
    light = down(0.2126 * px[..., 0] + 0.7152 * px[..., 1] + 0.0722 * px[..., 2]) / 255

    def spread(where):
        v = light[where]
        return float(np.percentile(v, 4)), float(np.percentile(v, 98))

    lit = {True: spread((F > 0.5) & (W > 0.5)), False: spread((F < 0.5) & (W > 0.5) & (B > 0.5))}

    cells = []
    for row in range(N):
        for col in range(N):
            w, k = W[row, col], K[row, col]
            if w + k < 0.3:
                continue
            s = min(1.0, (w + k - 0.15) / 0.6)   # whole inside, smaller at the outline
            if w >= k:
                in_face = bool(F[row, col] > 0.5)
                lo, hi = lit[in_face]
                least = FACE_LEAST if in_face else KNIT_LEAST
                s *= least + (1 - least) * min(1.0, max(0.0, (light[row, col] - lo) / (hi - lo)))
            cells.append([col, row, round(float(s), 3), WHITE if w >= k else INK])
    return {"cols": N, "rows": N, "span": SPAN, "dot": DOT, "cells": cells}


def preview(data, path, pitch=8):
    out = Image.new("RGB", (N * pitch, N * pitch), (5, 5, 5))
    d = ImageDraw.Draw(out)
    for col, row, s, tone in data["cells"]:
        r = s * DOT * pitch / 2
        x, y = (col + 0.5) * pitch, (row + 0.5) * pitch
        d.ellipse([x - r, y - r, x + r, y + r], fill=(250, 249, 246) if tone == WHITE else (108, 107, 105))
    out.save(path)


def main():
    data = portrait()
    with open(OUT, "w") as f:
        json.dump(data, f, separators=(",", ":"))
    white = sum(1 for cell in data["cells"] if cell[3] == WHITE)
    print(f"kyuri-dots.json: {len(data['cells'])} dots, {white} white")
    if "--preview" in sys.argv:
        preview(data, sys.argv[sys.argv.index("--preview") + 1])


if __name__ == "__main__":
    main()
