"""The magpie in dots, the site's mark since 2026-12-12 (the user's ask, of a preview that night:
"로고 이렇게"): the magpie of the waiting screen (tools/magpie-flight/flap.py) set on a grid of
round dots, side on, facing right, its wings up, the tail a long row of single dots.

Two cuts, as the suns had: big (28 by 12 dots) for the footer and behind About's Q&A, and small
(20 by 9 dots) for the header, fewer dots, each larger, so they stay dots at 24 to 30px tall.
Each has a wingbeat of six frames (up, half, level, down, fold, rise) at 12 fps, played while
the pointer is on it (main.js); the body lifted by the downstroke, half a row on the frames
either side of it, a whole row at its foot.

The dots are drawn by hand in magpie-dots.json, beside this file, one string a row, # a dot.
This writes, into assets/logo/:
  magpie-dots.svg, magpie-dots-small.svg      the still mark (wings up), one path, #161616
  magpie-dots-flap.json, magpie-dots-small-flap.json   {"fps", "frames": [path d, ...]}
build.py's read_mark inlines the svg in the text color and gives the flap file as data-flap.

Each svg's box is as tall as the still mark, 12 rows (9 small), but set a row lower, centered on
the whole wingbeat: the raised wing sticks a row out over its top, the lowered one a row out
under its foot, the same, so inside the header both stay clear of its lines (the svg's overflow
is visible).

    python3 tools/logo/dots.py
"""
import json, os

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
OUT = os.path.join(ROOT, "assets", "logo")
FPS = 12
BOB = {"level": -0.5, "down": -1.0, "fold": -0.5}  # rows up, the downstroke lifting the body
CUTS = {  # name: (file stem, dot's width in cells, the svg's box)
    "big": ("magpie-dots", 0.8, "0 1 28 12"),
    "small": ("magpie-dots-small", 0.88, "0 1 20 9"),
}


def path(rows, dot, dy=0.0):
    """One path of round dots, a cell each, the dot `dot` of a cell wide."""
    r = dot / 2
    out = []
    for y, row in enumerate(rows):
        for x, ch in enumerate(row):
            if ch == "#":
                cx, cy = x + 0.5, y + 0.5 + dy
                out.append(f"M{cx - r:g} {cy:g}a{r:g} {r:g} 0 1 0 {2 * r:g} 0"
                           f"a{r:g} {r:g} 0 1 0 {-2 * r:g} 0Z")
    return "".join(out)


def main():
    data = json.load(open(os.path.join(HERE, "magpie-dots.json")))
    order = data["order"]
    for cut, (stem, dot, box) in CUTS.items():
        frames = [path(data[cut][k], dot, BOB.get(k, 0)) for k in order]
        with open(os.path.join(OUT, f"{stem}.svg"), "w") as f:
            f.write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{box}" fill="#161616">'
                    f'<path d="{frames[0]}"/></svg>\n')
        with open(os.path.join(OUT, f"{stem}-flap.json"), "w") as f:
            json.dump({"fps": FPS, "frames": frames}, f, separators=(",", ":"))
            f.write("\n")
        print(f"{stem}: {sum(r.count('#') for r in data[cut][order[0]])} dots still, "
              f"{len(frames)} frames")


if __name__ == "__main__":
    main()
