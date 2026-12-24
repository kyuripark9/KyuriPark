"""TypeLab's page, its two iPads: a circle of the o's construction grid resized by a finger (circle), and the Export
window with a family from Thin to Black, tapped through (family; since 2026-12-23, the
user's ask: "폰트 페밀리가 두께 차이가 더 잘 보이게. 그리고 이 화면을 아이패드 화면으로"). tall.mjs records
typelab.ink at an iPad mini's upright size, 744 x 1133; this draws each tap as a soft grey disc, runs the end into the
start, and lays the film into the iPad of tools/tile-stage/stage.html, seen straight on. Writes tablet-NAME.mp4 and
.jpg, the iPad alone to its edges on black, to assets/images/typelab.

`weights` is family's scene in a window of the page's tall cells' shape, 680 x 1248, with no iPad round it:
tall-weights.mp4 and .jpg.

    python3 tools/typelab-figures/ipad.py [circle family weights] [--out FOLDER]        (needs what tall.py needs)
"""
import json
import os
import shutil
import subprocess
import sys
import tempfile

from PIL import Image, ImageDraw

import tall

STAGE = os.path.join(tall.ROOT, "tools/tile-stage/render.mjs")
NAMES = ("circle", "family", "weights")
FLAT = (1020, 1872)   # weights, in px
SCALE = 2
SCREEN = (600, 914)   # the screen on the stage, in CSS px: the recording's shape
BEZEL = 12            # as thick for its size as the phone's beside it
FADE = 14             # frames: the end into the start


def disc(im, at, k, strength):
    """A finger's touch: a grey disc, as the phone's film has."""
    r = 24 * k
    layer = Image.new("RGBA", im.size)
    ImageDraw.Draw(layer).ellipse((at[0] - r, at[1] - r, at[0] + r, at[1] + r), fill=(70, 66, 60, round(105 * strength)))
    im.alpha_composite(layer)


def film(name, work, out, ff):
    load = lambda file: json.load(open(os.path.join(work, file)))
    shots, ptr, s = load(f"{name}/frames.json"), load(f"{name}/ptr.json"), load("screen.json")
    flat = name == "weights"
    edge = BEZEL * SCALE
    box = (s["x"] - edge, s["y"] - edge, s["x"] + s["w"] + edge, s["y"] + s["h"] + edge)
    body = Image.open(os.path.join(work, "body.png")).convert("RGB").crop(box)
    mask = Image.open(os.path.join(work, "mask.png")).convert("L").crop(box)
    seq, j = [], 0
    for n, at in enumerate(ptr["at"]):
        t = n / tall.FPS
        while j + 1 < len(shots["at"]) and shots["at"][j + 1] <= shots["t0"] + t:
            j += 1
        im = Image.open(os.path.join(work, name, f"{j:04d}.jpg")).convert("RGBA")
        k = im.width / ptr["vw"]
        if ptr["held"]:
            disc(im, (at["x"] * k, at["y"] * k), k, 1)
        for tap in ptr["taps"]:
            if tap - 0.1 <= t <= tap + 0.35:
                disc(im, (at["x"] * k, at["y"] * k), k, min(1, (t - tap + 0.13) / 0.1, (tap + 0.38 - t) / 0.2))
        if flat:
            seq.append(im.convert("RGB").resize(FLAT, Image.LANCZOS))
            continue
        screen = Image.new("RGB", body.size)
        screen.paste(im.convert("RGB").resize((s["w"], s["h"]), Image.LANCZOS), (edge, edge))
        seq.append(Image.composite(screen, body, mask))
    if not ptr["held"]:  # (a held one ends where it starts)
        for i in range(FADE):
            seq[-FADE + i] = Image.blend(seq[-FADE + i], seq[i], (i + 1) / (FADE + 1))
        seq = seq[FADE:]
    base = os.path.join(out, f"tall-{name}" if flat else f"tablet-{name}")
    size = FLAT if flat else body.size
    enc = subprocess.Popen([ff, "-loglevel", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24",
                            "-s", f"{size[0]}x{size[1]}", "-r", str(tall.FPS), "-i", "-",
                            "-vf", "scale=out_color_matrix=bt709:out_range=tv", "-c:v", "libx264", "-preset", "slow",
                            "-crf", "21", "-pix_fmt", "yuv420p", "-colorspace", "bt709", "-color_primaries", "bt709",
                            "-color_trc", "bt709", "-movflags", "+faststart", "-an", base + ".mp4"], stdin=subprocess.PIPE)
    for im in seq:
        enc.stdin.write(im.tobytes())
    enc.stdin.close()
    if enc.wait():
        sys.exit("the encoder failed")
    seq[0].save(base + ".jpg", quality=90)
    print(name, size, len(seq) / tall.FPS, "s", os.path.getsize(base + ".mp4"))


def main():
    out = os.path.join(tall.ROOT, "assets/images/typelab")
    if "--out" in sys.argv:
        out = os.path.abspath(sys.argv[sys.argv.index("--out") + 1])
        os.makedirs(out, exist_ok=True)
    names = [n for n in NAMES if n in sys.argv] or NAMES
    ff = tall.ffmpeg()
    work = tempfile.mkdtemp(prefix="typelab-ipad-")
    chrome = tall.start_chrome(work)
    try:
        env = {**os.environ, "CDP_PORT": str(tall.PORT)}
        for name in names:
            subprocess.run([tall.NODE, os.path.join(tall.HERE, "tall.mjs"), name, os.path.join(work, name)], check=True, env=env)
        subprocess.run([tall.NODE, STAGE, "phone", "-", work, str(SCALE), "tablet"], check=True,
                       env={**env, "STAGE_QUERY": f"&tw={SCREEN[0]}&th={SCREEN[1]}&bz={BEZEL}"})
    finally:
        chrome.kill()
        chrome.wait()
    try:
        for name in names:
            film(name, work, out, ff)
    finally:
        shutil.rmtree(work, ignore_errors=True)


if __name__ == "__main__":
    main()
