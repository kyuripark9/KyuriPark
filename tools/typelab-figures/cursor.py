"""Lay macOS's own cursor on a TypeLab screen where the pointer rested (2026-12-04, the user's ask: show the tool as it
is in use, the cursor changing over a circle, the points going red). A screenshot never has the pointer in it, so
screens.mjs writes <name>.cursor.json beside <name>.png, the pointer's place in CSS pixels and the cursor TypeLab sets
there (CSS `nwse-resize` on a grid circle's line, `move` on its middle, `default` over a point, `pointer` on a button), and this lays cursor.swift's picture of that
cursor there, its hot spot on the place, the screen being at twice the pixels (or the scale given, the screens' DPR,
as cursor.swift's pictures were made at). The PNG is written over:

    python3 tools/typelab-figures/cursor.py <name>.png <cursors folder> [scale, 2]

The arrow's and the hand's pictures have their own shadows; the others get the one the window server gives them (HIServices' info.plist
for each: black at .65, blurred 1.8 pt, 1 pt down), their hot spot in their middle."""
import json
import sys

from PIL import Image, ImageFilter

png, folder = sys.argv[1], sys.argv[2]
k = float(sys.argv[3]) if len(sys.argv) > 3 else 2.0   # pixels to a point
at = json.load(open(png[:-4] + ".cursor.json"))
kind = {"move": "move", "nwse-resize": "nwse", "pointer": "hand"}.get(at["cursor"], "arrow")
cur = Image.open(f"{folder}/{kind}.png").convert("RGBA")
# hot spots: NSCursor.arrow's (4, 4) pt, NSCursor.pointingHand's (13, 8) pt, its fingertip
hot = {"arrow": (4 * k, 4 * k), "hand": (13 * k, 8 * k)}.get(kind, (cur.width / 2, cur.height / 2))
pad = round(6 * k)
layer = Image.new("RGBA", (cur.width + 2 * pad, cur.height + 2 * pad), (0, 0, 0, 0))
if kind not in ("arrow", "hand"):
    shadow = Image.new("RGBA", cur.size, (0, 0, 0, 0))
    shadow.putalpha(cur.getchannel("A").point(lambda v: int(v * 0.65)))
    layer.alpha_composite(shadow, (pad, pad + round(k)))
    layer = layer.filter(ImageFilter.GaussianBlur(0.9 * k))
layer.alpha_composite(cur, (pad, pad))
im = Image.open(png).convert("RGBA")
im.alpha_composite(layer, (round(at["x"] * k - hot[0] - pad), round(at["y"] * k - hot[1] - pad)))
im.convert("RGB").save(png)
print(png, kind, at["x"], at["y"])
