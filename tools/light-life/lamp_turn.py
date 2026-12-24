"""Light Life's lamp and its two lights, as a film (2026-12-24, the user: "제품에 대해 더 잘 이해할 수 있는
에니메이션"): its head faces you with daylight, its base turns round to the wall, and the wall takes its color,
one after another; then it comes back round. From room.py's renders, the base's light colored here.

    python lamp_turn.py DIR OUT          # OUT.mp4 and OUT.jpg
    python lamp_turn.py DIR OUT.png look # a sheet of what is rendered so far"""
import os
import subprocess
import sys

import bpy
import numpy as np
from PIL import Image

DIR, OUT = sys.argv[1:3]
FPS = 30
# the app's own colors (assets/prototypes/light-life/app.js), softened as light on a wall is
YELLOW, AMBER, ROSE, SKY = (1, .66, .12), (1, .36, .05), (1, .22, .27), (.17, .42, 1)


def ease(t):
    t = min(1, max(0, t))
    return t * t * t * (t * (6 * t - 15) + 10)


def read(part, at):
    im = bpy.data.images.load(os.path.join(os.path.abspath(DIR), f"{part}-{round(at * 10):04d}.exr"))
    w, h = im.size
    a = np.empty(w * h * 4, np.float32)
    im.pixels.foreach_get(a)
    bpy.data.images.remove(im)
    return a.reshape(h, w, 4)[::-1, :, :3]


def develop(a, b, color, at):
    # turned to the wall its light is taken brighter, as an eye used to the shade there would see it
    gain = 1 + 2.2 * (1 - np.cos(np.radians(at))) / 2
    x = np.maximum(a + b * gain * np.array(color, np.float32), 0)
    x = np.where(x < .7, x, .7 + .3 * (1 - np.exp(-(x - .7) / .3)))  # the brightest roll off to white
    x = np.where(x <= .0031308, x * 12.92, 1.055 * np.maximum(x, 1e-9) ** (1 / 2.4) - .055)
    noise = np.random.default_rng(3).normal(0, .9, x.shape[:2])[..., None]
    return np.clip(x * 255 + noise + .5, 0, 255).astype(np.uint8)


def mix(p, q, t):
    return tuple(i + (j - i) * t for i, j in zip(p, q))


def when(t):
    """The base's turn and its color at t seconds: 8 in all."""
    at = 180 * ease((t - .5) / 1.6) + 180 * ease((t - 6.2) / 1.6)
    c = mix(mix(mix(YELLOW, AMBER, ease((t - 2.3) / .9)), ROSE, ease((t - 3.5) / .9)), SKY, ease((t - 4.7) / .9))
    return at, mix(c, YELLOW, ease((t - 6.2) / 1.3))


if OUT == "turns":  # the angles room.py is to render
    print(",".join(str(a) for a in sorted({round(when(i / FPS)[0], 1) % 360 for i in range(8 * FPS)})))
elif len(sys.argv) > 3:
    done = sorted(f[2:6] for f in os.listdir(DIR) if f.startswith("b-"))
    sheet = [Image.fromarray(develop(read("a", int(n) / 10), read("b", int(n) / 10), c, int(n) / 10)) for n, c in zip(done, (YELLOW, AMBER, SKY, ROSE))]
    im = Image.new("RGB", (sum(i.width for i in sheet), sheet[0].height))
    x = 0
    for i in sheet:
        im.paste(i, (x, 0))
        x += i.width
    im.save(OUT)
else:
    import imageio_ffmpeg
    frames = {}

    def shot(at):
        at %= 360
        if at not in frames:
            if len(frames) > 4:
                frames.pop(next(iter(frames)))
            frames[at] = (read("a", at), read("b", at))
        return frames[at]

    n, pipe = 8 * FPS, None
    for i in range(n):
        at, c = when(i / FPS)
        a, b = shot(round(at, 1))
        im = develop(a, b, c, at)
        if pipe is None:
            h, w = im.shape[:2]
            pipe = subprocess.Popen([imageio_ffmpeg.get_ffmpeg_exe(), "-loglevel", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{w}x{h}", "-r", str(FPS), "-i", "-",
                                     "-c:v", "libx264", "-preset", "slow", "-crf", "17", "-vf", "scale=out_color_matrix=bt709:out_range=tv", "-pix_fmt", "yuv420p", "-colorspace", "bt709",
                                     "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv", "-movflags", "+faststart", OUT + ".mp4"], stdin=subprocess.PIPE)
        pipe.stdin.write(im.tobytes())
        if i == 0:
            Image.fromarray(im).save(OUT + ".jpg", quality=90)
    pipe.stdin.close()
    pipe.wait()
