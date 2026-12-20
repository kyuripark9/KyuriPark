"""TypeLab's page, the checkerboard's third cell: the fonts it exports, opened in Finder, on an iPad.

    python3 tools/tile-stage/finder.py              (or --out /some/folder, to compare)

Since 2026-12-13 (the user's ask, of the cell's phone, the o's circles resized, with a frame of
the Export band's Finder: "이 화면 대신에 이 내용을 그 자리에 넣어줘"). The Finder of the user's own
demo recording (tools/typelab-figures/loops.py's DEMO), cut to the window (BOX, its own edges, as
the Export band showed it until the same day) and played: the zip TypeLab downloaded, opened, its
folder, Amibes-Display, opened, its five fonts and LICENSE.txt, and the five picked. Faster where
nothing happens (SHOTS). The loop starts on the five fonts (the frame the user pointed at, so the
still is it) and runs on unbroken into the zip; its one seam, where the fonts picked would jump
back to the zip, is a crossfade.

The iPad is stage.html's tablet (?device=tablet, the Export band's: on its side, seen straight
on, a 6 px hairline bezel, the stage's one light from the right), its screen set here to the
window's own shape (960 x 592, the window 1014 x 626), so the window fills it, as the user's frame
showed it: stage.html and render.mjs are copied into the work folder with only --TH changed, so
the band's iPad, whatever its shape, is not touched. The iPad goes into the cell's own shape
(780 x 1258, style.css's .media-cells) on the stage's black, centred, WIDTH of the cell wide (a
phone, upright, fills its cell's height; the iPad, on its side, fills its width). On the page as
fit "whole", so it fills the cell exactly. Writes assets/images/typelab/stage-tablet-finder.mp4
(1170 x 1888, 30 fps, H.264, silent, moov first) and .jpg (its first frame, the still). Needs the
recording, Google Chrome, the node make.py uses, an ffmpeg with libx264, Pillow and numpy.
"""
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile

import numpy as np
from PIL import Image

os.environ.setdefault("CDP_PORT", "9394")  # not make.py's, phone.py's or tablet.py's
import make  # noqa: E402  (its Chrome, node and ffmpeg)

DEMO = os.path.expanduser("~/Documents/Portfolio/Ai projects/TypeLab/ad/Amibes-Display-demo.mp4")
OUT = "assets/images/typelab/stage-tablet-finder"
BOX = (109, 369, 1014, 626)   # the Finder window in the recording (x, y, w, h), its own edges
TW, TH = 960, 592             # the iPad's screen in stage.html's px: the window's shape, 1.62
SCALE = 1.5                   # the stage, 1600 x 1000, rendered at 1.5: 2400 x 1500
CELL = (780, 1258)            # a cell's shape (style.css's .media-cells)
SIZE = (1170, 1888)           # the loop's size, the cell's shape at 1.5
WIDTH = 0.86                  # the iPad's width, of the cell's
FPS = 30
FADE = 12                     # frames: the seam's crossfade
# (from, to, speed) in seconds of the recording, in the loop's order: one run, each shot starting
# where the one before ends, but for the seam, between the first shot's end and the second's start
SHOTS = [
    (179.35, 184.2, 1.5),     # Amibes-Display opened: its five fonts, the pointer over them, the
                              # five picked with a drag, held (at 184.5 one is opened: Font Preview)
    (174.6, 176.4, 1.5),      # the zip in Finder, picked, opened: the folder beside it
    (176.4, 178.8, 3.0),      # the folder, waiting
    (178.8, 179.35, 1.5),     # the folder opened: back to the fonts
]


