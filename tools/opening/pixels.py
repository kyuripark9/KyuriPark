"""The opening's film drawn as pixels (since 2026-12-14): cine.py --web's frames.

The user's ask of 2026-12-14: "about페이지 검은 배경과 화질 수정된 것처럼, 오프닝 에니메이션도
수정해줘": the same fix as About's film (tools/about/film.py, that day: "검은 배경에 지글지글한 효과를
없애줘", and "화질을 높아보이게. 픽셀에니메이션으로. 다만 빛번짐과 빈티지한 느낌은 유지"). The same
figures, light, burst and burn as cine.py's frame(), but
  - at 2.5 times the frame's size, 3600 x 2250, so a Retina window shows the dots in its own
    pixels, not a 1440-wide film blown up;
  - each dot on a whole pixel, 11 px apart (spin.P 4.4 x 2.5), its middle a pixel's middle, all
    drawn alike: no beat across the rows (the 4.4 px grid's moire);
  - the grid held still: no camera push-in (the burst's kick stays, once the dots fly free),
    and one moment a frame, not a half shutter's three blended (the spin's fast part keeps
    video.py's blend of the dots' sizes);
  - the black clean: no grain in it (it boiled in the encode), the cool lift even over the
    whole frame, under the vignette's fall-off; the grain only in the light, finer, and a
    still dither of a fraction of a level against banding in the glow's fall-off;
  - the light as it was: each dot a lamp, the near and wide glow, the rows' streaks, the warm
    halation, the focus pull at the start, the burn to white; the glow a little stronger;
  - no words in the picture (since later that day, the user's ask: "오프닝 페이지의 자막을 about
    페이지의 자막과 사이즈를 맞춰줘"): the page sets them over the film as About's are, in its own
    text, from the times cine.py writes beside the film (assets/images/opening/opening.json).

tools/about/film.py draws About's film with its own copy of this (the same numbers), from
before this was split out; the two should stay alike.
"""
import math

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter

import cine as C
import spin
import video as V

S = 2.5                 # device px a frame px
SS = 2                  # the lamps drawn at twice that, then averaged down: round, clean-edged
WD, HD = int(C.W * S), int(C.H * S)
GLOW = 1.3              # the glow round the dots, of cine.py's: crisp dots show their black
                        # between them, which the old film's softness filled with light
GRAIN = 0.6             # of cine.py's grain, in the light only
GRAIN_GATE = (0.03, 0.12)   # the light's level where the grain starts and is whole


def _shrink(a, k):
    """A (h, w, 3) float image's k x k blocks averaged."""
    h, w = a.shape[0] // k, a.shape[1] // k
    return a[:h * k, :w * k].reshape(h, k, w, k, -1).mean(axis=(1, 3))


def _grow(a, size=(WD, HD)):
    """A float image brought up to size, bilinear, channel by channel (PIL's "F": float32)."""
    return np.stack([np.asarray(Image.fromarray(np.ascontiguousarray(a[..., i], np.float32), "F")
                                .resize(size, Image.BILINEAR)) for i in range(a.shape[-1])], -1)


def _blur(a, sig):
    return np.stack([gaussian_filter(a[..., i], sig) for i in range(a.shape[-1])], -1)


