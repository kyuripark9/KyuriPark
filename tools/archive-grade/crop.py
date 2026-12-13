"""Cut a closer framing out of an Archive image (or its loop) for its cell: a box of the file, in
the cell's 18:25, scaled to 1080 x 1500. The cell shows the box; the lightbox still shows the
whole file ("cell" and "cellMotion" in content/archive.json, grid_cell in build.py).

    python3 tools/archive-grade/crop.py SRC OUT X Y W H [CRF] [--black | --extend]

X, Y, W, H: the box in SRC's pixels, W / H the cell's 18 / 25. SRC an image, or a video (.mp4),
cut frame by frame into an H.264 loop (silent, moov first, as the cells' loops are; CRF 20
unless given), with the ffmpeg motion.py finds (FFMPEG, imageio-ffmpeg, or one on the PATH).
--black lets an image's box run past its edges, the part past them black (for a thing on black,
as 011's board). --extend lets it run past the top and bottom edges of a landscape image whose
things sit on a plain studio backdrop, the backdrop carried on there (carry_on), so a wide
picture's things can all be in a tall cell without being cut (015).

Since 2026-12-01, the user's asks, after an analysis of why Archive didn't feel like
gougoucore.com/13/ ("감각적이고 깔끔한, 개성있는 느낌이 안나는 이유 분석"): the tone already matched
it, measured cell by cell; what didn't was that most cells showed a thing small in the middle of
a backdrop (a phone on black, a poster on a table, a model on a cloth), a product shot, where
gougoucore's images fill their frame. Then "다음 단계도 진행" and "너가 보고 판단해서 해줘": six
details cut close (zoom 1.3-2.5: 026's screen alone, one screen of 011, the poster's four
columns...). Then, the same day, "확대한거 너무 과해": each thing kept whole and only brought up to
fill its cell (zoom about 1.1-1.4 over the cell's old framing), these boxes, from the files as
they were that day (each re-cut if its file is made again):

    A=assets/images/archive
    python3 tools/archive-grade/crop.py $A/011.webp $A/011-cell.jpg   90  -87 1600 2222 --black  # Palette's
                                                                     #   board, its right end off the edge
    python3 tools/archive-grade/crop.py $A/002.jpg  $A/002-cell.jpg   82  99 1636 2272     # the poster, whole, a rim of table
    # 005, the row of shapes, its ends off the edges: 118 194 800 1111, cut by motion.py --box
    python3 tools/archive-grade/crop.py $A/003.webp $A/003-cell.jpg  238  30 1423 1976     # the pavilion and its figure
    python3 tools/archive-grade/crop.py $A/004.webp $A/004-cell.jpg  343 200  962 1336     # both models, the hedge cut
    for f in 011 002 003 004; do
        sips -s format jpeg -s formatOptions 82 -Z 800 $A/$f-cell.jpg --out $A/$f-cell-small.jpg
    done

003 was first 401 129 1303 1810, which cut the pavilion's left side, its roof's end and the
posts under it; then, 2026-12-04 ("이 이미지 왼쪽이 덜잘리게", the user, with the cell): the
pavilion whole on the left, its roof's tip (x 298) 60 px in from the cell's side as the figure's
right (x 1601) is from the other, the things 9% smaller; the board under them still runs off both
sides and its front corner off the foot.

011 was first the board's left (19 0 1332 1850, zoom 1.43); then "크롭 줄여줘" (the user, with
that cell): the whole board, its sides at the cell's (86 -190 1748 2428, zoom 1.09 over the
board shown whole), the black above and below it its own ground carried on; then "조금만 더
크롭해줘": zoom 1.19, the top row whole, the bottom row's last phone off the right edge.

026, Palette on a phone, had one too (026.jpg and 026.mp4, 97 135 887 1232: the phone top to
foot), until it was taken out of Archive the same day; its files not kept.

015 (RO+A), the same day ("이 이미지 왼쪽에 있는 물체가 안잘리게, 두 물체 모두 화면에 들어오게",
the user, with the cell, which was the parked drone alone, "focus" 90% 50%): both drones whole,
the flying one and the parked one. The render is 4:3, so the cell's 18:25 of their width is
taller than the file, carried on above and below by --extend. First the RO+A logo was kept whole
in the box too (57 -560 1872 2600); then "이 로고를 좀 더 하단으로 옮겨줘" moved it down into the
cell's corner (mark.py); then "물체들이 좀 더 화면에 꽉차게": the box cut to the drones, 43 px
round them (the flying drone's parcel at x 303, the parked drone's right side at 1765; past it
only its shadow on the floor), the drones a fifth bigger. That box cuts through the logo's
place, so the logo is lifted off the render first (mark.py --lift) and laid in the cell's
corner, 43 px in from its left and up from its foot, scaled as the render is (1080 / 1548).
Since 2026-12-04 ("로고 부분에 빛 번짐 효과를 추가해줘") it is laid glowing (mark.py --glow), then
fainter, its glow too ("로고가 너무 눈에 띄지 않게 자연스럽게 해줘": --glow 0.4 --opacity 0.65).
Nothing else in the render is moved or painted over:

    python3 tools/archive-grade/mark.py $A/015.jpg /tmp/rota-nologo.jpg 105 1300 455 1470 \\
        --lift /tmp/rota-mark.npz
    python3 tools/archive-grade/crop.py /tmp/rota-nologo.jpg $A/015-cell.jpg 260 -338 1548 2150 --extend
    python3 tools/archive-grade/mark.py $A/015-cell.jpg $A/015-cell.jpg --lay /tmp/rota-mark.npz \\
        43 1367 0.69767 --glow 0.4 --opacity 0.65
    sips -s format jpeg -s formatOptions 82 -Z 800 $A/015-cell.jpg --out $A/015-cell-small.jpg

Then, 2026-12-04 ("이 이미지 두 물체가 화면 밖으로 짤리지 않되, 둘다 크기를 더 키워줘. 물체 배치
위치나 구도가 바뀌어도 돼", the user, with the cell): the drones were as close as the render had
them, side by side, and the cell's 18:25 of that width held them small. So the flying drone is
moved (regroup.py): 320 px right, over the parked one's left side, and up, its top 43 px under
the cell's top as its left is in from the side; its shadow 320 px right with it, at the same
depth on the floor (so the drone is as far off and the same size, only higher in the air),
going behind the parked drone, which hides its right side. The box then cut to them as before,
43 px round them, the parked drone's foot and its reflection on the floor a little over the
cell's foot: 580 -241 1228 1706, the drones a quarter bigger again (1548 / 1228). The logo as it
was in the cell, the same place and size, glowing as above. Three moves were compared, 260,
320 and 380 px (the drones 1.20, 1.26 and 1.33 times as big): at 380 the shadow was all but
hidden, a smudge at the parked drone's side, and the flying drone read as pasted on, not in
the air; 320 keeps the shadow's near end in view. Then, the same day ("두 물체들을 좀 더 중앙에 배치해줘", the user):
the two pulled in from the cell's sides, as big as they were: the flying drone 434 px right
(over the parked one) and 217 up, its top 100 px under the cell's top; the box moved so the
flying drone's left and the parked drone's right are each 100 px in from the sides, and the
parked drone's foot 100 px over the cell's foot (637 -256 1228 1706). Its shadow 434 px right
with it: all but its near end behind the parked drone (and in view through its frame), as it
falls under the drone. The parked drone is not moved; nothing else is painted over:

    python3 tools/archive-grade/mark.py $A/015.jpg /tmp/rota-nologo.jpg 105 1300 455 1470 \\
        --lift /tmp/rota-mark.npz
    python3 tools/archive-grade/regroup.py /tmp/rota-nologo.jpg /tmp/rota-clean.jpg \\
        --lift /tmp/rota-drone.npz 280 40 810 520 250 590 850 920
    python3 tools/archive-grade/crop.py /tmp/rota-clean.jpg /tmp/rota-cell.jpg 637 -256 1228 1706 --extend
    python3 tools/archive-grade/regroup.py /tmp/rota-cell.jpg /tmp/rota-cell.jpg \\
        --lay /tmp/rota-drone.npz 434 -217 434 0 --into 637 -256 1228
    python3 tools/archive-grade/mark.py /tmp/rota-cell.jpg $A/015-cell.jpg \\
        --lay /tmp/rota-mark.npz 43 1367 0.69767 --glow 0.4 --opacity 0.65
    sips -s format jpeg -s formatOptions 82 -Z 800 $A/015-cell.jpg --out $A/015-cell-small.jpg

Then, the same day ("Rota copter 드론의 기능에 맞게 회전, 이동, 날개 움직임 등에 있어서 빛 번짐이나
움직임 흔적 등의 효과를 넣어줘", the user, with a drag-shutter portrait and a long exposure of
street lights): a long exposure of what the drone does, trail.py's notes. The flying drone flies
in from the upper right, its ghost and its lights' lines behind it, sharp where it is; the
parked drone's turning face's rings sweep a quarter round its axis; the propellers spin farther,
lines of light in the dark discs; the rings' light bleeds. trail.py lays the drone, so it takes
regroup.py --lay's place in the chain. Then, the same day ("카메라로 찍은 것처럼 초점과 블러 효과를
추가해줘"): a camera's focus, focus.py's notes: the parked drone's front sharp, the rest out of
focus as it is far from it (the flying drone and its ghost, the parked drone's left and back,
the far floor, a little of the near floor); then ("이 메인 물체 안에서도 초점과 포커싱을
적용") the parked drone part by part: its front column, front ring and right side sharp, its
center a little soft, its left side, its back and what is seen inside its frame out of focus;
then ("이 메인 물체 다시 선명하게 해줘") the parked drone all sharp again, the rest as it was.
It needs the cell before trail.py, to tell the flying drone. The logo is laid after it, sharp:

    python3 tools/archive-grade/mark.py $A/015.jpg /tmp/rota-nologo.jpg 105 1300 455 1470 \\
        --lift /tmp/rota-mark.npz
    python3 tools/archive-grade/regroup.py /tmp/rota-nologo.jpg /tmp/rota-clean.jpg \\
        --lift /tmp/rota-drone.npz 280 40 810 520 250 590 850 920
    python3 tools/archive-grade/crop.py /tmp/rota-clean.jpg /tmp/rota-cell.jpg 637 -256 1228 1706 --extend
    python3 tools/archive-grade/trail.py /tmp/rota-cell.jpg /tmp/rota-trail.jpg \\
        --lay /tmp/rota-drone.npz 434 -217 434 0 --into 637 -256 1228
    python3 tools/archive-grade/focus.py /tmp/rota-trail.jpg /tmp/rota-cell.jpg /tmp/rota-focus.jpg
    python3 tools/archive-grade/mark.py /tmp/rota-focus.jpg $A/015-cell.jpg \\
        --lay /tmp/rota-mark.npz 43 1367 0.69767 --glow 0.4 --opacity 0.65
    sips -s format jpeg -s formatOptions 82 -Z 800 $A/015-cell.jpg --out $A/015-cell-small.jpg

Then, 2026-12-12, the user's own Midjourney image of ROTA Copter (its form kept; dark blue metal,
orange rings, a coral-pink floor; 015-mj.jpg, the lightbox's now, "Made with Midjourney") in
015's place: first as a print in an album, then on tracing paper pasted on gray (album.py). Asked
why that didn't sit with the other cells ("다른 아카이브 이미지들과 안어울리는 이유"): its spread
of brightness was the Archive's lowest (.13 against .17-.43), no deep dark at all; a flat gray
with no light or place, read as a mockup; the image's own haze under the tracing paper's; the
drones a third of the cell. The user picked "A": the image itself filling the cell as the other
Midjourney cells (027-029) do, both drones whole and big, its darks a little deeper. Midjourney's
faint redrawn RO·I·A cleared off its floor (--lift caught only part of it, so mark.py --clear),
the black point set (levels.py), the box 90 px round the two drones, the backdrop carried on
above and below, and the render's own logo laid quietly in the corner as on the cell before:

    python3 tools/archive-grade/mark.py $A/015-mj.jpg /tmp/mj-nologo.png 140 1615 560 1815 --clear
    python3 tools/archive-grade/levels.py /tmp/mj-nologo.png /tmp/mj-lev.png 0.055
    python3 tools/archive-grade/crop.py /tmp/mj-lev.png /tmp/mj-cell.jpg 280 -494 2000 2778 --extend
    python3 tools/archive-grade/mark.py $A/015.jpg /tmp/rota-nologo.jpg 105 1300 455 1470 \\
        --lift /tmp/rota-mark.npz
    python3 tools/archive-grade/mark.py /tmp/mj-cell.jpg $A/015-mj-cell.jpg \\
        --lay /tmp/rota-mark.npz 43 1372 0.66 --glow 0.4 --opacity 0.65
    sips -s format jpeg -s formatOptions 82 -Z 800 $A/015-mj-cell.jpg --out $A/015-mj-cell-small.jpg

Not kept: the same night the user had it on tracing paper on black (vellum.py), then went back to
the render, on tracing paper on white (album.py's docstring); 015-mj*.jpg are not in the repo
(the Midjourney file stays in the user's Downloads).

005's cell was first cut here from its graded loop and still (CRF 25: its grain, enlarged, made
CRF 20 heavier than the whole loop, 5.9 MB to 3.6). Cut so, its grain was enlarged 1.35 times
with the picture, coarse and heavy (the user: "그레인이 너무 크고 심해"); since later that day
motion.py cuts the same box before the grain (--box, its notes give the commands).

Needs Pillow (--extend numpy and scipy too); a video needs ffmpeg with libx264.
"""
import os
import shutil
import subprocess
import sys

