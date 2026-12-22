# Builds index.html (one self-contained file) from scene.html and the site's own assets.
# Run: python3 -I build.py
import base64, io, json, re, pathlib
from PIL import Image

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parents[2]

def img(path, width, q=74):
    im = Image.open(ROOT / path).convert('RGB')
    h = round(im.height * width / im.width)
    im = im.resize((width, h), Image.LANCZOS)
    buf = io.BytesIO()
    im.save(buf, 'JPEG', quality=q, optimize=True, progressive=True)
    return 'data:image/jpeg;base64,' + base64.b64encode(buf.getvalue()).decode()

import sys
import numpy as np
from PIL import ImageDraw
sys.path.insert(0, str(ROOT / 'tools' / 'about'))
import portrait as PT  # the portrait's own outlines, for which ink is her hair and which the denim bow

def kyuri_halftone():
    """Her portrait for the dark hero, from the photo itself, on the portrait's own grid: each dot [col, row, size, kind,
    light]. Kind 0 the white: her face, a true halftone (big dots in its light, small in its shadows, so her eyes, brows,
    nose and smile show), found as the skin joined to her cheek, so it has her face's own outline; and the sweater, its
    knit a little smaller in its shade. Kind 1 her hair, kind 2 the denim (the bow and the shirt's collar): their light,
    0..1, sets their grey or blue and their size, so the hair's sheen and the bow's folds show."""
    photo = Image.open(PT.SRC).convert('RGB'); side = photo.width; px = np.asarray(photo, np.float32) / 255
    R, G, B = px[..., 0], px[..., 1], px[..., 2]; L = .2126 * R + .7152 * G + .0722 * B
    N = PT.N
    def mask(shapes):
        m = Image.new('L', (side, side), 0); d = ImageDraw.Draw(m)
        for sh in shapes: d.polygon(sh, fill=255)
        return np.asarray(m, np.float32) / 255
    def down(a): return np.asarray(Image.fromarray(np.asarray(a, np.float32), 'F').resize((N, N), Image.BOX))
    person = mask([PT.PERSON]); body = np.clip(mask([PT.NECK]) + mask([PT.COLLAR]), 0, 1)
    skin = ((R - B > .08) & (L > .30) & (R > .45)).astype(np.float32)   # warm and lit
    denim = ((B - R > .02) & (L < .62)).astype(np.float32)               # blue over red
    P, SK, DN, BD, BW, Lc = down(person), down(skin * person * (1 - body)), down(denim * person), down(body), down(mask(PT.BOW) * person), down(L)
    def flood(ok, seeds):
        seen = np.zeros(ok.shape, bool); st = list(seeds)
        while st:
            r, c = st.pop()
            if r < 0 or c < 0 or r >= ok.shape[0] or c >= ok.shape[1] or seen[r, c] or not ok[r, c]: continue
            seen[r, c] = True; st += [(r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)]
        return seen
    face = flood(SK > .5, [(int(330 / side * N), int(380 / side * N))])         # the skin joined to her cheek
    face = ~flood(~np.pad(face, 1), [(0, 0)])[1:-1, 1:-1]                         # and its holes: eyes, brows, mouth
    lo, hi = np.percentile(Lc[face], [3, 98])
    cells = []
    for r in range(N):
        for c in range(N):
            cov = P[r, c]
            if cov < .3: continue
            edge = min(1.0, (cov - .15) / .6)   # whole inside, smaller at the outline
            if face[r, c]:
                n = float(np.clip((Lc[r, c] - lo) / (hi - lo), 0, 1))
                if n < .12: cells.append([c, r, edge, 1, float(Lc[r, c])])   # its darkest (the eyes): dim dots, as her hair, not holes
                else: cells.append([c, r, edge * (.12 + .88 * min(1, n / .85) ** .5), 0, 1])
            elif BW[r, c] > .5 or (DN[r, c] > .55 and BD[r, c] > .5 and (r + .5) / N * side < 600):
                cells.append([c, r, edge, 2, float(Lc[r, c])])
            elif BD[r, c] > .5:
                cells.append([c, r, edge * (.7 + .3 * float(np.clip((Lc[r, c] - .45) / .4, 0, 1))), 0, 1])
            else:  # her hair; what is lit and warm there but not her face is the room behind her: keep it dim
                cells.append([c, r, edge, 1, float(Lc[r, c]) if SK[r, c] <= .5 else -1])
    for k in (1, 2):
        a, b = np.percentile([x[4] for x in cells if x[3] == k and x[4] >= 0], [4, 98])
        for x in cells:
            if x[3] != k: continue
            t = .3 if x[4] < 0 else float(np.clip((x[4] - a) / (b - a), 0, 1))
            x[4] = round(t, 2); x[2] *= (.55 + .45 * t) if k == 1 else (.6 + .4 * t)
    # her eyes, kind 3 (drawn as her hair is, so they can blink): the dark dots in an ellipse round each
    import math
    def ineye(c, r):
        x, y = (c + .5) / N * side, (r + .5) / N * side
        for ex, ey, rx in ((372, 266, 46), (486, 326, 34)):
            u, v = (x - ex) * math.cos(.45) + (y - ey) * math.sin(.45), -(x - ex) * math.sin(.45) + (y - ey) * math.cos(.45)
            if (u / rx) ** 2 + (v / 22) ** 2 <= 1: return True
        return False
    for x in cells:
        if x[3] == 1 and ineye(x[0], x[1]): x[3] = 3
    # where the frame cuts her off (the sweater at the bottom, most of all at the left), the dots thin away, unevenly,
    # so the portrait fades into the page rather than ending on a hard edge
    def ss(a, b, x): x = min(1.0, max(0.0, (x - a) / (b - a))); return x * x * (3 - 2 * x)
    out = []
    for c, r, sz, k, t in cells:
        bl = max(ss(52, N - 1, r) * (1 - .25 * min(1.0, c / 60)), ss(16, 0, c) * ss(40, 56, r))
        h = ((c * 12.9898 + r * 78.233) * 43758.5453) % 1
        sz *= max(0.0, 1 - .78 * bl ** 1.3 * (.7 + .6 * h))
        if sz >= .05: out.append([int(c), int(r), round(float(sz), 2), int(k), float(t)])
    return out

