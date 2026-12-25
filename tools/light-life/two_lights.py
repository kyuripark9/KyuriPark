"""Light Life's two lights, as a film (2026-12-24, the user: a section on the sunlight that faces you and the
color light that fills the room). A dim room: the head turns to you and its sunlight comes on; the base turns to
the wall and the room takes its color, one after another; then all goes back. From room.py's "room" renders.
Faster the same day (the user: a recruiter skims): both lights are on 1.6 s in, and the round is 6.5 s, not 12.
The turns take half the time they were rendered for, so the poses in between are there to blur them with.

    python two_lights.py shots               # the HEAD:BASE angles room.py is to render
    python two_lights.py DIR OUT             # OUT.mp4 and OUT.jpg
    python two_lights.py DIR OUT.png .4,2.4   # these seconds, as a sheet"""
import os
import subprocess
import sys

import numpy as np

FPS, LONG = 30, 6.5
N = round(FPS * LONG)
AWAY, YOU, WALL = -80, -10, -135  # the head's angles, and the base's turn
# lamp_turn.py's colors
YELLOW, AMBER, ROSE, SKY = (1, .66, .12), (1, .36, .05), (1, .22, .27), (.17, .42, 1)


def ease(t):
    t = min(1, max(0, t))
    return t * t * t * (t * (6 * t - 15) + 10)


def mix(p, q, t):
    return tuple(i + (j - i) * t for i, j in zip(p, q))


def when(t):
    """At t seconds: the head's angle, the base's turn, how far each light is on, and the color."""
    seen = ease(t / .7) - ease((t - 5.7) / .7)
    turned = ease((t - .8) / .8) - ease((t - 4.9) / .8)
    sun = ease((t - .15) / .6) - ease((t - 5.6) / .6)
    on = ease((t - .75) / .35) - ease((t - 5.2) / .45)
    c = mix(mix(mix(YELLOW, AMBER, ease((t - 1.3) / .6)), ROSE, ease((t - 2.5) / .6)), SKY, ease((t - 3.6) / .6))
    return round(AWAY + (YOU - AWAY) * seen, 1), round(WALL * turned, 1), sun, on, c, turned


def shots():
    out = []
    for i in range(2 * N):
        s = when(i / FPS / 2)[:2]
        if s not in out:
            out.append(s)
    return out


def read(folder, part, head, base):
    import bpy
    im = bpy.data.images.load(os.path.join(os.path.abspath(folder), f"{part}-{round(head * 10)}-{round(base * 10)}.exr"))
    w, h = im.size
    a = np.empty(w * h * 4, np.float32)
    im.pixels.foreach_get(a)
    bpy.data.images.remove(im)
    return a.reshape(h, w, 4)[::-1, :, :3]


def develop(a, s, b, sun, on, color, turned):
    x = a * .22 + s * (.09 + .91 * sun)  # its light off, the disc is a gray glass, not a hole
    if b is not None:
        # on the wall the color reaches far and its middle stays a color, as an eye used to the dark sees it
        g = np.maximum(b.mean(axis=2, keepdims=True), 0)
        far = 7 * g / (1 + 7 * g / .72)
        x = x + ((1 - turned) * np.maximum(b, 0) + turned * far) * on * np.array(color, np.float32)
    x = np.maximum(x, 0)
    x = np.where(x < .7, x, .7 + .3 * (1 - np.exp(-(x - .7) / .3)))
    x = np.where(x <= .0031308, x * 12.92, 1.055 * np.maximum(x, 1e-9) ** (1 / 2.4) - .055)
    noise = np.random.default_rng(3).normal(0, .9, x.shape[:2])[..., None]
    return np.clip(x * 255 + noise + .5, 0, 255).astype(np.uint8)


def pose(folder, t, cache={}):
    head, base = when(t)[:2]
    if (head, base) not in cache:
        if len(cache) > 3:
            cache.clear()
        cache[head, base] = [read(folder, p, head, base) if p != "b" or head == YOU else None for p in "asb"]
    return cache[head, base]


def frame(folder, t):
    # a moving frame is its pose and the two half a frame away, as a shutter would see it
    near = [pose(folder, max(0, t + d / FPS / 2)) for d in (-1, 0, 1)]
    if near[0] is near[1] is near[2]:
        parts = near[1]
    else:
        parts = [None if any(n[k] is None for n in near) else near[0][k] * .25 + near[1][k] * .5 + near[2][k] * .25 for k in range(3)]
    return develop(*parts, *when(t)[2:])


def numbered(job):
    return frame(job[0], job[1] / FPS)


if __name__ == "__main__":
    if sys.argv[1] == "shots":
        print(",".join(f"{h}:{b}" for h, b in shots()))
        sys.exit()
    from PIL import Image
    folder, out = sys.argv[1:3]
    if len(sys.argv) > 3:
        Image.fromarray(np.vstack([frame(folder, float(t)) for t in sys.argv[3].split(",")])).save(out)
        sys.exit()
    from multiprocessing import Pool

    import imageio_ffmpeg
    pipe = None
    for i, im in enumerate(Pool(4).imap(numbered, [(folder, i) for i in range(N)], chunksize=12)):
        if pipe is None:
            h, w = im.shape[:2]
            pipe = subprocess.Popen([imageio_ffmpeg.get_ffmpeg_exe(), "-loglevel", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{w}x{h}", "-r", str(FPS), "-i", "-",
                                     "-c:v", "libx264", "-preset", "slow", "-crf", "17", "-vf", "scale=out_color_matrix=bt709:out_range=tv", "-pix_fmt", "yuv420p", "-colorspace", "bt709",
                                     "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv", "-movflags", "+faststart", out + ".mp4"], stdin=subprocess.PIPE)
        pipe.stdin.write(im.tobytes())
        if i == round(2.4 * FPS):  # both lights on: the still it stands on, and what reduced motion shows
            Image.fromarray(im).save(out + ".jpg", quality=90)
    pipe.stdin.close()
    if pipe.wait():
        sys.exit("ffmpeg failed")
