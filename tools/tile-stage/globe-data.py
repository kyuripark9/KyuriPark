"""Writes globe-data.js, what globe.html builds NBCUniversal's tile from: the outlines of the
word's letters, from the site's own face (Source Serif Text 500, assets/fonts), and the land, from
Natural Earth's 1:110m land (public domain), as world-atlas@2.0.2's land-110m.json has it.

    python3 tools/tile-stage/globe-data.py land-110m.json

Needs fontTools, brotli and skia-pathops (python3 -m pip install --user fonttools brotli
skia-pathops) for the font, a WOFF2 whose letters are drawn in overlapping pieces (a serif, a
stroke), joined here into one outline each so they can be cut as solid letters. The land file:
https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/land-110m.json."""
import json
import os
import sys

from fontTools.pens.basePen import BasePen
from fontTools.ttLib import TTFont
from fontTools.ttLib.removeOverlaps import removeOverlaps

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
FONT = os.path.join(ROOT, "assets/fonts/source-serif-text-500.woff2")
WORD = "UNIVERSAL"


class Outline(BasePen):
    """A glyph as a list of commands, M/L/Q/C/Z, in font units."""

    def __init__(self, glyphs):
        super().__init__(glyphs)
        self.cmds = []

    def _moveTo(self, p):
        self.cmds.append(["M", *p])

    def _lineTo(self, p):
        self.cmds.append(["L", *p])

    def _qCurveToOne(self, p1, p2):
        self.cmds.append(["Q", *p1, *p2])

    def _curveToOne(self, p1, p2, p3):
        self.cmds.append(["C", *p1, *p2, *p3])

    def _closePath(self):
        self.cmds.append(["Z"])


def letters():
    font = TTFont(FONT)
    cmap = font.getBestCmap()
    removeOverlaps(font, [cmap[ord(ch)] for ch in set(WORD)])
    glyphs = font.getGlyphSet()
    out = {}
    for ch in sorted(set(WORD)):
        name = cmap[ord(ch)]
        pen = Outline(glyphs)
        glyphs[name].draw(pen)
        cmds = [[c[0], *(round(v, 1) for v in c[1:])] for c in pen.cmds]
        out[ch] = {"advance": glyphs[name].width, "cmds": cmds}
    return {"unitsPerEm": font["head"].unitsPerEm, "capHeight": font["OS/2"].sCapHeight,
            "glyphs": out}


def land(path):
    """The land's rings, [lon, lat] in tenths of a degree, from TopoJSON; Antarctica left out
    (the stand hides the south pole, and its plate would only be a cap)."""
    topo = json.load(open(path))
    (sx, sy), (tx, ty) = topo["transform"]["scale"], topo["transform"]["translate"]
    arcs = []
    for arc in topo["arcs"]:
        x = y = 0
        pts = []
        for dx, dy in arc:
            x, y = x + dx, y + dy
            pts.append((x * sx + tx, y * sy + ty))
        arcs.append(pts)

    def ring(ids):
        pts = []
        for i in ids:
            a = arcs[i] if i >= 0 else arcs[~i][::-1]
            pts.extend(a if not pts else a[1:])
        return pts

    polys = []
    for geom in topo["objects"]["land"]["geometries"]:
        shapes = geom["arcs"] if geom["type"] == "MultiPolygon" else [geom["arcs"]]
        for shape in shapes:
            for ids in shape:
                pts = ring(ids)
                if max(lat for _, lat in pts) < -60:
                    continue
                polys.append([[round(lon * 10), round(lat * 10)] for lon, lat in pts])
    return polys


def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    data = {"word": WORD, "font": letters(), "land": land(sys.argv[1])}
    with open(os.path.join(HERE, "globe-data.js"), "w") as f:
        f.write("/* Written by globe-data.py: the word's letters (Source Serif Text 500) and the "
                "land (Natural Earth 1:110m, public domain). */\n")
        f.write("window.GLOBE_DATA = " + json.dumps(data, separators=(",", ":")) + ";\n")


if __name__ == "__main__":
    main()
