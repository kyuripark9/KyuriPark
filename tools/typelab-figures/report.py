"""TypeLab's row 10 (since 2026-12-04, the user's ask: "10번 draft, final 보여주는 대신, 10번의 내용에 어울리는
비주얼로"): the usability test report's own table of the 13 problems it found, All problems by severity, as the report
has it, and where the pencil ticks go (content/projects.json, the row's sketch "ticks"; assets/js/sketch.js draws them).

    TL=~/Documents/Portfolio/"Ai projects/TypeLab"; S=$(mktemp -d)
    swift tools/typelab-figures/report.swift "$TL/TypeLab-Usability-Test.pdf" 1 $S/p1.png 5
    python3 tools/typelab-figures/report.py $S/p1.png $S/table.png
    sips -s format jpeg -s formatOptions 86 $S/table.png --out assets/images/typelab/test-report.jpg

The table is found by its rules (light gray lines across it): the one under the heading, the one under the column
names, then one under each of the 13 rows. The picture runs from a little above the heading to as far below the last
rule, the page's whole width, so its left margin holds the ticks; it comes out 2560 wide. Each tick sits in the
middle of that margin, its foot a little under its row's middle, near the words' baseline; 9 (Tour cards cover the controls
they describe) gets none, as TypeLab's fix two days after the test (9bbdac8, 2026-10-04) left it.
"""
import json
import sys

import numpy as np
from PIL import Image

OPEN = {9}   # the problems the fix left
src, out = sys.argv[1], sys.argv[2]
im = Image.open(src).convert("RGB")
a = np.asarray(im.convert("L")).astype(int)
H, W = a.shape

# the rules: rows of pixels light gray all the way across the table's middle
lines, y = [], 0
grayrow = ((a[:, W // 10: W * 9 // 10] < 235).mean(axis=1) > 0.9)
while y < H:
    if grayrow[y]:
        y0 = y
        while y < H and grayrow[y]:
            y += 1
        lines.append((y0 + y - 1) / 2)
    y += 1
if len(lines) < 15:
    sys.exit(f"found {len(lines)} rules, not 15 (heading, column names, 13 rows)")
lines = lines[-15:]                                 # (the Summary heading's rule is above them)
rules = lines[1:]                                   # under the column names, then under each row
left = np.where(a[round(rules[0])] < 240)[0].min()  # where the table starts

ink = np.where((a[: round(lines[0]), left:W - left] < 200).any(axis=1))[0]
head = ink[ink > lines[0] - 0.05 * W].min()         # the heading's top, past the summary above it
gap = round(0.032 * W)
top, bottom = head - gap, round(rules[-1]) + gap
k = 2560 / W
crop = im.crop((0, top, W, bottom)).resize((2560, round((bottom - top) * k)), Image.LANCZOS)
crop.save(out)

h = crop.size[1]
rowh = (rules[-1] - rules[0]) / 13
ticks = [[round((left / 2 / W - 0.0018) * 100, 1),    # a tick's middle (its foot + .07 of the 2.6% it's tall) mid-margin
          round(((rules[i] + rules[i + 1]) / 2 + 0.18 * rowh - top) * k / h * 100, 2)]
         for i in range(13) if i + 1 not in OPEN]
print(out, crop.size)
print('"ticks":', json.dumps(ticks))
