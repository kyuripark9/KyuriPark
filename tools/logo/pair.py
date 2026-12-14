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

FRAME = 1        # the magpie's wings up, as About shows it still
K = 2            # the grid this many times coarser than About's
NEED = {"magpie": 0.45, "persimmon": 0.5}   # how much of a square a figure covers for a dot
DOT = 0.8        # every dot this much of a square wide (the logo's)
GAP = 5          # squares between the magpie's beak and the persimmon
INK, LIGHT = "#161616", "#bdbcb7"   # the magpie's black and white feathers (About's)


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


def main():
    with open(MAGPIE, encoding="utf-8") as f:
        m = json.load(f)
    with open(PERSIMMON, encoding="utf-8") as f:
        p = json.load(f)
    frame, white = m["frames"][FRAME], m["white"][FRAME]
    bird = {(i % m["cols"], i // m["cols"]): ((ord(ch) - 48) / 9, LIGHT if white[i] == "1" else INK)
            for i, ch in enumerate(frame) if ch != "0"}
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

    rad = DOT / 2
    paths = {}
    for c, r, col in placed:
        x, y = c + 0.5, r + 0.5
        paths.setdefault(col, []).append(
            f"M{x - rad:g} {y:g}a{rad:g} {rad:g} 0 1 0 {2 * rad:g} 0a{rad:g} {rad:g} 0 1 0 {-2 * rad:g} 0Z")
    body = "".join(f'<path fill="{col}" d="{"".join(ds)}"/>' for col, ds in paths.items())
    svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} {height}">{body}</svg>\n'
    with open(out, "w", encoding="utf-8") as f:
        f.write(svg)
    print(f"{os.path.relpath(out, ROOT)}: {width} x {height} squares "
          f"(magpie {bw} x {bh}, persimmon {fw} x {fh}), {len(placed)} dots, {len(svg) // 1024} KB")


if __name__ == "__main__":
    main()