pop = json.loads((ROOT / 'assets/about/pop-dots.json').read_text())
kyuri = json.loads((ROOT / 'assets/about/kyuri-dots.json').read_text())
svg = (ROOT / 'assets/logo/magpie-dots-small.svg').read_text()
logo = [[float(a), float(b)] for a, b in re.findall(r'M([\d.]+) ([\d.]+)a', svg)]
logo = [[round(x + 0.44, 2), y] for x, y in logo]  # path starts at the circle's left edge

data = {
    'pop': {'cols': pop['cols'], 'rows': pop['rows'], 'dot': pop['dot'], 'cells': [[c[0], c[1], round(c[2], 2)] for c in pop['cells']]},
    'kyuri': {'cols': kyuri['cols'], 'rows': kyuri['rows'], 'dot': kyuri['dot'], 'cells': kyuri_halftone()},
    'logo': logo,
    'covers': {
        'typelab': img('assets/images/typelab/cover.jpg', 720),
        'clack': img('assets/images/clack/cover.jpg', 720),
        'lightlife': img('assets/images/light-life/cover.jpg', 720),
    },
}
src = (HERE / 'scene.html').read_text()
DESC_SHORT = ("A five-second intro for a designer's portfolio: on the dark, a magpie draws itself in lines of light as it flies "
              "to a persimmon hanging from a twig, pecks it, and the fruit bursts into dots that become the word POP! and the "
              "portfolio's hero page, which assembles itself.")
def build(name, files, short=False):
    js = '\n'.join((HERE / 'js' / f).read_text() for f in files)
    js = js.replace('/*@DATA*/null', json.dumps(data, separators=(',', ':')))
    page = src
    if short:
        js = js.replace('/*@SHORT*/false', 'true')
        page = page.replace('<title>Kkachiul intro preview</title>', '<title>Kkachiul short intro preview</title>')
        page = re.sub(r'(<meta name="claude:search" content=")[^"]*', lambda m: m.group(1) + DESC_SHORT, page)
    out = page.replace('/*@SCRIPT*/', '{\n' + js + '\n}')
    (HERE / name).write_text(out)
    print(name, len(out) // 1024, 'KB')
# the full story (for About) and the five-second intro (for the front page), from the same parts
build('index.html', ['base.js', 'flora.js', 'arch.js', 'world.js', 'actors.js', 'birds.js', 'render.js', 'fx.js', 'opening.js', 'page.js', 'alive.js', 'main.js'])
build('short.html', ['base.js', 'fx.js', 'opening.js', 'page.js', 'alive.js', 'short.js'], short=True)
print(len(logo), 'logo dots;', len(data['kyuri']['cells']), 'portrait dots')
