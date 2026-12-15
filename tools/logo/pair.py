"""The magpie and the persimmon, side by side, for the footer (since 2026-12-13, the user's pick:
the footer as it was, with these two in the large dot magpie's place, "이 이미지를 활용한 건
귀여워", then "2"; then, of cleaner drafts after "여전히 좀 지저분해보이는데", "2번": the same
two on a grid twice as coarse, every dot one size).

About's two figures, as its story draws them (assets/about/*.json, tools/about/figures.py and
flap.py --pied): the magpie in its own black and white, its wings up (its frame 1, the one About
shows still), flying right at the persimmon, orange with its dark green calyx. Not as About's
halftone, though: at the footer's size its dots of every size read as specks round the edges
and over the persimmon's light side. So each figure is taken onto a grid K times as coarse, a
square there holding a dot where the figure covers NEED of it (the magpie's dots counted by
their size, its level / 9; the persimmon's each counting whole), in the color most of its dots
are, and every dot is one size, DOT of a square, as the logo's. The two side by side on one
grid, their feet level, GAP squares between the magpie's beak and the persimmon.

Writes assets/logo/magpie-persimmon.svg, one path per color, in squares (viewBox 0 0 56 18).
With --magpie, the magpie alone (the user, the same evening: "감 없이 까치만 넣어줘"), its
dots as in the pair: assets/logo/magpie-footer.svg (viewBox 0 0 29 17), the one in the footer
now. build.py's footer_logo puts it in the footer (FOOTER_PAIR).

With --magpie it also writes the magpie's wingbeat, flying in place, for while the pointer is
on the footer (since 2026-12-14, the user's ask: "Footer 에 있는 까치, Footer 섹션에 커서를
올리면 나는 에니메이션을 보여줘"): About's twelve frames, each onto the same coarse grid as the
still one (squares counted from the still frame's corner, so the bird doesn't shift as it beats)
and drawn as it is, at About's 15 fps, from the still frame round to it again. Its lowered wing
reaches 9 rows under the body, more than the footer has under the bird, so the body heaves up
on the downstroke, as a bird's does: HEAVE rows at the bottom of the beat, none with the wings
up, a cosine between; the wing's tip then 3 rows under the still bird's box at most, clear of
the window's foot. assets/logo/magpie-footer-flap.json, {"fps", "frames": [[ink d, light d],
...]}, the paths in the svg's order; build.py inlines the svg with it as data-flap and main.js
plays it.

    python3 tools/logo/pair.py [--magpie]
"""
import json
import math
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
MAGPIE = os.path.join(ROOT, "assets/about/magpie-pied.json")
PERSIMMON = os.path.join(ROOT, "assets/about/persimmon-dots.json")
OUT = os.path.join(ROOT, "assets/logo/magpie-persimmon.svg")
OUT_MAGPIE = os.path.join(ROOT, "assets/logo/magpie-footer.svg")
OUT_FLAP = os.path.join(ROOT, "assets/logo/magpie-footer-flap.json")

FRAME = 1        # the magpie's wings up, as About shows it still
K = 2            # the grid this many times coarser than About's
NEED = {"magpie": 0.45, "persimmon": 0.5}   # how much of a square a figure covers for a dot
DOT = 0.88       # every dot this much of a square wide: the header logo's (0.8 until 2026-12-15,
                 # the big logo cut's; since then the site's one dot, style.css's --logo-dot)
GAP = 5          # squares between the magpie's beak and the persimmon
INK, LIGHT = "#161616", "#bdbcb7"   # the magpie's black and white feathers (About's)
HEAVE = 6        # rows the body rises at the bottom of the wingbeat (the flap file's)


def trimmed(cells):
    """{(col, row): value} moved to start at 0, 0, and its box's width and height."""
    c0 = min(c for c, _ in cells)
    r0 = min(r for _, r in cells)
    moved = {(c - c0, r - r0): v for (c, r), v in cells.items()}
    return moved, max(c for c, _ in moved) + 1, max(r for _, r in moved) + 1


def coarse(cells, need):
    """cells {(col, row): (size, color)} on a grid K times coarser: {(col, row): color} where
    they cover need of a square, by size."""
    cells, w, h = trimmed(cells)
    out = {}
    for col in range(math.ceil(w / K)):
        for row in range(math.ceil(h / K)):
            got, colors = 0.0, {}
            for c in range(col * K, (col + 1) * K):
                for r in range(row * K, (row + 1) * K):
                    if (c, r) in cells:
                        size, color = cells[(c, r)]
                        got += size
                        colors[color] = colors.get(color, 0) + 1
            if got / (K * K) >= need:
                out[(col, row)] = max(colors, key=colors.get)
    return trimmed(out)


