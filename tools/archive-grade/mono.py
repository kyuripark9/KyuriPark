"""Make a generated black-and-white photo look like a black-and-white print, so it sits with
Archive's photos: the tint taken out, so it is a neutral gray from black to white (Midjourney's
blacks come out green-teal and its whites a little blue); the blacks lifted off digital zero to a
near-black, as Archive's are; a soft curve; a little film halation, a thin warm rim where the
whites meet the dark; lens falloff; a little softening, so the hard, clean edges a generated image
has read as a lens's; and a fine grain, gray, as a black-and-white film's is.

    python3 tools/archive-grade/mono.py SRC OUT [--name=value ...] [--seed=N]

Archive 031 (two architecture models on a slatted bench), since 2026-12-01, the user's ask ("이
이미지를 아카이브에 어울리게 수정해서 올려줘"): the user's Midjourney image, a black-and-white
version of the photo of their two models on Archive 004, kept as it came, ~/Documents/Portfolio/
Archive/New archive/Architecture/kaylapark_--chaos_20_--ar_43_--raw_--sref_httpss.mj.run4-Jl4D_
e4e62390-6c22-466f-815c-8d9540bf2f9c_1.png (2544 x 1904):

    python3 tools/archive-grade/mono.py ".../Architecture/kaylapark_--chaos_20_...png" \\
        assets/images/archive/031.jpg
    sips -Z 800 assets/images/archive/031.jpg --out assets/images/archive/031-small.jpg

Its cell ("cell" in archive.json): the file's whole height, its left edge at x 860, so the right
model is whole with a little bench on its right and more of the left model shows (the user's
ask, 2026-12-01, "왼쪽이 덜 잘리게"; the first cut, 1060 60 1252 1739, showed only its edge):

    python3 tools/archive-grade/crop.py assets/images/archive/031.jpg \\
        assets/images/archive/031-cell.jpg 860 0 1371 1904
    sips -s format jpeg -s formatOptions 82 -Z 800 assets/images/archive/031-cell.jpg \\
        --out assets/images/archive/031-cell-small.jpg

The defaults are the values used. Measured in the source: near-blacks about .019 / .033 / .029
(green-teal), whites .875 / .881 / .888 (a little blue), 0 at its darkest percent, and smooth at
full size, with no grain at all.

Steps: (1) the image made gray, its luminance; (2) the blacks lifted to --lift; (3) grade.py's
tone with the gentle values below (with --split=0, its whites and blacks stay neutral); (4)
grade.py's grain, made gray.

Needs numpy and Pillow, and grade.py next to it (lum, tone, grain, parse).
"""
import os
import sys
import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import grade  # noqa: E402

DEFAULTS = dict(
    lift=0.045,      # (2) the darkest black, after the curve about .033
    # (3) grade.py's tone, gently: no levels, a soft curve, neutral, a little halation
    black=0.0, white=1.0, contrast=3.6, pivot=0.45, sat=1.0, split=0, cool=1,
    halation=0.1, vignette=0.2, fringe=0, soften=0.45,
    grain=0.04,      # (4)
)


def mono(img, P, seed=7):
    a = np.asarray(img.convert('RGB')).astype(np.float32) / 255
    L = grade.lum(a)                                     # (1)
    L = P['lift'] + (1 - P['lift']) * L                  # (2)
    g = Image.fromarray(np.clip(L * 255 + 0.5, 0, 255).astype(np.uint8)).convert('RGB')
    a = grade.tone(g, P)                                 # (3)
    n = grade.grain(a, P, seed) - a                      # (4)
    a = a + grade.lum(n)[..., None]
    return grade.to_image(a)


if __name__ == '__main__':
    src, out = sys.argv[1], sys.argv[2]
    P, seed = grade.parse(sys.argv[3:], DEFAULTS)
    mono(Image.open(src), P, seed).save(
        out, quality=90, subsampling=0, optimize=True, progressive=True)
    print(out)
