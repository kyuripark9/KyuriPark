"""The watch's picture, from room.py's render to the page's: the watch hardly seen, so its screen is what one
looks at, and on its glass two short, thin, bright lights, at the upper left corner and, less, the lower right
(the user, 2026-12-24).   python3 watch_tone.py RENDER.png OUT.webp"""
import sys

import numpy as np
from PIL import Image

a = np.asarray(Image.open(sys.argv[1]).convert("RGB")).astype(np.float32) / 255
h, w = a.shape[:2]
u = .62 * w / 2  # room.py's unit: the case, 2 wide, is .62 of the picture
y, x = np.mgrid[0:h, 0:w].astype(np.float32) + .5
x, y = x - w / 2, y - h / 2
# how far each point is from the glass's edge (inside it, less than nothing), and which way the edge faces there
hw, hh, r = .915 * u, 1.095 * u, .55 * u
qx, qy = np.abs(x) - (hw - r), np.abs(y) - (hh - r)
d = np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) + np.minimum(np.maximum(qx, qy), 0) - r
nx, ny = np.maximum(qx, 0) * np.sign(x), np.maximum(qy, 0) * np.sign(y)
n = np.maximum(np.hypot(nx, ny), 1e-6)
nx, ny = nx / n, ny / n

out = .32 * a ** 1.35
near = np.exp(-((d + .02 * u) / (.035 * u)) ** 2)[..., None]
out *= 1 - .75 * near  # the render's own long, even lines on the glass go
k = w / 1360
line = np.exp(-((d + 9 * k) / (3.0 * k)) ** 2) + .10 * np.exp(-((d + 13 * k) / (9 * k)) ** 2)
for (lx, ly), strength, tight in (((-.66, -.75), 1.25, 10), ((.66, .75), .9, 13)):
    out += (line * strength * np.maximum(nx * lx + ny * ly, 0) ** tight)[..., None] * np.array((1, .985, .96), np.float32)
# the band's two long edges, only just seen: a thin, soft light along each, going out with the band (the user, 2026-12-24)
EDGE = .055
z = np.abs(y) / u
i = np.arcsin(np.clip((z - 1) / 1.75, 0, 1)) / (np.pi * .56) * 48  # room.py's band: where along it, and how wide there
edge = (.806 - .13 * np.minimum(1, i / 22) ** .7) * u
s = lambda v: np.clip(v, 0, 1) ** 2 * (3 - 2 * np.clip(v, 0, 1))
fade = s((d / u - .13) / .12) * (1 - s((z - 1.35) / 1.25))
out += (EDGE * np.exp(-((edge - np.abs(x) - 6 * k) / (4 * k)) ** 2) * fade)[..., None] * np.array((1, .985, .96), np.float32)
Image.fromarray((np.clip(out, 0, 1) * 255 + .5).astype(np.uint8)).save(sys.argv[2], "WEBP", quality=95, method=6)
