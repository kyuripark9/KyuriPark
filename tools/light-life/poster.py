"""The Light Life poster's light, as numbers (2026-12-23), so its page can draw it at any size and let it
grow (site/src/scripts/bespoke/poster.ts; the user's ask: "화질 좋게 백터화해줘 ... 배경이 살짝식 밝은 범위가
넓어진다거나"). From poster.webp, its words and the scraps at its dark edge taken out: how bright each part is, on
a small smooth grid, and the color each brightness has.

    python3 tools/light-life/poster.py      # prints MAP and RAMP for poster.ts"""
import base64
import os

import numpy as np
from PIL import Image
from scipy import ndimage as nd

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
W, H = 24, 32
a = np.asarray(Image.open(os.path.join(ROOT, "assets/images/light-life/poster.webp")).convert("RGB")).astype(np.float32)
h, w = a.shape[:2]
y, x = np.mgrid[0:h, 0:w].astype(np.float32)
x, y = x / w, y / h
ok = ~((x > .39) & (x < .61) & (y > .445) & (y < .555))          # the words
ok &= ~((x > .77) & (y > .40) & (y < .60) & (a.max(2) < 170))     # the dent beside them
blue = a[..., 2] > a[..., 0] + 6                                  # the blue at its foot and its right edge
t = (a[..., 0] + a[..., 2]) / 510
t[blue | ((x > .86) & (y > .12))] = 0
k = ok.astype(np.float32)
s = 26
t = nd.gaussian_filter(t * k, s, mode="nearest") / np.maximum(nd.gaussian_filter(k, s, mode="nearest"), 1e-3)
rows = np.clip(((np.arange(H) + .5) / H * h).astype(int), 0, h - 1)
cols = np.clip(((np.arange(W) + .5) / W * w).astype(int), 0, w - 1)
g = t[np.ix_(rows, cols)]
# the light's right edge drawn as one smooth line (the dent left a point in it), its dark side quite dark
right = np.clip((np.arange(W) / W - .60) / .15, 0, 1)[None, :]
g = g * (1 - right) + nd.gaussian_filter(g, (2.6, .7), mode="nearest") * right
g = np.where(g < .16, g * np.clip((g - .025) / .135, 0, 1), g)
m = np.clip(g * 255 + .5, 0, 255).astype(np.uint8)
print("MAP =", base64.b64encode(m.tobytes()).decode())
flat, tt = nd.gaussian_filter(a, (4, 4, 0)), t
ramp = []
for c in np.linspace(0, 1, 11):
    q = ok & ~blue & (np.abs(tt - c) < .03)
    ramp.append([round(float(v)) for v in np.median(flat[q], axis=0)] if q.sum() > 200 else None)
print("RAMP =", ramp)
