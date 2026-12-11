"""The magpie pecking: the header's logo, hovered, pecks twice and stands up again (the user's
pick on 2026-12-11, of three drawn that day: a peck, a look back over the shoulder, a flick of
the tail). Its three parts as magpie.py draws them (head and beak, back and tail, breast), the
body turned forward about its feet, so the tail lifts as the head goes down, and the head turned
further down on its own; every frame joined and rounded as the logo is, so each one is the logo
in another pose. Writes assets/logo/magpie-peck.json: {"fps", "frames": [path d, ...]}, the
frames between rest and rest, in the logo's own units (its viewBox as magpie.svg's); main.js
plays them on the header's logo (Header: the logo, in style.css).

    python3 tools/logo/peck.py          (needs shapely, as magpie.py)
"""
import json, math, os, re
from shapely.geometry import Polygon, Point
from shapely.ops import unary_union
from shapely import affinity

from magpie import ROOT, Q, CLOSE, SOFTEN, SIMPLIFY, bez, chain, between, close, soften, d_of, magpie

OUT = os.path.join(ROOT, "assets", "logo", "magpie-peck.json")
FPS = 60
HEAD = (70.0, 23.0)   # the head's middle (magpie.py's)
FEET = (30.0, 68.0)   # what the body turns about, under the belly


def rot(p, c, deg):
    """p turned about c, + clockwise on the page (y down)."""
    a = math.radians(deg)
    x, y = p[0] - c[0], p[1] - c[1]
    return (c[0] + x * math.cos(a) - y * math.sin(a), c[1] + x * math.sin(a) + y * math.cos(a))


def bird(body=0.0, dx=0.0, dy=0.0, pitch=0.0):
    """The magpie, its body turned body° forward about its feet, its head moved (dx, dy) and
    turned pitch° further down: magpie.py's shapes, with the points fixed to the head (the beak,
    the crown the back leaves from, the throat the breast leaves from) moving with it."""
    h = (HEAD[0] + dx, HEAD[1] + dy)

    def on_head(x, y):  # a point on the head, given where it is in the logo
        return rot((x + dx, y + dy), h, pitch)

    head = Point(h).buffer(9, quad_segs=Q).union(
        Polygon([on_head(74, 15.2), on_head(92, 24), on_head(75, 30.6)])).convex_hull
    def shift(x, y, k, p, p_rest):  # a handle moved k of how far its curve's start moved
        return (x + (p[0] - p_rest[0]) * k, y + (p[1] - p_rest[1]) * k)

    # the curves leaving the head start where it took them; their first handles go half (the
    # back's) or 0.4 (the breast's) as far
    crown = on_head(70, 14.2)
    back = between(chain((crown, shift(50, 13.6, 0.5, crown, (70, 14.2)), (29, 37), (20.5, 64)),
                         ((20.5, 64), (16.2, 78), (7, 94), (-3, 105))),
                   chain((crown, shift(52, 30, 0.5, crown, (70, 14.2)), (41, 48.5), (30.5, 62.5)),
                         ((30.5, 62.5), (20.4, 77), (9, 93), (-3, 105))))
    throat = on_head(74, 27)
    breast = between(bez(throat, shift(81, 52, 0.4, throat, (74, 27)), (57, 73.5), (25.5, 67.5)),
                     bez(throat, shift(71.5, 47, 0.4, throat, (74, 27)), (52, 64), (25.5, 67.5)))
    g = soften(close(unary_union([head, back, breast]), CLOSE), SOFTEN)
    # shapely turns + counter-clockwise with y up, so + is clockwise here: forward, head down
    return affinity.rotate(g, body, origin=FEET).simplify(SIMPLIFY)


def ease_in(t): return t * t
def ease_out(t): return 1 - (1 - t) ** 3
def ease_in_out(t): return 0.5 - 0.5 * math.cos(math.pi * t)

DOWN = dict(body=17, dx=2.5, dy=1.5, pitch=26)   # the beak at the ground
REST = dict(body=0, dx=0, dy=0, pitch=0)
# (ms, pose, easing into it): down fast, a touch of give, half up, down again, then up a
# little past standing, and settled
KEYS = [
    (0, REST, None),
    (110, DOWN, ease_in),
    (150, dict(body=15, dx=2, dy=1, pitch=22), ease_out),
    (230, dict(body=5, dx=0, dy=0, pitch=6), ease_out),
    (320, DOWN, ease_in),
    (370, dict(body=15, dx=2, dy=1, pitch=22), ease_out),
    (560, dict(body=-2.5, dx=0, dy=0, pitch=-4), ease_out),
    (760, REST, ease_in_out),
]


def at(ms):
    for (t0, p0, _), (t1, p1, ease) in zip(KEYS, KEYS[1:]):
        if ms <= t1:
            u = ease((ms - t0) / (t1 - t0))
            return {k: p0[k] + (p1[k] - p0[k]) * u for k in p0}
    return KEYS[-1][1]


def short(d):
    """A path's numbers to one decimal (a tenth of a unit: under 0.05px at the header's 40px,
    0.2px at the footer's 192px), to keep the file small."""
    return re.sub(r"-?\d+\.\d+", lambda m: f"{float(m.group()):.1f}", d)


if __name__ == "__main__":
    # at rest it is the logo, point for point
    assert d_of(bird()) == d_of(magpie()), "peck.py's bird() at rest isn't magpie.py's magpie()"
    end = KEYS[-1][0]
    frames = [short(d_of(bird(**at(i * 1000 / FPS)))) for i in range(1, round(end * FPS / 1000))]
    text = json.dumps({"fps": FPS, "frames": frames}, separators=(",", ":"))
    with open(OUT, "w") as f:
        f.write(text + "\n")
    print(f"{os.path.relpath(OUT, ROOT)}: {len(frames)} frames, {len(text) // 1024} KB")
