"""The magpie, the site's mark since 2026-12-11 (the user's pick, of three drawn that day: the
magpie of Kkachiul, their hometown, a village of magpies; the third, the fewest parts).

Two crescents and a drop: the head and beak one drop with a point; the back running on into
the tail as one long stroke, swelling at the shoulder; the breast a crescent under it, the
paper between them the belly. Drawn with shapely (python3 -m pip install shapely), y down,
about 100 high, facing right; writes assets/logo/magpie.svg (one path, fill #161616; build.py
sets currentColor), and, with --sheet DIR, a sheet of it large, in a header and as a favicon.

    python3 tools/logo/magpie.py [--sheet DIR]
"""
import argparse, os
from shapely.geometry import Polygon, Point
from shapely.ops import unary_union

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, "assets", "logo", "magpie.svg")
Q = 48            # arc resolution
CLOSE = 1.6       # concave corners (where the parts meet) rounded by this
SOFTEN = 0.4      # convex corners rounded by this
SIMPLIFY = 0.03   # the outline's points kept to this tolerance


def bez(p0, p1, p2, p3, n=160):
    return [((1 - t) ** 3 * p0[0] + 3 * (1 - t) ** 2 * t * p1[0] + 3 * (1 - t) * t * t * p2[0] + t ** 3 * p3[0],
             (1 - t) ** 3 * p0[1] + 3 * (1 - t) ** 2 * t * p1[1] + 3 * (1 - t) * t * t * p2[1] + t ** 3 * p3[1])
            for t in (i / n for i in range(n + 1))]


def chain(*segs):
    pts = []
    for s in segs:
        b = bez(*s)
        pts += b if not pts else b[1:]
    return pts


def between(a, b):
    """The shape between two curves that start and end at the same points: a crescent."""
    return Polygon(a + b[::-1]).buffer(0)


def close(g, r):
    return g.buffer(r, quad_segs=Q).buffer(-r, quad_segs=Q)


def soften(g, r):
    return g.buffer(-r, quad_segs=Q).buffer(r, quad_segs=Q)


def magpie():
    # the head, a round, and the beak, one drop with a point
    head = Point(70, 23).buffer(9, quad_segs=Q).union(
        Polygon([(74, 15.2), (92, 24), (75, 30.6)])).convex_hull
    # the back and the tail, one stroke: both edges start on the crown, inside the head, the
    # outer leaving it level (on the head's top) so the crown runs on into the back unbroken
    back = between(chain(((70, 14.2), (50, 13.6), (29, 37), (20.5, 64)),
                         ((20.5, 64), (16.2, 78), (7, 94), (-3, 105))),
                   chain(((70, 14.2), (52, 30), (41, 48.5), (30.5, 62.5)),
                         ((30.5, 62.5), (20.4, 77), (9, 93), (-3, 105))))
    # the breast, from under the beak (inside the head) round to its tip, which ends inside
    # the back's stroke so the two join without a spur
    breast = between(bez((74, 27), (81, 52), (57, 73.5), (25.5, 67.5)),
                     bez((74, 27), (71.5, 47), (52, 64), (25.5, 67.5)))
    g = soften(close(unary_union([head, back, breast]), CLOSE), SOFTEN)
    return g.simplify(SIMPLIFY)


def d_of(g):
    polys = [g] if g.geom_type == "Polygon" else list(g.geoms)
    out = []
    for p in polys:
        for ring in [p.exterior, *p.interiors]:
            c = list(ring.coords)[:-1]
            out.append("M" + "L".join(f"{x:.2f} {y:.2f}" for x, y in c) + "Z")
    return "".join(out)


def svg(g, pad=1.0):
    x0, y0, x1, y1 = g.bounds
    vb = f"{x0 - pad:.1f} {y0 - pad:.1f} {x1 - x0 + 2 * pad:.1f} {y1 - y0 + 2 * pad:.1f}"
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}" fill="#161616">'
            f'<path fill-rule="evenodd" d="{d_of(g)}"/></svg>\n')


def sheet(where, text):
    os.makedirs(where, exist_ok=True)
    with open(os.path.join(where, "magpie.svg"), "w") as f:
        f.write(text)
    font = "file://" + os.path.join(ROOT, "assets/fonts/libre-franklin-400.woff2").replace(" ", "%20")
    with open(os.path.join(where, "magpie.html"), "w") as f:
        f.write(f"""<!DOCTYPE html><html><head><meta charset="utf-8"><style>
@font-face {{ font-family: F; src: url("{font}"); }}
body {{ margin: 0; background: #f4f2ec; font: 12px F, sans-serif; color: #161616; }}
.big {{ height: 560px; display: grid; place-items: center; border-bottom: 1px solid #161616; }}
.big img {{ height: 500px; }}
.row {{ display: flex; gap: 40px; align-items: center; padding: 24px 30px; }}
.hdr {{ flex: 1; display: grid; grid-template-columns: auto auto 1fr auto auto; gap: 14px;
  align-items: center; border-block: 1px solid #161616; height: 58px; padding: 0 10px; }}
.hdr img {{ height: 30px; justify-self: center; }}
.fav {{ width: 16px; height: 16px; }} .fav32 {{ width: 32px; height: 32px; }}
.dark {{ background: #161616; padding: 12px; }} .dark img {{ filter: invert(1); height: 60px; }}
</style></head><body><div class="big"><img src="magpie.svg"></div>
<div class="row"><div class="hdr"><span>Work</span><span>Archive</span><img src="magpie.svg">
<span>About</span><span>Résumé</span></div><img class="fav" src="magpie.svg"><img class="fav32"
src="magpie.svg"><div class="dark"><img src="magpie.svg"></div></div></body></html>""")


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--sheet", help="also write a sheet of it (magpie.html) into this folder")
    a = ap.parse_args()
    g = magpie()
    text = svg(g)
    with open(OUT, "w") as f:
        f.write(text)
    n = sum(len(r.coords) for p in ([g] if g.geom_type == "Polygon" else g.geoms)
            for r in [p.exterior, *p.interiors])
    print(f"{os.path.relpath(OUT, ROOT)}: {len(text)} bytes, {n} points, parts {g.geom_type}")
    if a.sheet:
        sheet(a.sheet, text)