def bird_cells(m, i):
    """About's magpie, frame i: {(col, row): (size, color)}."""
    frame, white = m["frames"][i], m["white"][i]
    return {(j % m["cols"], j // m["cols"]): ((ord(ch) - 48) / 9, LIGHT if white[j] == "1" else INK)
            for j, ch in enumerate(frame) if ch != "0"}


def coarse_from(cells, c0, r0, need):
    """coarse, its squares counted from (c0, r0) and not trimmed: {(col, row): color}, col and
    row below 0 where cells are left of or over that corner."""
    blocks = {}
    for (c, r), v in cells.items():
        blocks.setdefault(((c - c0) // K, (r - r0) // K), []).append(v)
    out = {}
    for key, got in blocks.items():
        if sum(size for size, _ in got) / (K * K) >= need:
            colors = {}
            for _, color in got:
                colors[color] = colors.get(color, 0) + 1
            out[key] = max(colors, key=colors.get)
    return out


def dot_paths(placed, order, dy=0.0):
    """{color: path d} of [(col, row, color)], a dot in each square, dy rows up, one entry per
    color in order (an empty d for a color a frame hasn't)."""
    rad = DOT / 2
    paths = {col: [] for col in order}
    for c, r, col in placed:
        x, y = c + 0.5, round(r + 0.5 - dy, 2)
        paths[col].append(
            f"M{x - rad:g} {y:g}a{rad:g} {rad:g} 0 1 0 {2 * rad:g} 0a{rad:g} {rad:g} 0 1 0 {-2 * rad:g} 0Z")
    return {col: "".join(ds) for col, ds in paths.items()}


def flap(m):
    """The wingbeat as the flap file holds it, from the still frame (FRAME) round to it again,
    each frame on the still one's grid, the body heaved up on the downstroke."""
    rest = bird_cells(m, FRAME)
    c0 = min(c for c, _ in rest)
    r0 = min(r for _, r in rest)
    still = coarse_from(rest, c0, r0, NEED["magpie"])
    mc = min(c for c, _ in still)
    mr = min(r for _, r in still)
    n = len(m["frames"])
    frames = []
    for k in range(n):
        i = (FRAME + k) % n
        dots = coarse_from(bird_cells(m, i), c0, r0, NEED["magpie"])
        heave = HEAVE * (1 - math.cos(2 * math.pi * k / n)) / 2
        paths = dot_paths([(c - mc, r - mr, col) for (c, r), col in dots.items()], (INK, LIGHT), heave)
        frames.append([paths[INK], paths[LIGHT]])
        low = max(r - mr for _, r in dots) - heave
        print(f"  frame {i:2d}: {len(dots):3d} dots, {heave:4.2f} rows up, its foot row {low:5.2f}")
    return frames


def main():
    with open(MAGPIE, encoding="utf-8") as f:
        m = json.load(f)
    with open(PERSIMMON, encoding="utf-8") as f:
        p = json.load(f)
    bird = bird_cells(m, FRAME)
    fruit = {(c, r): (1.0, f"#{hexa}") for c, r, _, hexa in p["cells"]}
    bird, bw, bh = coarse(bird, NEED["magpie"])
    fruit, fw, fh = coarse(fruit, NEED["persimmon"])

    alone = "--magpie" in sys.argv[1:]
    if alone:
        width, height, out = bw, bh, OUT_MAGPIE
        placed = [(c, r, col) for (c, r), col in bird.items()]
    else:
        width, height, out = bw + GAP + fw, max(bh, fh), OUT
        placed = ([(c, r + height - bh, col) for (c, r), col in bird.items()]
                  + [(c + bw + GAP, r + height - fh, col) for (c, r), col in fruit.items()])

    order = [INK, LIGHT] + [col for _, _, col in placed if col not in (INK, LIGHT)]
    paths = dot_paths(placed, list(dict.fromkeys(order)))
    body = "".join(f'<path fill="{col}" d="{d}"/>' for col, d in paths.items() if d)
    svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} {height}">{body}</svg>\n'
    with open(out, "w", encoding="utf-8") as f:
        f.write(svg)
    print(f"{os.path.relpath(out, ROOT)}: {width} x {height} squares "
          f"(magpie {bw} x {bh}, persimmon {fw} x {fh}), {len(placed)} dots, {len(svg) // 1024} KB")
    if alone:
        frames = flap(m)
        data = json.dumps({"fps": m["fps"], "frames": frames}, separators=(",", ":"))
        with open(OUT_FLAP, "w", encoding="utf-8") as f:
            f.write(data + "\n")
        print(f"{os.path.relpath(OUT_FLAP, ROOT)}: {len(frames)} frames at {m['fps']} fps, "
              f"{len(data) // 1024} KB")


if __name__ == "__main__":
    main()
