"""The tab and home-screen icons, from the magpie in dots (the user's ask of 2026-12-13: "favicon 도
새로 바뀐 로고를 활용해 리디자인해줘"; of three drafts they took the whole bird on an ink square,
then "다크할땐 1번, 밝을땐 2번": paper dots on ink when the browser is dark, ink dots on white
paper when it is light).

The header's cut (20 by 9 dots) shrinks to a thin streak in a 16px tab, so the tab has its own,
coarser cut, "tab" in magpie-dots.json (14 by 8 dots, the same raised wing, long tail and body),
on a 16-dot square. The home screen is large enough for the footer's cut ("big", 28 by 12) on a
32-dot square. Writes, into assets/icons/ (the names base.html links to):
  favicon.svg            the tab cut; white square + ink dots, swapped under prefers-color-scheme:
                         dark (browsers that read SVG icons: Chrome, Edge, Firefox)
  favicon-32.png         the tab cut, paper dots on ink, for browsers that don't
  apple-touch-icon.png   180 by 180, the big cut, paper dots on ink, opaque

    python3 tools/logo/favicon.py
"""
import json, os
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
OUT = os.path.join(ROOT, "assets", "icons")
INK, PAPER = "#161616", "#ffffff"
SS = 16  # supersampling for the PNGs


def dots(rows, grid):
    """(cx, cy) of every dot, in cells of a grid-by-grid square, the drawing centered in it."""
    h, w = len(rows), max(len(r) for r in rows)
    ox, oy = (grid - w) / 2, (grid - h) / 2
    return [(ox + x + .5, oy + y + .5) for y, row in enumerate(rows)
            for x, ch in enumerate(row) if ch == "#"]


def svg(rows, grid, dot):
    r = dot / 2
    d = "".join(f"M{cx - r:g} {cy:g}a{r:g} {r:g} 0 1 0 {2 * r:g} 0a{r:g} {r:g} 0 1 0 {-2 * r:g} 0Z"
                for cx, cy in dots(rows, grid))
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {grid} {grid}"><style>'
            f'rect{{fill:{PAPER}}}path{{fill:{INK}}}@media (prefers-color-scheme:dark){{'
            f'rect{{fill:{INK}}}path{{fill:{PAPER}}}}}</style>'
            f'<rect width="{grid}" height="{grid}"/><path d="{d}"/></svg>\n')


def png(rows, grid, dot, px, path):
    big = px * SS
    cell = big / grid
    im = Image.new("RGB", (big, big), INK)
    draw = ImageDraw.Draw(im)
    r = dot / 2 * cell
    for cx, cy in dots(rows, grid):
        draw.ellipse((cx * cell - r, cy * cell - r, cx * cell + r, cy * cell + r), fill=PAPER)
    im.resize((px, px), Image.LANCZOS).save(path, optimize=True)


def main():
    data = json.load(open(os.path.join(HERE, "magpie-dots.json")))
    tab, big = data["tab"]["up"], data["big"]["up"][:12]
    with open(os.path.join(OUT, "favicon.svg"), "w") as f:
        f.write(svg(tab, 16, .88))
    png(tab, 16, .88, 32, os.path.join(OUT, "favicon-32.png"))
    png(big, 32, .8, 180, os.path.join(OUT, "apple-touch-icon.png"))
    for name in ("favicon.svg", "favicon-32.png", "apple-touch-icon.png"):
        print(name, os.path.getsize(os.path.join(OUT, name)), "bytes")


if __name__ == "__main__":
    main()
