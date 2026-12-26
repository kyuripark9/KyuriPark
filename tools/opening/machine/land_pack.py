"""python3 land_pack.py FRAMES_DIR: every other one of land.py's frames in one picture, each at twice the size it is shown at, and where each is.
Writes assets/images/opening/magpie.webp and site/src/data/magpie.json. The sizes are those of site/src/scripts/home/land.ts."""
import glob, json, os, sys
import numpy as np
from PIL import Image
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..'); FIRST, LAST, WIDE = 400, 87, 2400
smooth = lambda x: x * x * (3 - 2 * x)
fs = sorted(glob.glob(sys.argv[1] + '/*.png'))[1::2]; n = len(fs); last = np.asarray(Image.open(fs[-1]).convert('RGBA'))[..., 3] / 255; N = last.shape[0]
at, x, y, row, put = [], 0, 0, 0, []
for i, f in enumerate(fs):
    s = round(min(N, 2 * FIRST * (LAST / FIRST) ** smooth(max(0, i / n - .02))))
    if x + s > WIDE: x, y, row = 0, y + row, 0
    put.append((Image.open(f).convert('RGBa').resize((s, s), Image.LANCZOS).convert('RGBA'), (x, y))); at.append([x, y, s]); x += s; row = max(row, s)
sheet = Image.new('RGBA', (WIDE, y + row))
for im, p in put: sheet.paste(im, p)
sheet.save(ROOT + '/assets/images/opening/magpie.webp', quality=84, method=6)
c = np.where((last > .4).any(0))[0]; body = np.where(last[:, c[-1] - N // 40] > .4)[0].mean()
json.dump(dict(length=round(float((c[-1] - c[0]) / N), 4), x=round(float((c[-1] + c[0]) / 2 / N), 4), y=round(float(body / N), 4), frames=at), open(ROOT + '/site/src/data/magpie.json', 'w'), separators=(',', ':'))
print(sheet.size, os.path.getsize(ROOT + '/assets/images/opening/magpie.webp'))
