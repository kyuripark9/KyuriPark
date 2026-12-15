"""The persimmon, turning on its stem, for the footer in the magpie's place (since 2026-12-15,
the user's ask: "까치가 계속 화면에 반복적으로 나오니 푸터에 있는 까치를 감으로 바꾸면 어떻게
보일지 보여줘. 커서를 올리면 회전하는 에니메이션").

The opening film's persimmon (tools/opening/solid.py's shape: a squat ball, here without its
faint four lobes, four sepals lying on its top, a stem), seen from above (ELEV) so its sepals
read as a star on its top, drawn on the footer magpie's grid as tools/logo/pair.py draws that: a square
holds a dot where the persimmon covers NEED of it, every dot one size (DOT of a square), in the
fruit's orange or, where the calyx covers CALYX of the square, its dark green (About's two
colors, as the persimmon beside the magpie had them). No shading: the dots are flat, as the
magpie's are, so only the calyx moves as it turns.

Its four sepals sit a quarter turn apart and the stem stands straight, so a quarter turn brings
it back to itself: the frames are that quarter (FRAMES of them, FPS a second), round and round
reading as a steady turn. 17 rows tall with its stem, the magpie's height, so the footer's box
(style.css's .footer-logo.is-pair) holds it as it held the bird.

Writes assets/logo/persimmon-footer.svg (one path per color) and, beside it, its turn,
persimmon-footer-flap.json ({"fps", "frames": [[orange d, green d], ...]}, the paths in the
svg's order, frame 0 the still one); build.py's footer_logo (FOOTER_PAIR) inlines the svg with
it and main.js plays it while the pointer is on the footer, as it played the magpie's wingbeat.

    python3 tools/logo/kam.py [--preview DIR]   (DIR: the frames as PNGs, for a look)
"""
import json
import math
import os
import sys

import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.join(ROOT, "tools/magpie-flight"))
sys.path.insert(0, os.path.join(ROOT, "tools/opening"))
import solid  # noqa: E402

OUT = os.path.join(ROOT, "assets/logo/persimmon-footer.svg")
OUT_FLAP = os.path.join(ROOT, "assets/logo/persimmon-footer-flap.json")

ROWS = 17          # its height in squares with its stem: the footer magpie's
ELEV = math.radians(45)   # the camera's look down on it, so the calyx shows as a star
FRAMES = 8         # a quarter turn (the persimmon's whole period)
FPS = 12           # a quarter turn in two thirds of a second
REST = math.radians(22.5)  # its still turn: the sepals a little round from an X, which on so
                           # few dots reads as a smudge, to a star
NEED = 0.5         # how much of a square the persimmon covers for a dot
CALYX = 0.4        # how much of it the calyx covers for the dot to be green
DOT = 0.88         # every dot this much of a square wide: the site's one dot (as pair.py)
ORANGE, GREEN = "#ff7c32", "#2e3a24"   # About's persimmon and its calyx (figures.py)

PR = solid.PR
SEPAL_LEN = 0.75   # a sepal's reach from the stem, of the fruit's radius (solid.py's 0.62),
SEPAL_W = 0.12     # its half width (0.2): longer and narrower, so on so coarse a grid the four
                   # stay a star and don't run together into a cap


def persimmon():
    """solid.py's persimmon, round (without its faint four lobes, which would make its edge
    flicker as it turns), its sepals exactly a quarter turn apart and its stem upright, in pure
    red (the fruit) and pure green (the calyx), so a square's color says how much of it is
    which."""
    red = np.array((255.0, 0, 0), np.float32)
    green = np.array((0, 255.0, 0), np.float32)
    nu, nv = 40, 22
    th = np.linspace(0, math.pi, nv + 1)
    ph = np.linspace(0, 2 * math.pi, nu + 1)
    T, F = np.meshgrid(th, ph, indexing="ij")
    rh = PR * np.sin(T)
    G = np.stack([rh * np.cos(F), solid._fruit_y(T), rh * np.sin(F)], -1).astype(np.float32)
    fruit = solid.orient(solid.grid_tris(G), np.zeros(3, np.float32))
    parts = [(fruit, np.tile(red, (len(fruit), 1)), "closed", "fruit"),
             (np.zeros(3, np.float32), None, "centre", "centre")]
    for k in range(4):
        phi = math.radians(45 + 90 * k)
        s0, s1 = 0.02 * PR, SEPAL_LEN * PR
        dx, dz = math.cos(phi), math.sin(phi)
        px, pz = -dz, dx
        rows = []
        for i in range(10):
            u = i / 9
            s = s0 + (s1 - s0) * u
            w = SEPAL_W * PR * math.sin(math.pi * u ** 0.72) ** 0.85
            y = float(solid._top_y(np.array(s))) + 0.035 * PR + 0.1 * PR * u ** 3
            rows.append([(dx * s + px * t * w, y + 0.03 * PR * t * t, dz * s + pz * t * w)
                         for t in (-1, -0.5, 0, 0.5, 1)])
        leaf = solid.grid_tris(np.array(rows, np.float32))
        parts.append((leaf, np.tile(green, (len(leaf), 1)), None, ("leaf", k)))
    y0 = float(solid._top_y(np.array(0.0)))
    ring = np.linspace(0, 2 * math.pi, 17)
    ys = np.linspace(y0 - 0.03 * PR, y0 + 0.2 * PR, 4)
    S = np.stack([np.stack([0.08 * PR * np.cos(ring), np.full_like(ring, y),
                            0.08 * PR * np.sin(ring)], -1) for y in ys]).astype(np.float32)
    stem = solid.orient(solid.grid_tris(S), np.array((0, y0, 0), np.float32))
    parts.append((stem, np.tile(green, (len(stem), 1)), "closed", "stem"))
    return parts