from PIL import Image

SIZE = (1080, 1500)  # the cells' files' size (026.jpg, 005.jpg)

# carry_on: the rows at the edge it reads, the distance over which the backdrop's slope there
# (the grade's lens falloff, mostly) eases off, and over which the edge's own mottling fades
BAND, EASE, MIRROR = 56, 250, 48
EDGE = 2  # the file's outermost rows, left out and carried on over: darker (grade.py's blurs
          # at the edge: 015's first and last rows 1 and 2 % under the next), a line otherwise


def carry_on(a, n, seed):
    """n rows of a plain studio backdrop carried on past an image's edge: a (float, 0 to 1) the
    image's rows from that edge inward, the result's rows from it outward. Each column keeps the
    edge's color and its slope, easing off, so the falloff goes on as it was; the backdrop
    softer the farther out (blurred across, as a floor or a wall out of focus), so the edge's
    soft shadows and reflections fade out rather than run on as stripes; the edge's own mottling
    (not its grain) mirrored over the first rows, fading out, so there is no seam; and a fresh
    grain, grade.py's, as strong as the edge's own."""
    import numpy as np
    from scipy.ndimage import gaussian_filter, gaussian_filter1d
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    from grade import grain

    e = a[:BAND]
    t = np.arange(BAND, dtype=np.float32)
    mean = e.mean(0)
    k = (((t - t.mean())[:, None, None] * (e - mean)).sum(0) / ((t - t.mean()) ** 2).sum())
    c = mean - k * t.mean()  # each column's color at the edge
    k = gaussian_filter1d(k, 150, axis=0, mode='nearest')  # its change a row, inward
    d = np.arange(1, n + 1, dtype=np.float32)  # rows out from the edge

    levels = np.array([24, 48, 96, 192, 384], np.float32)
    soft = np.stack([gaussian_filter1d(c, s, axis=0, mode='nearest') for s in levels])
    at = np.interp(np.log(24 + 0.6 * d), np.log(levels), np.arange(len(levels)))
    lo = np.floor(at).astype(int)
    hi = np.minimum(lo + 1, len(levels) - 1)
    f = (at - lo)[:, None, None]
    out = soft[lo] * (1 - f) + soft[hi] * f
    out -= k[None] * (EASE * (1 - np.exp(-d / EASE)))[:, None, None]

    m = min(MIRROR, n, BAND)
    w = np.zeros(m, np.float32)
    w[:m] = 0.5 * (1 + np.cos(np.pi * np.arange(m) / m))
    inside = soft[0][None] + k[None] * np.arange(m, dtype=np.float32)[:, None, None]
    # the mottling only, its grain blurred away: a mirrored grain doubles the edge row's (a line)
    out[:m] += w[:m, None, None] * gaussian_filter(e[:m] - inside, (3, 3, 0), mode='nearest')

    def fine(x):
        L = x.mean(-1)
        return float((L - gaussian_filter(L, 1.5)).std())
    # clumps a little bigger than grade.py's default, so the grain keeps up with the file's own
    # when the cell is scaled down (measured on 015: as strong at 1, .58 and .4 of its size)
    grained = grain(out, {'grain': 0.05, 'grain_size': 1.1}, seed) - out
    scale = fine(e) / max(fine(grained + 0.5), 1e-6)
    return out + grained * scale


