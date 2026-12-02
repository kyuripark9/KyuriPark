"""Cut a closer framing out of an Archive image (or its loop) for its cell: a box of the file, in
the cell's 18:25, scaled to 1080 x 1500. The cell shows the box; the lightbox still shows the
whole file ("cell" and "cellMotion" in content/archive.json, grid_cell in build.py).

    python3 tools/archive-grade/crop.py SRC OUT X Y W H [CRF] [--black]

X, Y, W, H: the box in SRC's pixels, W / H the cell's 18 / 25. SRC an image, or a video (.mp4),
cut frame by frame into an H.264 loop (silent, moov first, as the cells' loops are; CRF 20
unless given), with the ffmpeg motion.py finds (FFMPEG, imageio-ffmpeg, or one on the PATH).
--black lets an image's box run past its edges, the part past them black (for a thing on black,
as 011's board).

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
    python3 tools/archive-grade/crop.py $A/003.webp $A/003-cell.jpg  401 129 1303 1810     # the pavilion and its figure
    python3 tools/archive-grade/crop.py $A/004.webp $A/004-cell.jpg  343 200  962 1336     # both models, the hedge cut
    for f in 011 002 003 004; do
        sips -s format jpeg -s formatOptions 82 -Z 800 $A/$f-cell.jpg --out $A/$f-cell-small.jpg
    done

011 was first the board's left (19 0 1332 1850, zoom 1.43); then "크롭 줄여줘" (the user, with
that cell): the whole board, its sides at the cell's (86 -190 1748 2428, zoom 1.09 over the
board shown whole), the black above and below it its own ground carried on; then "조금만 더
크롭해줘": zoom 1.19, the top row whole, the bottom row's last phone off the right edge.

026, Palette on a phone, had one too (026.jpg and 026.mp4, 97 135 887 1232: the phone top to
foot), until it was taken out of Archive the same day; its files not kept.

005's cell was first cut here from its graded loop and still (CRF 25: its grain, enlarged, made
CRF 20 heavier than the whole loop, 5.9 MB to 3.6). Cut so, its grain was enlarged 1.35 times
with the picture, coarse and heavy (the user: "그레인이 너무 크고 심해"); since later that day
motion.py cuts the same box before the grain (--box, its notes give the commands).

Needs Pillow; a video needs ffmpeg with libx264.
"""
import os
import shutil
import subprocess
import sys

from PIL import Image

SIZE = (1080, 1500)  # the cells' files' size (026.jpg, 005.jpg)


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
    args = [a for a in sys.argv[1:] if a != '--black']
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
        if not black and (x < 0 or y < 0 or x + w > im.width or y + h > im.height):
            sys.exit(f'The box runs off {src} ({im.width} x {im.height}); --black to allow it.')
        im.crop((x, y, x + w, y + h)).resize(SIZE, Image.LANCZOS).save(
            out, quality=92, subsampling=0, optimize=True, progressive=True)
    print(out)