def camera(V):
    """Looked at from the front, ELEV from above."""
    x, y, z = V[..., 0], V[..., 1], V[..., 2]
    return np.stack([x, y * math.cos(ELEV) - z * math.sin(ELEV),
                     y * math.sin(ELEV) + z * math.cos(ELEV)], -1)


def turned(parts, a):
    return solid.place(parts, lambda V: camera(solid.yaw_about_y(V, a)))


def extent(parts):
    pts = np.concatenate([t.reshape(-1, 3) for t, _, kind, _ in parts if kind != "centre"])
    return pts[:, 1].min(), pts[:, 1].max()


def squares(parts, unit, cy, n):
    """{(col, row): color} of one frame on an n x n grid, unit units a square, the axis on the
    line between the middle two columns, cy the grid's middle."""
    saved = solid.AMB_KAM
    solid.AMB_KAM = 1.0            # unlit: the colors as they are
    try:
        cov, rgb = solid.cells(parts, (0.0, cy), unit, n=n, sup=8)
    finally:
        solid.AMB_KAM = saved
    out = {}
    for r in range(n):
        for c in range(n):
            if cov[r, c] < NEED:
                continue
            red, green = rgb[r, c, 0], rgb[r, c, 1]
            share = green / max(red + green, 1e-6)
            out[(c, r)] = GREEN if cov[r, c] * share >= CALYX else ORANGE
    return out


def dot_paths(placed):
    """{color: path d} of {(col, row): color}, a dot in each square, orange then green."""
    rad = DOT / 2
    paths = {ORANGE: [], GREEN: []}
    for (c, r), col in sorted(placed.items(), key=lambda kv: (kv[0][1], kv[0][0])):
        x, y = c + 0.5, r + 0.5
        paths[col].append(
            f"M{x - rad:g} {y:g}a{rad:g} {rad:g} 0 1 0 {2 * rad:g} 0a{rad:g} {rad:g} 0 1 0 {-2 * rad:g} 0Z")
    return {col: "".join(ds) for col, ds in paths.items()}


def main():
    np.seterr(all="ignore")        # (numpy's matmul warns of nothing on some Macs)
    base = persimmon()
    angles = [REST + 0.5 * math.pi * k / FRAMES for k in range(FRAMES)]
    views = [turned(base, a) for a in angles]
    lo = min(extent(v)[0] for v in views)
    hi = max(extent(v)[1] for v in views)
    cy = (lo + hi) / 2
    n = 2 * ROWS + 4               # even, so the axis falls between the middle two columns
    # the unit that draws it ROWS tall, all frames together
    unit, frames = (hi - lo) / ROWS, None
    for _ in range(40):
        frames = [squares(v, unit, cy, n) for v in views]
        rows = {r for f in frames for _, r in f}
        got = max(rows) - min(rows) + 1
        if got == ROWS:
            break
        unit *= got / ROWS * (1.0 + (0.01 if got > ROWS else -0.01))
    else:
        sys.exit(f"no unit draws it {ROWS} rows tall")
    cols = {c for f in frames for c, _ in f}
    rows = {r for f in frames for _, r in f}
    c0, r0 = min(cols), min(rows)
    width, height = max(cols) - c0 + 1, max(rows) - r0 + 1
    frames = [{(c - c0, r - r0): col for (c, r), col in f.items()} for f in frames]

    paths = dot_paths(frames[0])
    body = "".join(f'<path fill="{col}" d="{d}"/>' for col, d in paths.items())
    svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} {height}">{body}</svg>\n'
    with open(OUT, "w", encoding="utf-8") as f:
        f.write(svg)
    print(f"{os.path.relpath(OUT, ROOT)}: {width} x {height} squares, unit {unit:.3f}, "
          f"{len(frames[0])} dots, {len(svg) // 1024} KB")
    data = {"fps": FPS, "frames": []}
    for k, f in enumerate(frames):
        p = dot_paths(f)
        data["frames"].append([p[ORANGE], p[GREEN]])
        print(f"  frame {k}: {sum(1 for v in f.values() if v == ORANGE):3d} orange, "
              f"{sum(1 for v in f.values() if v == GREEN):2d} green")
    text = json.dumps(data, separators=(",", ":"))
    with open(OUT_FLAP, "w", encoding="utf-8") as f:
        f.write(text + "\n")
    print(f"{os.path.relpath(OUT_FLAP, ROOT)}: {FRAMES} frames at {FPS} fps, {len(text) // 1024} KB")

    if "--preview" in sys.argv:
        from PIL import Image, ImageDraw
        out = sys.argv[sys.argv.index("--preview") + 1]
        os.makedirs(out, exist_ok=True)
        s = 24
        imgs = []
        for k, f in enumerate(frames):
            im = Image.new("RGB", ((width + 2) * s, (height + 2) * s), "white")
            d = ImageDraw.Draw(im)
            for (c, r), col in f.items():
                x, y = (c + 1.5) * s, (r + 1.5) * s
                rr = DOT * s / 2
                d.ellipse((x - rr, y - rr, x + rr, y + rr), fill=col)
            im.save(os.path.join(out, f"frame-{k}.png"))
            imgs.append(im)
        imgs[0].save(os.path.join(out, "turn.gif"), save_all=True, append_images=imgs[1:] * 1,
                     duration=1000 // FPS, loop=0)
        sheet = Image.new("RGB", (imgs[0].width * len(imgs), imgs[0].height), "white")
        for k, im in enumerate(imgs):
            sheet.paste(im, (k * im.width, 0))
        sheet.save(os.path.join(out, "sheet.png"))


if __name__ == "__main__":
    main()
