"""About's story figures in dots (2026-12-13), as JSON for assets/js/about.js.

  assets/about/magpie-pied.json      the waiting screen's magpie in its own black and white
                                     (tools/magpie-flight/flap.py --pied --data, run below)
  assets/about/persimmon-dots.json   a persimmon drawn for the page as a halftone on white
                                     paper (persimmon()): the fruit's dots bigger in its shade,
                                     smaller where the light falls (a soft band at the upper
                                     left), the calyx's four sepals and the stem in dark green,
                                     a dot of paper between them and the fruit. Each dot
                                     [col, row, size 0-1, "rrggbb"]
  assets/about/pop-dots.json         POP! in DM Serif Display 400 as halftone dots, 15 rows
                                     (since 2026-12-13, the site's display face; Bodoni Moda 613
                                     before, Home's draft 3, Figma "POP! · Bodoni halftone dots"),
                                     [col, row, size 0-1]

Run: python3 tools/about/figures.py [path/to/pop-cells.json]
(POP!'s cells are sampled in Chrome from the site's own display face by
tools/home/sample-pop.js's samplePop(15); pass that file to rewrite pop-dots.json, else it is kept. The magpie needs
ffmpeg for flap.py's preview films: FFMPEG=... or imageio-ffmpeg.)
"""
import json, math, os, subprocess, sys, tempfile

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import maximum_filter

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
OUT = os.path.join(ROOT, "assets/about")

DOT = 0.74          # a whole dot's width, of its cell (the magpie's, flap.py's DOT)
SS = 16             # drawn at this many pixels a cell, then read cell by cell
COLS, ROWS = 50, 44
CX, CY = 25, 26.5   # the fruit: a squat superellipse, its top half a little taller
A, B_TOP, B_BOT, N = 22, 16.2, 15.0, 2.45
TOP = CY - B_TOP + 3.0          # where the calyx sits
LIGHT = np.array([-0.45, -0.5, 0.74])
FRUIT = "ff7c32"                # the persimmon (the site's --color-persimmon)
SEPAL = "2e3a24"                # its calyx and stem, a green near black


def superellipse(k=400):
    pts = []
    for i in range(k):
        t = 2 * math.pi * i / k
        c, s = math.cos(t), math.sin(t)
        b = B_BOT if s > 0 else B_TOP
        pts.append((CX + A * math.copysign(abs(c) ** (2 / N), c),
                    CY + b * math.copysign(abs(s) ** (2 / N), s)))
    return pts


