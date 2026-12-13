"""Cut the bare white round a picture lying on white: the file cropped to what is on it, its
outermost edges kept (a pile's faintest sheet edge included), nothing added.

    python3 tools/archive-grade/trim.py FILE [OUT] [--below=249] [--share=0.01]

A row or column counts as part of the picture where more than --share of its pixels are darker
than --below (0-255, the mean of r, g and b); the file is cut to the first and last of those.
OUT defaults to FILE (overwritten). JPEGs are written as lightbox.py writes them, at a higher
quality, since they are encoded once more.

Archive 018 and 001 (the prints on tracing paper on a lightbox, lightbox.py), 2026-12-13, the
user's ask: on the Archive page each image lies whole on the paper with its bottom on its row's
line, and the lightbox's white round these two left them floating above the others ("2번 그 두
파일의 여백을 잘라서 밑변을 맞추고"); 018 1800 x 2500 to 1661 x 1307, 001 to 1453 x 1871:

    python3 tools/archive-grade/trim.py assets/images/archive/018-print.jpg
    python3 tools/archive-grade/trim.py assets/images/archive/001-print.jpg
    sips -Z 800 assets/images/archive/018-print.jpg --out assets/images/archive/018-print-small.jpg
    sips -Z 800 assets/images/archive/001-print.jpg --out assets/images/archive/001-print-small.jpg

Needs numpy and Pillow.
"""
import sys
import numpy as np
from PIL import Image


def bounds(img, below=249, share=0.01):
    """(left, top, right, bottom) of what is on the white."""
    lum = np.asarray(img.convert("RGB"), np.float32).mean(axis=2)
    dark = lum < below
    rows = np.flatnonzero(dark.mean(axis=1) > share)
    cols = np.flatnonzero(dark.mean(axis=0) > share)
    if not len(rows) or not len(cols):
        return 0, 0, img.width, img.height
    return int(cols[0]), int(rows[0]), int(cols[-1]) + 1, int(rows[-1]) + 1


if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    opts = dict(a[2:].split("=", 1) for a in sys.argv[1:] if a.startswith("--"))
    if not args:
        sys.exit(__doc__)
    src, out = args[0], args[1] if len(args) > 1 else args[0]
    with Image.open(src) as im:
        im.load()
        box = bounds(im, float(opts.get("below", 249)), float(opts.get("share", 0.01)))
        cut = im.convert("RGB").crop(box)
    if out.lower().endswith((".jpg", ".jpeg")):
        cut.save(out, quality=95, subsampling=0, optimize=True, progressive=True)
    else:
        cut.save(out)
    print(out, f"{im.width}x{im.height} -> {cut.width}x{cut.height}", box)
