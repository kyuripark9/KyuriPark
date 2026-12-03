"""Lay macOS's own cursor on a TypeLab screen where the pointer rested (2026-12-04, the user's ask: show the tool as it
is in use, the cursor changing over a circle, the points going red). A screenshot never has the pointer in it, so
screens.mjs writes <name>.cursor.json beside <name>.png, the pointer's place in CSS pixels and the cursor TypeLab sets
there (CSS `nwse-resize` on a grid circle's line, `move` on its middle, `default` over a point, `pointer` on a button), and this lays cursor.swift's picture of that
cursor there, its hot spot on the place, the screen being at twice the pixels. The PNG is written over:

    python3 tools/typelab-figures/cursor.py <name>.png <cursors folder>

The arrow's and the hand's pictures have their own shadows; the others get the one the window server gives them (HIServices' info.plist
for each: black at .65, blurred 1.8 pt, 1 pt down), their hot spot in their middle."""
import json
import sys

from PIL import Image, ImageFilter

png, folder = sys.argv[1], sys.argv[2]
at = json.load(open(png[:-4] + ".cursor.json"))
kind = {"move": "move", "nwse-resize": "nwse", "pointer": "hand"}.get(at["cursor"], "arrow")
cur = Image.open(f"{folder}/{kind}.png").convert("RGBA")
# hot spots at twice the pixels: NSCursor.arrow's (4, 4) pt, NSCursor.pointingHand's (13, 8) pt, its fingertip
hot = {"arrow": (8, 8), "hand": (26, 16)}.get(kind, (cur.width / 2, cur.height / 2))
pad = 12
layer = Image.new("RGBA", (cur.width + 2 * pad, cur.height + 2 * pad), (0, 0, 0, 0))
if kind not in ("arrow", "hand"):
    shadow = Image.new("RGBA", cur.size, (0, 0, 0, 0))
    shadow.putalpha(cur.getchannel("A").point(lambda v: int(v * 0.65)))
    layer.alpha_composite(shadow, (pad, pad + 2))
    layer = layer.filter(ImageFilter.GaussianBlur(1.8))
layer.alpha_composite(cur, (pad, pad))
im = Image.open(png).convert("RGBA")
im.alpha_composite(layer, (round(at["x"] * 2 - hot[0] - pad), round(at["y"] * 2 - hot[1] - pad)))
im.convert("RGB").save(png)
print(png, kind, at["x"], at["y"])