def bez(p0, c, p1, t):
    return ((1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * c[0] + t * t * p1[0],
            (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * c[1] + t * t * p1[1])


def leaf(p0, c, p1, width, n=40):
    """A sepal along a curve from its base to its point: widest a third of the way out."""
    left, right = [], []
    for i in range(n + 1):
        t = i / n
        x, y = bez(p0, c, p1, t)
        xa, ya = bez(p0, c, p1, max(0, t - 1e-3))
        xb, yb = bez(p0, c, p1, min(1, t + 1e-3))
        m = math.hypot(xb - xa, yb - ya) or 1
        px, py = -(yb - ya) / m, (xb - xa) / m
        w = width * 2.6 * (max(t, 0.06) ** 0.5) * ((1 - t) ** 1.05) / 2
        left.append((x + px * w, y + py * w))
        right.append((x - px * w, y - py * w))
    return [(x * SS, y * SS) for x, y in left + right[::-1]]


def calyx(d):
    cx, ty = CX, TOP
    # the two at the sides along the shoulders, tips turned up; the front one down over the
    # fruit; the back one short, behind the stem
    d.polygon(leaf((cx - 0.5, ty), (cx - 7.5, ty + 5.2), (cx - 12.8, ty - 0.6), 5.0), fill=255)
    d.polygon(leaf((cx + 0.5, ty), (cx + 7.5, ty + 5.2), (cx + 12.8, ty - 0.6), 5.0), fill=255)
    d.polygon(leaf((cx, ty + 0.5), (cx + 1.2, ty + 4.5), (cx + 0.2, ty + 8.6), 5.0), fill=255)
    d.polygon(leaf((cx, ty - 0.4), (cx - 1.6, ty - 2.6), (cx - 1.2, ty - 4.6), 3.6), fill=255)
    d.ellipse([(cx - 1.8) * SS, (ty - 1.3) * SS, (cx + 1.8) * SS, (ty + 1.3) * SS], fill=255)
    # the stem, leaning a little to the right
    d.polygon([((cx - 0.2) * SS, ty * SS), ((cx + 1.3) * SS, ty * SS),
               ((cx + 2.2) * SS, (ty - 5.6) * SS), ((cx + 0.8) * SS, (ty - 5.8) * SS)], fill=255)


def drawn(fn):
    im = Image.new("L", (COLS * SS, ROWS * SS), 0)
    fn(ImageDraw.Draw(im))
    hi = np.asarray(im, np.float32) / 255
    return hi.reshape(ROWS, SS, COLS, SS).mean(axis=(1, 3)), hi


def cells_of(hi):
    return hi.reshape(ROWS, SS, COLS, SS).mean(axis=(1, 3))


def level(v):
    """A cell's dot from how much of it the shape covers: none under a fifth, whole past .85."""
    return 0.0 if v < 0.18 else min(1.0, math.sqrt((v - 0.09) / (0.85 - 0.09)))


def persimmon():
    fruit, _ = drawn(lambda d: d.polygon([(x * SS, y * SS) for x, y in superellipse()], fill=255))
    cal, cal_hi = drawn(calyx)
    gap = cells_of(maximum_filter(cal_hi, size=int(SS * 1.6)))   # a dot of paper round it
    fruit = np.clip(fruit - gap, 0, 1)
    light = LIGHT / np.linalg.norm(LIGHT)
    cells = []
    for r in range(ROWS):
        for c in range(COLS):
            if cal[r, c] > 0.18:
                cells.append([c, r, round(level(cal[r, c]), 3), SEPAL])
                continue
            v = fruit[r, c]
            if v < 0.18:
                continue
            x, y = c + 0.5, r + 0.5
            nx, ny = (x - CX) / A, (y - CY) / (B_BOT if y > CY else B_TOP)
            nz = math.sqrt(max(0.0, 1 - nx * nx - ny * ny))
            n = np.array([nx, ny, nz])
            n /= np.linalg.norm(n) + 1e-9
            lam = max(0.0, float(n @ light))
            # a halftone on paper: the darker, the bigger the dot. The shade side whole, the
            # lit side smaller, a soft band of smaller ones where the light falls, the rim
            # fuller as the fruit turns away
            tone = 0.66 + 0.34 * (1 - lam)
            tone -= 0.22 * math.exp(-((lam - 0.93) / 0.045) ** 2)
            tone = min(1.0, tone + 0.25 * max(0.0, 0.35 - nz))
            cells.append([c, r, round(level(v) * tone, 3), FRUIT])
    return {"cols": COLS, "rows": ROWS, "dot": DOT, "cells": cells}


def main():
    os.makedirs(OUT, exist_ok=True)
    kam = persimmon()
    with open(os.path.join(OUT, "persimmon-dots.json"), "w") as f:
        json.dump(kam, f, separators=(",", ":"))
    print("persimmon", kam["cols"], "x", kam["rows"], len(kam["cells"]), "dots")
    with tempfile.TemporaryDirectory() as tmp:
        subprocess.run([sys.executable, os.path.join(ROOT, "tools/magpie-flight/flap.py"), tmp,
                        "--pied", "--data", os.path.join(OUT, "magpie-pied.json")], check=True)
    if len(sys.argv) > 1:
        src = json.load(open(sys.argv[1]))
        pop = {"cols": src["cols"], "rows": src["rows"], "dot": 0.98,
               "cells": [[c, r, round(v, 3)] for c, r, v in src["cells"]]}
        with open(os.path.join(OUT, "pop-dots.json"), "w") as f:
            json.dump(pop, f, separators=(",", ":"))
        print("POP!", pop["cols"], "x", pop["rows"], len(pop["cells"]), "dots")


if __name__ == "__main__":
    main()
