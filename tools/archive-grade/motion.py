"""Grade a GIF as grade.py grades a still, fitted whole into an Archive cell, as an MP4 loop and
its poster (the first frame).

    python3 tools/archive-grade/motion.py SRC.gif OUT.mp4 POSTER.jpg [--size=WxH] [--fps=N]
        [--crf=N] [--boil=N] [--tune=NAME] [--box=X,Y,W,H] [grade.py's --name=value ...] [--seed=N]

Fit: the GIF scaled to the frame's width or height, whichever it meets first, so nothing of it is
cut, and centered; the rest of the frame carries on its outer rows (or columns), so its black
stays black and a bar running its full height runs the frame's full height. Each GIF frame is
held for its own duration (rounded to the video's frames), its grade worked out once.

Grain: new with each of the GIF's frames, as if each were its own print (--boil=0, the default:
005's fine grain is 5.2 MB at --crf=24, 3.6 at 27, the grain kept); --boil=N makes it new
every N video frames instead, moving as on film, but grain is what costs an MP4 its size
(every frame: 18 MB at crf 20, 5.8 at crf 26; every 3rd: 5.2 at crf 24, with an earlier, lighter
grain), and at crf 28 without -tune grain x264 smoothed it off the black.

Box (--box=X,Y,W,H, in the fitted frame's pixels, W / H the frame's own shape): a closer framing
for an Archive cell, cut out of each graded frame before its grain and scaled back up to the
frame's size, so the grain is laid on at the output's own pixels. Cutting the finished loop
instead (crop.py) enlarges its grain with the picture: 005's cell, 1.35 times, read as coarse
and heavy (the user, 2026-12-01: "그레인이 너무 크고 심해").

Archive 005 (white shapes with blue dots, squeezing and stretching), since 2026-11-30, the
user's ask ("이 영상을 양쪽이 짤리지 않게 Fit 하게 만들어주고, 영상에 이 예시처럼 효과를 넣어줘", with
gougoucore.com/13/), from its GIF, 848 x 848, into Archive's 18:25 cell (it was cropped at both
sides there), 1080 x 1500, 4.3 s, LOOK's grade (strong light bleeding since later that day):

    A=assets/images/archive
    python3 tools/archive-grade/motion.py $A/005.gif $A/005.mp4 $A/005.jpg --crf=27
    sips -Z 800 $A/005.jpg --out $A/005-small.jpg

and its cell ("cell", "cellMotion"), the row of shapes brought up 1.35 times, its ends off the
edges (the box crop.py's notes give, since 2026-12-01):

    python3 tools/archive-grade/motion.py $A/005.gif $A/005-cell.mp4 $A/005-cell.jpg --crf=27 \\
        --box=118,194,800,1111
    sips -s format jpeg -s formatOptions 82 -Z 800 $A/005-cell.jpg --out $A/005-cell-small.jpg

Needs numpy and Pillow (as grade.py) and an ffmpeg with libx264 (FFMPEG, or
`python3 -m pip install --user imageio-ffmpeg`, as tools/tile-stage/make.py finds it).
"""
import os
import shutil
import subprocess
import sys

import numpy as np
from PIL import Image, ImageSequence

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import grade  # noqa: E402

# Archive 005's look: grade.py's, its grain stronger (the frame is mostly black, where grade.py's
# grain is lightest), its edges softer (the GIF's are hard, unsmoothed), more halation round the
# white shapes and more color fringing, so it reads at the size of a cell. Later that day (the
# user's ask: "빛번짐을 더 표현해줘") much more light bleeding: halation 0.6 → 1.3 and a wide bloom
# (grade.py's 5b), the blue dots and shapes guarded so they stay blue (at guard 0 they went
# lavender). Then (the user's ask: "빛번짐을 살짝만 줄여주고, 그레인 효과를 넣어줘") a little less
# (halation 1.1, bloom 0.7) and a grain that shows on the black (grain_ends .7, the white shapes
# left cleaner, .35), fine, grade.py's own size: a coarser one (grain_size 2, grain .14, ends
# .85) was tried just before and was too rough for it (the user: "그레인이 미세하게 들어가야하는데
# 지금은 너무 거칠고 안어울려"). 2026-12-01 (the user, on the cell: "그레인이 너무 크고 심해") a
# lighter grain, less of it on the black (grain .13 → .08, ends .7 → .55, lights .35 → .3), and
# the cell cut before the grain (--box) rather than from the finished loop.
LOOK = dict(grade.DEFAULTS, soften=1.3, halation=1.1, bloom=0.7, guard=0.85, fringe=3.0,
            vignette=0.32, grain=0.08, grain_ends=0.55, grain_lights=0.3)