def shot(ff, t0, t1, speed, size):
    """The shot's frames at FPS, the window cut out and scaled to size (w, h)."""
    x, y, w, h = BOX
    vf = (f"crop={w}:{h}:{x}:{y},scale={size[0]}:{size[1]}:flags=lanczos,"
          f"setpts=(PTS-STARTPTS)/{speed},fps={FPS}")
    raw = subprocess.run([ff, "-loglevel", "error", "-ss", str(t0), "-to", str(t1), "-i", DEMO,
                          "-vf", vf, "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
                         check=True, capture_output=True).stdout
    n = len(raw) // (size[0] * size[1] * 3)
    return [np.frombuffer(raw, np.uint8, size[0] * size[1] * 3, i * size[0] * size[1] * 3)
            .reshape(size[1], size[0], 3) for i in range(n)]


def device(work):
    """stage.html's iPad, its screen TW x TH: body.png, mask.png and screen.json in work."""
    here = make.HERE
    with open(os.path.join(here, "stage.html")) as f:
        html = f.read()
    html, n = re.subn(r"(\.tablet \{ --TW: )\d+px; --TH: \d+px;", rf"\g<1>{TW}px; --TH: {TH}px;", html)
    if n != 1:
        sys.exit("stage.html's .tablet rule (--TW, --TH) has changed: see device() here.")
    with open(os.path.join(work, "stage.html"), "w") as f:
        f.write(html)
    shutil.copy(os.path.join(here, "render.mjs"), work)
    chrome = make.start_chrome(work)
    try:
        make.node(os.path.join(work, "render.mjs"), "phone", "-", work, str(SCALE), "tablet")
    finally:
        chrome.kill()
        chrome.wait()
    with open(os.path.join(work, "screen.json")) as f:
        s = json.load(f)
    body = np.asarray(Image.open(os.path.join(work, "body.png")).convert("RGB")).astype(np.float32)
    mask = np.asarray(Image.open(os.path.join(work, "mask.png")).convert("L")).astype(np.float32) / 255
    return body, mask, s


def main():
    args = sys.argv[1:]
    base = os.path.join(make.ROOT, OUT)
    if "--out" in args:
        folder = os.path.abspath(args[args.index("--out") + 1])
        os.makedirs(folder, exist_ok=True)
        base = os.path.join(folder, os.path.basename(OUT))
    if not os.path.exists(DEMO):
        sys.exit(f"No recording at {DEMO}")
    ff = make.find_ffmpeg()
    work = tempfile.mkdtemp(prefix="tile-finder-")
    try:
        print("tablet, ", end="", flush=True)
        body, mask, s = device(work)
        size = (s["w"], s["h"])
        print("shots, ", end="", flush=True)
        seq = []
        for i, (t0, t1, speed) in enumerate(SHOTS):
            frames = [f.astype(np.float32) for f in shot(ff, t0, t1, speed, size)]
            if i == 1:  # the seam: the fonts picked fade into the zip
                for j in range(FADE):
                    a = (j + 1) / (FADE + 1)
                    seq[-FADE + j] = seq[-FADE + j] * (1 - a) + frames[j] * a
                frames = frames[FADE:]
            seq += frames
        # the iPad in the cell's shape: the stage cut round it, its black carried on over and under
        bz = round(6 * SCALE)
        dw = s["w"] + 2 * bz
        cw = round(dw / WIDTH)
        ch = round(cw * CELL[1] / CELL[0])
        cx, cy = s["x"] + s["w"] / 2, s["y"] + s["h"] / 2
        left, top = round(cx - cw / 2), round(cy - ch / 2)
        m = mask[s["y"]:s["y"] + s["h"], s["x"]:s["x"] + s["w"], None]
        enc = subprocess.Popen([ff, "-loglevel", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24",
                                "-s", f"{SIZE[0]}x{SIZE[1]}", "-r", str(FPS), "-i", "-",
                                "-vf", "scale=out_color_matrix=bt709:out_range=tv",
                                "-c:v", "libx264", "-preset", "slow", "-crf", "20", "-pix_fmt", "yuv420p",
                                "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
                                "-movflags", "+faststart", "-an", base + ".mp4"], stdin=subprocess.PIPE)
        print(f"{len(seq)} frames, ", end="", flush=True)
        first = None
        for f in seq:
            stage = body.copy()
            box = stage[s["y"]:s["y"] + s["h"], s["x"]:s["x"] + s["w"]]
            stage[s["y"]:s["y"] + s["h"], s["x"]:s["x"] + s["w"]] = box * (1 - m) + f * m
            im = Image.fromarray(np.clip(stage + 0.5, 0, 255).astype(np.uint8))
            cell = Image.new("RGB", (cw, ch), (0, 0, 0))
            cell.paste(im, (-left, -top))
            cell = cell.resize(SIZE, Image.LANCZOS)
            if first is None:
                first = cell
            enc.stdin.write(cell.tobytes())
        enc.stdin.close()
        if enc.wait():
            sys.exit("the encoder failed")
        first.save(base + ".jpg", quality=88)
        print(f"{base}.mp4  {len(seq) / FPS:.1f} s  {os.path.getsize(base + '.mp4') / 1e6:.1f} MB")
    finally:
        shutil.rmtree(work, ignore_errors=True)


if __name__ == "__main__":
    main()