def extend(im, top, bottom, seed=15):
    """im with top and bottom rows of its backdrop carried on (carry_on) above and below it."""
    import numpy as np
    a = np.asarray(im, np.float32) / 255
    if top:
        a = a[EDGE:]
    if bottom:
        a = a[:-EDGE]
    parts = []
    if top:
        parts.append(carry_on(a, top + EDGE, seed)[::-1])
    parts.append(a)
    if bottom:
        parts.append(carry_on(a[::-1], bottom + EDGE, seed + 1))
    out = np.concatenate(parts)
    return Image.fromarray((np.clip(out, 0, 1) * 255 + 0.5).astype(np.uint8))


def find_ffmpeg():
    """As motion.py finds it."""
    if os.environ.get('FFMPEG'):
        return os.environ['FFMPEG']
    try:
        import imageio_ffmpeg
        return imageio_ffmpeg.get_ffmpeg_exe()
    except ImportError:
        pass
    if shutil.which('ffmpeg'):
        return shutil.which('ffmpeg')
    sys.exit('Needs ffmpeg with libx264: python3 -m pip install --user imageio-ffmpeg, '
             'or set FFMPEG to one.')


if __name__ == '__main__':
    black = '--black' in sys.argv
    extend_on = '--extend' in sys.argv
    args = [a for a in sys.argv[1:] if a not in ('--black', '--extend')]
    src, out = args[0], args[1]
    x, y, w, h = (int(v) for v in args[2:6])
    crf = args[6] if len(args) > 6 else '20'
    if abs(w / h - SIZE[0] / SIZE[1]) > 0.002:
        sys.exit(f'{w} x {h} is not the cell\'s 18:25 ({w / h:.4f}, not {SIZE[0] / SIZE[1]:.4f}).')
    if src.lower().endswith('.mp4'):
        subprocess.run([find_ffmpeg(), '-v', 'error', '-y', '-i', src,
                        '-vf', f'crop={w}:{h}:{x}:{y},scale={SIZE[0]}:{SIZE[1]}:flags=lanczos',
                        '-c:v', 'libx264', '-crf', crf, '-preset', 'slow', '-pix_fmt', 'yuv420p',
                        '-an', '-movflags', '+faststart', out], check=True)
    else:
        im = Image.open(src).convert('RGB')
        if extend_on:
            if x < 0 or x + w > im.width:
                sys.exit(f'--extend carries the backdrop on above and below: the box\'s sides '
                         f'must be in {src} ({im.width} wide).')
            top, bottom = max(0, -y), max(0, y + h - im.height)
            im, y = extend(im, top, bottom), y + top
        if not black and (x < 0 or y < 0 or x + w > im.width or y + h > im.height):
            sys.exit(f'The box runs off {src} ({im.width} x {im.height}); --black to allow it.')
        im.crop((x, y, x + w, y + h)).resize(SIZE, Image.LANCZOS).save(
            out, quality=92, subsampling=0, optimize=True, progressive=True)
    print(out)