def find_ffmpeg():
    if os.environ.get("FFMPEG"):
        return os.environ["FFMPEG"]
    try:
        import imageio_ffmpeg
        return imageio_ffmpeg.get_ffmpeg_exe()
    except ImportError:
        pass
    if shutil.which("ffmpeg"):
        return shutil.which("ffmpeg")
    sys.exit("Needs ffmpeg with libx264: python3 -m pip install --user imageio-ffmpeg, "
             "or set FFMPEG to one.")


def frames(path):
    """The GIF's frames, each whole (laid over black) as RGB, with its duration in ms."""
    gif = Image.open(path)
    out = []
    for f in ImageSequence.Iterator(gif):
        back = Image.new("RGBA", gif.size, (0, 0, 0, 255))
        back.alpha_composite(f.convert("RGBA"))
        out.append((back.convert("RGB"), f.info.get("duration") or 100))
    return out


def fit(img, W, H):
    """The image scaled whole into W x H, centered, the rest carrying on its outer rows/columns."""
    w, h = img.size
    s = min(W / w, H / h)
    nw, nh = round(w * s), round(h * s)
    a = np.asarray(img.resize((nw, nh), Image.LANCZOS))
    top, left = (H - nh) // 2, (W - nw) // 2
    a = np.pad(a, ((top, H - nh - top), (left, W - nw - left), (0, 0)), mode="edge")
    return Image.fromarray(a)


def cut(a, box, W, H):
    """The box (x, y, w, h) of a graded frame (a float array), scaled up to W x H."""
    x, y, w, h = box
    a = a[y:y + h, x:x + w]
    return np.stack([np.asarray(Image.fromarray(np.ascontiguousarray(a[..., k], np.float32))
                                .resize((W, H), Image.LANCZOS)) for k in range(3)], -1)


def main():
    src, out, poster = sys.argv[1:4]
    W, H, fps, crf, boil, tune, box = 1080, 1500, 30, 24, 0, "grain", None
    rest = []
    for arg in sys.argv[4:]:
        k, _, v = arg.lstrip("-").partition("=")
        if k == "size":
            W, H = (int(n) for n in v.lower().split("x"))
        elif k == "fps":
            fps = int(v)
        elif k == "crf":
            crf = int(v)
        elif k == "boil":
            boil = int(v)
        elif k == "tune":
            tune = v
        elif k == "box":
            box = tuple(int(n) for n in v.split(","))
        else:
            rest.append(arg)
    P, seed = grade.parse(rest, LOOK)

    toned, plan = [], []  # each GIF frame graded but for grain; the video's frames, in order
    for i, (img, ms) in enumerate(frames(src)):
        a = grade.tone(fit(img, W, H), P)
        toned.append(cut(a, box, W, H) if box else a)
        plan += [i] * max(1, round(ms * fps / 1000))

    grade.to_image(grade.dust(grade.grain(toned[0], P, seed), P, seed)).save(
        poster, quality=90, subsampling=0, optimize=True, progressive=True)

    ff = subprocess.Popen(
        [find_ffmpeg(), "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24",
         "-s", f"{W}x{H}", "-r", str(fps), "-i", "-", "-an", "-c:v", "libx264",
         "-preset", "slow", *(["-tune", tune] if tune else []), "-crf", str(crf), "-pix_fmt", "yuv420p",
         "-movflags", "+faststart", out], stdin=subprocess.PIPE)
    for n, i in enumerate(plan):
        a = grade.dust(grade.grain(toned[i], P, seed + (n // boil if boil else i)), P, seed)
        ff.stdin.write(np.asarray(grade.to_image(a)).tobytes())
    ff.stdin.close()
    if ff.wait():
        sys.exit("ffmpeg failed.")
    print(f"{out}: {len(plan)} frames, {len(plan) / fps:.2f} s; {poster}")


if __name__ == "__main__":
    main()
