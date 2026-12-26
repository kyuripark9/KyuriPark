# The pictures Home's sentence moves with (scripts/home/pictures.ts). Run from the repository's root:
#   python3 tools/home/words/moves.py FRAMES
# FRAMES is a folder of stills, 1440 x 2000: lamp-off.png, lamp-amber.png, lamp-up.png are light-life/stage.mp4
# at 3.3, 5.6 and 2.4 s; clack.png is clack/stage.mp4 at 3.8 s.
#   word-kyuri-smile.png          Kyuri's eyes shut in a smile, only the cells round them (over word-kyuri.png)
#   word-light-life-{base,amber,lit,head}.png   the lamp of word-light-life.png taken apart, each on its
#                                 whole canvas: the base unlit with its top, its light coming, its light, the head
#   word-clack.png                its screen as word-clack.mp4 starts and ends (screen.swift)
import json, sys
import numpy as np
from PIL import Image, ImageDraw

A = "assets/images/about/"
F = sys.argv[1].rstrip("/") + "/"

# --- eyes: the same crop as face.py's
C, TOP, END = 6, 13, 160
j = json.load(open("assets/about/kyuri-portrait.json"))
face = Image.open(A + "word-kyuri.png")
xs = [x for row in j["cells"][TOP:END] for x, c in enumerate(row) if c != " "]
ys = [y for y, row in enumerate(j["cells"]) if row.strip() and TOP <= y < END]
x0, y0 = min(xs), min(ys)
assert (max(xs) + 1 - x0, max(ys) + 1 - y0) == (face.width // C, face.height // C)
m = Image.new("RGBA", (face.width // C, face.height // C), (255, 255, 255, 0))
# (and the cells round them, or the open eyes' edges show through once both pictures are made small)
shut = {(x, y): c for x, y, c in j["shut"]}
R = range(-3, 4)
for x, y in {(x + i, y + k) for x, y in shut for i in R for k in R}:
    v = j["inks"].get(shut.get((x, y), j["cells"][y][x]), "#ffffff")
    m.putpixel((x - x0, y - y0), tuple(int(v[i:i + 2], 16) for i in (1, 3, 5)) + (255,))
m.resize(face.size, Image.NEAREST).save(A + "word-kyuri-smile.png", optimize=True)

# --- the lamp. In the film's frames it stands at X, Y, W wide; its head meets its base at SEAM.
X, Y, W, SEAM = 314, 452, 810, 660
whole = Image.open(A + "word-light-life.png").convert("RGBA")
w, h = whole.size
s = w / W
alpha = np.asarray(whole)[..., 3]
foot = np.where(np.arange(h)[:, None] >= SEAM, alpha, 0).astype("uint8")

def frame(name):
    return Image.open(F + name).convert("RGB").resize((w, h), Image.LANCZOS, box=(X, Y, X + W, Y + h / s))

def base(name):
    out = frame(name)
    out.putalpha(Image.fromarray(foot))
    return out

# the base's top, seen while the head is up: its shape as in lamp-up.png, its grays from there
up = np.asarray(frame("lamp-up.png"), float)
left = [(382, 1281), (410, 1256), (450, 1226), (472, 1211), (490, 1206), (507, 1205)]
mid = X + W / 2
shape = [((x - X) * s, (y - Y) * s) for x, y in left + [(2 * mid - x, y) for x, y in left[::-1]]]
Q = 4
mask = Image.new("L", (w * Q, h * Q))
ImageDraw.Draw(mask).polygon([(x * Q, y * Q) for x, y in shape], fill=255)
gray = up[:, 200:260].mean(1)
gray[:618], gray[654:] = gray[618], gray[654]
top = Image.fromarray(np.repeat(gray[:, None], w, 1).round().astype("uint8"))
top.putalpha(mask.resize((w, h), Image.LANCZOS))
top.alpha_composite(base("lamp-off.png"))
top.save(A + "word-light-life-base.png", optimize=True)
base("lamp-amber.png").save(A + "word-light-life-amber.png", optimize=True)
for name, keep in (("lit", foot), ("head", np.where(np.arange(h)[:, None] < SEAM, alpha, 0).astype("uint8"))):
    out = whole.copy()
    out.putalpha(Image.fromarray(keep))
    out.save(A + f"word-light-life-{name}.png", optimize=True)

# --- Clack's screen, over the laptop's own
laptop = Image.open(A + "word-clack.png").convert("RGBA")
shot = Image.open(F + "clack.png").convert("RGB").resize((791, 495), Image.LANCZOS, box=(204, 832, 1260, 1477))
corners = Image.new("L", (791 * 4, 495 * 4))
ImageDraw.Draw(corners).rounded_rectangle((0, 0, 791 * 4 - 1, 495 * 4 - 1), 20, fill=255)
laptop.paste(shot, (105, 18), corners.resize((791, 495), Image.LANCZOS))
laptop.save(A + "word-clack.png", optimize=True)