def lit(dots, z):
    """The dots as lamps at S, with the glow and the rows' streaks: cine.lit's light, drawn
    on whole pixels."""
    lamp = Image.new("RGB", (WD * SS, HD * SS))
    flat = Image.new("RGB", (C.W * 2, C.H * 2))     # for the glow only, soft anyway
    dl, df = ImageDraw.Draw(lamp), ImageDraw.Draw(flat)
    bok = np.zeros((HD, WD, 3), np.float32)
    for dot in dots:
        x, y, r, rgb, a = dot[:5]
        blur = dot[5] if len(dot) > 5 else 0.0
        if r <= 0.05 or a <= 0.01:
            continue
        x, y = C.CX + (x - C.CX) * z, C.CY + (y - C.CY) * z + C.OY
        r, blur = r * z, blur * z
        c = np.asarray(rgb, np.float32)
        if blur > 0.8:                              # past the focus: a soft disc (the burst)
            x, y, R = x * S, y * S, (r * V.EDGE + blur) * S
            k = min(1.0, 2.4 * (r * V.EDGE * S / R) ** 2)
            x0, x1 = max(0, int(x - R - 1)), min(WD, int(x + R + 2))
            y0, y1 = max(0, int(y - R - 1)), min(HD, int(y + R + 2))
            if x0 >= x1 or y0 >= y1:
                continue
            yy, xx = np.mgrid[y0:y1, x0:x1]
            dist = np.hypot(xx + 0.5 - x, yy + 0.5 - y)
            m = np.clip(R + 0.5 - dist, 0, 1) * (1 + 0.35 * np.clip((dist - 0.7 * R) / (0.3 * R), 0, 1))
            bok[y0:y1, x0:x1] += m[..., None] * (c * a * k)
            continue
        df.ellipse([(x - r) * 2, (y - r) * 2, (x + r) * 2, (y + r) * 2], fill=tuple(int(v) for v in c * a))
        mx = max(c.max(), 1.0)
        sat = (mx - c.min()) / mx
        core = c + (255 - c) * 0.8 * (mx / 255) * (1 - 0.72 * sat)
        X, Y = (x * S + 0.5) * SS, (y * S + 0.5) * SS   # a pixel's middle
        R = r * V.EDGE * S * SS
        for rho, share, al in V.RINGS:
            col = c if share is None else c * (1 - share) + core * share
            q = R * rho
            dl.ellipse([X - q, Y - q, X + q, Y + q], fill=tuple(int(v) for v in np.clip(col * al * a, 0, 255)))
    lamp = lamp.resize((WD, HD), Image.BOX)
    P = spin.P * z
    half = np.asarray(flat.resize((C.W // 2, C.H // 2), Image.BOX), np.float32) / 255
    glow = sum(_blur(half, P * b / 4) * k for b, k in V.GLOW) * GLOW
    light = _grow(glow)
    for reach, k in V.STREAK:
        w = max(1, int(round(C.W / (reach * P))))
        light += np.asarray(lamp.resize((w, HD), Image.BOX).resize((WD, HD), Image.BILINEAR), np.float32) / 255 * k
    a = np.clip(light, 0, 1)
    l = np.asarray(lamp, np.float32) / 255
    return np.clip(1 - (1 - a) * (1 - l) + bok / 255, 0, 1)


_yy, _xx = np.mgrid[0:HD, 0:WD].astype(np.float32)
_rn = np.hypot((_xx - WD / 2) / (WD / 2), (_yy - HD / 2) / (HD / 2) * 0.62)
VIGNETTE = (1 - 0.26 * np.clip(_rn, 0, 1.6) ** 2.2)[..., None].astype(np.float32)
_fr = np.hypot((_xx - C.FLOOD_C[0] * S) / (WD / 2), (_yy - C.FLOOD_C[1] * S) / (HD / 2))[..., None]
DITHER = (np.random.default_rng(7).random((HD, WD, 1), np.float32) - 0.5) / 255
del _yy, _xx, _rn


def burn(img, b):
    """cine.burn at S."""
    if b <= 0:
        return img
    bloom = _grow(_blur(_shrink(img, int(2 * S)), 2 + 22 * b))
    x = img + bloom * (2 + 10 * b) * b
    x = 1 - np.exp(-x * (1 + 3 * b))
    front = -0.35 + 2.35 * b ** 1.25
    m = np.clip((front - _fr) / 0.55, 0, 1)
    m = m * m * (3 - 2 * m)
    band = 4 * m * (1 - m)
    lit_ = C.PAPER * (1 - band * C.AMBER)
    return np.clip(x * (1 - m) + lit_ * m + band * 0.25 * (1 - C.AMBER) * (1 - m), 0, 1)


def look(img, t, n, vig):
    """The film's look: halation, vignette, the cool lift, and grain in the light only."""
    on = V.ease(t / 0.3)
    lum = img.max(-1)
    hi = np.clip((lum - 0.5) / 0.5, 0, 1)[..., None] * img
    hal = _grow(_blur(_shrink(hi, int(2 * S)), 5))
    img = 1 - (1 - img) * (1 - hal.max(-1, keepdims=True) * np.array((0.5, 0.17, 0.08), np.float32))
    img = img * VIGNETTE ** vig
    img = img + C.LIFT * on * (1 - img)
    L = img.mean(-1)
    gate = np.clip((L - GRAIN_GATE[0]) / (GRAIN_GATE[1] - GRAIN_GATE[0]), 0, 1)
    rows, cols = np.nonzero(gate.any(1))[0], np.nonzero(gate.any(0))[0]
    if len(rows) and GRAIN > 0:
        y0, y1, x0, x1 = rows[0], rows[-1] + 1, cols[0], cols[-1] + 1
        g = gaussian_filter(np.random.default_rng(1000 + n).standard_normal((y1 - y0, x1 - x0))
                            .astype(np.float32), 0.6 * S)
        g *= 0.75 / max(float(g.std()), 1e-6)
        l = L[y0:y1, x0:x1]
        amp = 0.05 * np.sqrt(l) * (1 - l) * gate[y0:y1, x0:x1] * GRAIN * on
        img[y0:y1, x0:x1] += (g * amp)[..., None]
    return np.clip(img, 0, 1)


def frame(t, n):
    """The frame at t: the figures at one moment, as pixels; out of focus at first; burnt to
    white at the end. No words: the page sets them over the film (opening.js)."""
    z = 1.0
    if t >= V.BURST:
        z += 0.035 * math.exp(-9 * (t - V.BURST))  # the kick, as the dots fly free
    img = lit(V.figure_dots(t, 1 / C.FPS), z)
    R = C.FOCUS[2] * (1 - V.ease((t - C.FOCUS[0]) / C.FOCUS[1])) * S
    img = C.defocus(img, R).astype(np.float32)
    b = V.ease((t - C.BURN[0]) / C.BURN[1])
    img = burn(img, b)
    img = look(img, t, n, vig=1 - 0.6 * b)
    return Image.fromarray((np.clip(img + DITHER, 0, 1) * 255 + 0.5).astype(np.uint8))
