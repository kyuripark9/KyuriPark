"""The opening film's persimmon for the footer, in the film's own fine dots (since 2026-12-21,
the user's ask, with a picture of the film's: "푸터의 감을 이 감으로 바꿔줘 ... 어울리는 에니메이션을
간단히 넣어줘"); kam.py's flat, coarse one before it.

The film's shape, pose and light (tools/opening/video.py's kam_cells at rest), each dot in its
own lit color, its calyx the film's gray; the light lifted (LIFT) so its shaded side stays
orange on the white paper, where the film has it on black, and its lit side warmed to the gold
of the film's lamps (HOT). Its sepals are set even
(solid.persimmon's even), so a quarter turn on its stem brings it back to itself: the frames are
that quarter, and round and round they read as a steady turn.

Writes assets/logo/persimmon-film.svg: a path is the dots of one color and size, each a line of
no length with round ends, so a dot takes few letters. Version 3's footer hangs it, still, from a
branch (site/src/components/Footer.astro). With --turn, also its turn, persimmon-film-flap.json
({"fps", "frames": [[d, ...], ...]}, a d for each of the svg's paths, in their order, frame 0 the
still one), which version 1's footer plays.

    python3 tools/logo/kam_film.py [--turn]
"""
import json
import math
import os
import sys

import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.join(ROOT, "tools/opening"))
import spin   # noqa: E402  (first: it finds flap, in tools/magpie-flight)
import flap   # noqa: E402
import solid  # noqa: E402

OUT = os.path.join(ROOT, "assets/logo/persimmon-film.svg")
OUT_FLAP = os.path.join(ROOT, "assets/logo/persimmon-film-flap.json")
FRAMES, FPS = 18, 18   # a quarter turn, in a second
COLORS = 14            # the lit colors, brought down to this many
SIZES = 4              # a dot's sizes, the edge's smaller
DOT = 0.88             # a whole dot, of its square: the site's one dot
LIFT = 0.22            # the fruit's light: the film's to this power (1: as the film has it)
LIFT_CALYX = 0.68      # the calyx's: lifted less, so it stays a gray clear of the white paper
HOT = 0.42             # how far the fruit's brightest dots go to the film's lamp gold
GOLD = np.array((255, 196, 120), np.float32)


def view(yaw):
    """(dot sizes, colors) of the persimmon turned by yaw, as video.kam_cells draws it."""
    parts = solid.persimmon(fruit_c=spin.ORANGE, even=True)

    def fn(V):
        V = solid.roll_about_x(solid.yaw_about_y(V, yaw), spin.KAM_REST, 0.0)
        return solid.camera(V + spin.PIVOT)
    cov, rgb = solid.cells(solid.place(parts, fn), spin.CENTER, spin.UNIT, n=spin.N)
    light = rgb.max(-1, keepdims=True) / 255
    flesh = 1 - rgb.min(-1, keepdims=True) / np.maximum(rgb.max(-1, keepdims=True), 1)
    lift = LIFT_CALYX + (LIFT - LIFT_CALYX) * np.clip(flesh * 1.4, 0, 1)
    rgb = rgb * np.maximum(light, 1e-3) ** (lift - 1)
    hot = HOT * light ** 1.5 * np.clip(flesh * 1.4, 0, 1)      # (none on the gray calyx)
    return np.vectorize(flap.level)(cov), rgb + (GOLD - rgb) * hot


def main():
    np.seterr(all="ignore")        # (numpy's matmul warns of nothing on some Macs)
    views = [view(0.5 * math.pi * k / FRAMES) for k in range(FRAMES)]
    seen = np.any([lv > 0.12 for lv, _ in views], axis=0)
    rows, cols = np.nonzero(seen.any(1))[0], np.nonzero(seen.any(0))[0]
    r0, c0 = rows[0], cols[0]
    height, width = int(rows[-1] - r0 + 1), int(cols[-1] - c0 + 1)

    dots = [(k, r - r0, c - c0, max(1, round(min(1.0, lv[r, c]) * SIZES)), rgb[r, c])
            for k, (lv, rgb) in enumerate(views) for r, c in zip(*np.nonzero(lv > 0.12))]
    strip = np.array([[d[4] for d in dots]]).clip(0, 255).astype(np.uint8)
    pal = Image.fromarray(strip).quantize(COLORS, method=Image.Quantize.MEDIANCUT, kmeans=4)
    colors = np.array(pal.getpalette()[:COLORS * 3]).reshape(-1, 3)
    paths = {}                     # (color, size): each frame's d
    for (k, r, c, size, _), i in zip(dots, np.asarray(pal)[0]):
        paths.setdefault((int(i), size), [""] * FRAMES)[k] += f"M{c}.5 {r}.5h0"
    keys = sorted(paths)

    body = "".join(
        '<path fill="none" stroke-linecap="round" stroke="#{:02x}{:02x}{:02x}" '.format(*colors[i])
        + f'stroke-width="{DOT * size / SIZES:g}" d="{paths[i, size][0]}"/>' for i, size in keys)
    svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} {height}">{body}</svg>\n'
    with open(OUT, "w", encoding="utf-8") as f:
        f.write(svg)
    print(f"{width} x {height} squares, {len(keys)} paths, {len(svg) // 1024} KB")
    if "--turn" not in sys.argv:
        return
    text = json.dumps({"fps": FPS, "frames": [[paths[key][k] for key in keys] for k in range(FRAMES)]},
                      separators=(",", ":"))
    with open(OUT_FLAP, "w", encoding="utf-8") as f:
        f.write(text + "\n")
    print(f"the turn {len(text) // 1024} KB")


if __name__ == "__main__":
    main()
