"""Editorial Collection's tile for a wide cell: the tile's own three shots, its bare wall carried on to both sides
(the wall's picture mirrored at the edge, in the shot's own grade). Slower than the tall one (1.2 s a poster, cut): it
stands beside the turning globe, so each stays 2.5 s and the next fades in over 0.5 s (since 2026-12-25). python3 tools/tile-stage/poster-wide.py → assets/images/pieces/editorial-posters-wide.{mp4,jpg}"""
import os, subprocess, tempfile
import numpy as np
from PIL import Image
V3 = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
FF = os.environ.get('FFMPEG', os.path.expanduser('~/Library/Python/3.9/lib/python/site-packages/imageio_ffmpeg/binaries/ffmpeg-macos-aarch64-v7.1'))
OUT = f'{V3}/assets/images/pieces/editorial-posters-wide'
STAY, FADE, FPS = 75, 15, 30  # frames
MORE, EDGE = 420, 130  # px added to a side; the px by it, always bare wall, that the grade is read from
wall = np.asarray(Image.open(f'{V3}/tools/tile-stage/editorial-wall.jpg').convert('RGB')).astype(np.float32)
shots = []
with tempfile.TemporaryDirectory() as tmp:
    for n, at in enumerate((0.6, 1.8, 3.0)):
        shot = f'{tmp}/s{n}.png'
        subprocess.run([FF, '-v', 'error', '-y', '-ss', str(at), '-i', f'{V3}/assets/images/pieces/editorial-posters.mp4', '-frames:v', '1', shot], check=True)
        f = np.asarray(Image.open(shot).convert('RGB')).astype(np.float32)
        assert f.shape == wall.shape, (f.shape, wall.shape)
        side = np.concatenate([wall[:, :EDGE], wall[:, -EDGE:]], 1); real = np.concatenate([f[:, :EDGE], f[:, -EDGE:]], 1)
        graded = np.empty_like(wall)
        q = np.linspace(0, 100, 65)
        for c in range(3):
            graded[..., c] = np.interp(wall[..., c], np.percentile(side[..., c], q) + np.arange(65) * 1e-3, np.percentile(real[..., c], q))
        # at the very edge the shot itself, then the graded wall
        t = np.clip(np.arange(MORE) / EDGE, 0, 1)[None, :, None]
        def carry(near, far): return near[:, :MORE] * (1 - t) + far[:, :MORE] * t
        left = carry(f, graded)[:, ::-1]
        right = carry(f[:, ::-1], graded[:, ::-1])
        w = np.concatenate([left, f, right], 1).clip(0, 255).astype(np.uint8)
        im = Image.fromarray(w).resize((1824, 1600), Image.LANCZOS); shots.append(np.asarray(im).astype(np.float32))
        if n == 0: im.save(OUT + '.jpg', quality=88)
film = subprocess.Popen([FF, '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', '1824x1600', '-r', str(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'slow', '-crf', '20', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', OUT + '.mp4'], stdin=subprocess.PIPE)
for n, now in enumerate(shots):
    after = shots[(n + 1) % len(shots)]
    for k in range(STAY + FADE):
        t = max(0, k - STAY + 1) / (FADE + 1)
        t = t * t * (3 - 2 * t)
        film.stdin.write((now * (1 - t) + after * t).round().astype(np.uint8).tobytes())
film.stdin.close()
assert film.wait() == 0
