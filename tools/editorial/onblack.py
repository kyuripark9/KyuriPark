"""A poster loop played inside its still on black (tools/editorial/stills.py's editorial-N-still.jpg):
each frame is that still, plus how the loop's frame differs from the finished poster, brought to
the poster's size and place there and shaded with the same faint unevenness of the paper. So the
loop's finished frames are the still itself, pixel for pixel (2026-12-11, the user's ask, of the
Editorial page's posters on black: "여섯 번째 이미지를 세 번째 이미지로 옮겨줘. 이 검은 화면에
있는 포스터로 넣어 주고 대신 애니메이션은 유지해주고", and the 節度 poster's flicker on its own
still too).

Used by jerk.py and jeoldo.py with --onblack=STILL.jpg,SHOT (SHOT: the still's place in
stills.STILLS, 0 for 節度, 2 for the yellow Just Jerk).
"""
import math
import os
import sys

import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import stills  # noqa: E402


def placer(still_path, shot):
    """A function taking a loop frame's difference from the finished poster (any size, 0-255,
    float) to the frame on black (stills.W x stills.H, uint8)."""
    base = np.asarray(Image.open(still_path).convert("RGB"), np.float32)
    assert base.shape[:2] == (stills.H, stills.W), f"{still_path} should be {stills.W} x {stills.H}"
    pw = round(stills.W * stills.SIZE)
    ph = round(pw * math.sqrt(2))
    x0, y0 = round((stills.W - pw) / 2), round(stills.H * stills.MID_Y - ph / 2)
    # (the paper's faint unevenness, as stills.still makes it)
    v, u = np.mgrid[0:ph, 0:pw].astype(np.float32)
    phase = 1.7 * shot + 0.4
    shade = 1 + stills.WAVE * (np.sin(2 * np.pi * 1.3 * u / pw + phase)
                               + 0.6 * np.sin(2 * np.pi * 0.9 * v / ph + 2 * phase))

    def fit(x):
        x = np.asarray(x, np.float32)             # ("F" images are float32)
        if x.ndim == 2:
            return np.asarray(Image.fromarray(np.ascontiguousarray(x), "F").resize((pw, ph), Image.LANCZOS))
        return np.stack([fit(x[..., i]) for i in range(x.shape[2])], -1)

    def place(light=None, rest=None, shown=None):
        """The frame on black: where the poster has come (shown, its share of each pixel), the
        still itself; elsewhere what is there instead (rest, already weighted by what has not
        come); and light added over all (the neon's flicker)."""
        out = base.copy()
        region = out[y0:y0 + ph, x0:x0 + pw]
        if shown is not None:
            a = np.clip(fit(shown), 0, 1)[..., None]
            region[:] = region * a + fit(rest) * shade[..., None]
        if light is not None and np.any(light):
            region += fit(light) * shade[..., None]
        return np.clip(out, 0, 255).round().astype(np.uint8)

    return place, (stills.W, stills.H)
