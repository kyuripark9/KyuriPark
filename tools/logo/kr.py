"""The site's logo, Kr (since 2026-12-11, the user's pick of four ways to redraw it: "Kr" in
Amibes Display, the font they made with TypeLab, as it sits still; hovered, its r winding out
into "Krrrr", narrower and narrower, as the opening's Krrrrrr does).

Writes assets/logo/kr.svg from the font's own outlines (assets/fonts/amibes-display-400.woff2):
the K and an r drawn after it, closer than the font sets them (the font has no kerning), so
the K's leg and the r's foot meet on the baseline; and, drawn under them, three more r's, each
narrower than the last, waiting behind the first for the header's hover (build.py's read_mark,
style.css's Header: the logo). The viewBox holds the K and the first r only, with room over and
under them, so at the header's --logo-h the K's capital is CAP of the box: the r's past them
reach out of it, over the header.

Needs fontTools and brotli (pip install fonttools brotli). Run from anywhere:
    python3 tools/logo/kr.py
"""
import os

from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
FONT = os.path.join(ROOT, "assets", "fonts", "amibes-display-400.woff2")
OUT = os.path.join(ROOT, "assets", "logo", "kr.svg")

TRACK = -60      # the r this much nearer the K than the font's advance puts it (font units)
GAP = -20        # each r after it this much nearer the one before (the opening's typed r's)
SCALES = (0.78, 0.58, 0.42)  # the r's after the first, each this wide (scaled from its left)
CAP = 0.6        # the K's capital, this much of the box's height


def glyph(font, ch):
    name = font.getBestCmap()[ord(ch)]
    return font.getGlyphSet()[name], font["hmtx"][name][0]


def path(g, x, k=1.0):
    """The glyph as SVG path data, its origin at x, k as wide, y down (the font's is up)."""
    pen = SVGPathPen(None, ntos=lambda v: f"{v:.1f}".rstrip("0").rstrip("."))
    g.draw(TransformPen(pen, (k, 0, 0, -1, x, 0)))
    return pen.getCommands()


def main():
    font = TTFont(FONT)
    K, k_adv = glyph(font, "K")
    R, r_adv = glyph(font, "r")
    kb, rb = BoundsPen(None), BoundsPen(None)
    K.draw(kb)
    R.draw(rb)
    cap = font["OS/2"].sCapHeight

    first = k_adv + TRACK                     # the first r's origin
    more, x = [], first + r_adv + GAP
    for i, s in enumerate(SCALES, 1):
        # Waiting, each r sits on the first r's origin (--back, in the logo's units), narrowed.
        more.append((i, x, s, first - x))
        x += r_adv * s + GAP

    left, right = kb.bounds[0], first + rb.bounds[2]
    reach = more[-1][1] + SCALES[-1] * rb.bounds[2] - right  # the last r's end past the box
    h = cap / CAP
    top = -cap - (h - cap) / 2
    view = f"{left:g} {top:.1f} {right - left:g} {h:.1f}"

    lines = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{view}" fill="#161616">']
    for i, x, s, back in reversed(more):      # under the first r, the furthest lowest
        lines.append(f'  <path class="logo-more" style="--i:{i};--back:{back:.1f}" '
                     f'd="{path(R, x, s)}"/>')
    lines.append(f'  <path d="{path(K, 0)}"/>')
    lines.append(f'  <path d="{path(R, first)}"/>')
    lines.append("</svg>")
    with open(OUT, "w", encoding="utf-8") as f:
        f.write("\n".join(lines) + "\n")
    print(f"wrote {os.path.relpath(OUT, ROOT)}: viewBox {view}, "
          f"r's reach {reach:.0f} units past it")


if __name__ == "__main__":
    main()
