"""About's film as the site plays it, without its words (the page sets them): python film.py SCRATCH wide|tall OUT.mp4 FFMPEG
about.py's frames in SCRATCH/fin-wide (2880x1800) or fin-tall (1040x2250); the opening's star in SCRATCH/star-hi (112.png to 141.png,
as for tools/opening/machine/film.py). only=12,60 in the environment writes those frames as pictures, OUT-012.png, instead."""
import json, math, os, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter
S, cut, out, FF = sys.argv[1:5]; here = os.path.dirname(os.path.abspath(__file__)); F32 = np.float32
W, H = (2880, 1800) if cut == 'wide' else (1040, 2250); FR = f'{S}/fin-{cut}'
U = W / 1440 if cut == 'wide' else W / 390                                    # the film's pixels to one of the page's
BURST = 14.35; B0 = math.ceil(BURST * 24); END = B0 + 30                      # the star is 30 frames, to white
smooth = lambda x: (lambda x: x * x * (3 - 2 * x))(min(1, max(0, x)))
cur = Image.open(here + '/../../../site/public/cursors/default-dark@2x.png').convert('RGBA').resize((round(30 * U),) * 2, Image.LANCZOS)
SEL0, SEL1, GRAB, FREE = 10.98, 11.28, 11.42, 12.50                           # the box drawn; its side taken hold of; let go


def boxes(i):
    f = f'{FR}/box-{i:03d}.json'
    return [v * (W, H)[n % 2] for n, v in enumerate(json.load(open(f)))] if os.path.exists(f) else None


def select(img, i):
    """The selection round it, as in a design tool, and the site's cursor, which draws it and then pulls it apart:
    across on the wide cut, downwards on the tall one."""
    t = i / 24; b = boxes(i)
    if not b or t < 10.70 or t > 12.92: return img
    p = 16 * U; hold = (lambda b: (b[2] + p, (b[1] + b[3]) / 2)) if cut == 'wide' else (lambda b: ((b[0] + b[2]) / 2, b[3] + p))
    x0, y0, x1, y1 = b[0] - p, b[1] - p, b[2] + p, b[3] + p; on = smooth((t - 10.70) / .2) * (1 - smooth((t - 12.70) / .16))
    lay = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(lay); r = max(1, U * .7)
    for y in np.arange(H / 2 % (40 * U), H, 40 * U):
        for x in np.arange(W / 2 % (40 * U), W, 40 * U): d.rectangle([x - r / 2, y - r / 2, x + r / 2, y + r / 2], fill=(255, 255, 255, int(87 * on)))
    k = smooth((t - SEL0) / (SEL1 - SEL0)); X, Y = x0 + (x1 - x0) * k, y0 + (y1 - y0) * k; al = int(255 * on)
    if k > 0:
        d.rectangle([x0, y0, X, Y], outline=(255, 255, 255, al), width=round(1.5 * U)); s = 4.5 * U
        for hx, hy in ((0, 0), (.5, 0), (1, 0), (0, .5), (1, .5), (0, 1), (.5, 1), (1, 1)):
            cx, cy = x0 + (X - x0) * hx, y0 + (Y - y0) * hy; d.rectangle([cx - s, cy - s, cx + s, cy + s], fill=(255, 122, 26, al))
    if t < SEL1: g = smooth((t - 10.70) / (SEL0 - 10.70)); mx, my = (X, Y) if t > SEL0 else (x0 - 120 * U * (1 - g), y0 - 90 * U * (1 - g))
    elif t < FREE: g = smooth((t - SEL1) / (GRAB - SEL1)); q = hold(b); mx, my = x1 + (q[0] - x1) * g, y1 + (q[1] - y1) * g
    else: q = hold(boxes(int(FREE * 24) - 1)); mx, my = q[0] + 60 * U * (t - FREE), q[1] + 160 * U * (t - FREE)
    c = cur.copy(); c.putalpha(c.getchannel('A').point(lambda v: int(v * on))); top = Image.new('RGBA', (W, H), (0, 0, 0, 0)); top.paste(c, (round(mx - 15 * U), round(my - 15 * U))); lay = Image.alpha_composite(lay, top)
    a = np.asarray(lay, F32) / 255; return img * (1 - a[..., 3:]) + a[..., :3] * a[..., 3:]


up = lambda g: np.stack([np.asarray(Image.fromarray(g[..., c].astype(F32)).resize((W, H), Image.BICUBIC)) for c in range(3)], -1)


def frame(i):
    t = i / 24; f = f'{FR}/all-{i:03d}.png'; lin = np.zeros((H, W, 3), F32); V = H / 900
    if os.path.exists(f):
        a = np.asarray(Image.open(f), F32) / 255; lin = a[..., :3] ** F32(2.2) * a[..., 3:]
        if t > 6.3:                                                           # the lamp's glow through the joints
            q = 8 if cut == 'wide' else 10; k = smooth((t - 6.3) / .3); hot = (np.clip(lin, 0, 1) ** 2).reshape(H // q, q, W // q, q, 3).mean((1, 3))
            if 12.8 < t < 14.1: hot = hot * np.array((1, .8, .5), F32) * F32(.7)
            for r, v in ((6, .36), (24, .34)): lin = lin + up(gaussian_filter(hot, (r * 4 * V / q, r * 4 * V / q, 0))) * F32(v * k) * np.array((1, .74, .5), F32)
    img = select(np.clip(lin, 0, 1) ** F32(1 / 2.2), i)
    if i >= B0:                                                               # the star comes from the lamp, the machine lost in its light
        star = Image.open(f'{S}/star-hi/{min(141, i - B0 + 112)}.png').convert('RGB')
        star = star.resize((W, H), Image.LANCZOS) if cut == 'wide' else star.crop(((3600 - W) // 2, 0, (3600 + W) // 2, H))
        img = 1 - (1 - np.asarray(star, F32) / 255) * (1 - img * F32(1 - smooth((t - BURST) / .19)))
    else: img = img + ((np.random.default_rng(i).random((H, W, 1)) - .5) / 255).astype(F32)
    return (np.clip(img, 0, 1) * 255 + .5).astype(np.uint8)


def data(i): return frame(i).tobytes()


if __name__ == '__main__':
    if 'only' in os.environ:
        for i in map(int, os.environ['only'].split(',')): Image.fromarray(frame(i)).save(f'{out}-{i:03d}.png')
        sys.exit()
    from multiprocessing import Pool
    p = subprocess.Popen([FF, '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', '24', '-i', '-', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-vf', 'scale=out_color_matrix=bt709', '-crf', '14', '-preset', 'medium', '-movflags', '+faststart', out], stdin=subprocess.PIPE)
    with Pool(4) as pool:                                                     # frames stand alone, so four at a time
        for b in pool.imap(data, range(END), 2): p.stdin.write(b)
    p.stdin.close(); sys.exit(p.wait())
