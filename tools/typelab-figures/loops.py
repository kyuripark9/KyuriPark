"""TypeLab's page: its features in use, as short muted loops (the site's GIFs), cut from the user's own demo
recording (~/Documents/Portfolio/Ai projects/TypeLab/ad/Amibes-Display-demo.mp4, 1920 x 1080, 30 fps: the
same recording the page's one-minute video is cut from, tools/typelab-figures/video.mjs).

Since 2026-12-13, after the user's Figma frame of the page (Portfolio — TypeLab page, "TypeLab — Desktop 1440"):
its six features as a checkerboard of cells and Export on a black band of its own, with "이 부분은 각 feature 를
사용하는 모습을 담은 gif 로 해줘" and, of Export, "family 선택해서 mac에 설치된 모습도 gif 로 보여줘".
On the page now only export (the whole screen, since the same day): the same day the cells' four cut from it (style, points, effects, library) were
made whole windows instead (tall.py, and a phone for effects), as the user asked that the screens not be cut
nor have paper over and under them; their shots are kept here.

    python3 tools/typelab-figures/loops.py [name ...] [--out FOLDER]

Each loop is one or more shots: a stretch of the recording (from, to, in seconds of it), played `speed` times
as fast, cropped to a box of it (x, y, w, h in its pixels) and fitted whole into the frame, on the frame's
`ground` (black for the export band's windows, each window's corners rounded as macOS draws them); one shot
crossfades into the next, and the last into the first, so it runs round with no jump. Nothing is drawn on:
the cursor, the windows and the app are the recording's. Writes assets/images/typelab/loop-NAME.mp4 (H.264,
yuv420p, BT.709, no sound, moov first) and loop-NAME.jpg (its first frame, the poster until it plays).

The phones in the grid are tools/tile-stage/phone.py's (typelab, and typelab --circle).
Needs an ffmpeg with libx264 (FFMPEG, or python3 -m pip install --user imageio-ffmpeg) and Pillow.
"""
import os
import subprocess
import sys

from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "../.."))
DEMO = os.path.expanduser("~/Documents/Portfolio/Ai projects/TypeLab/ad/Amibes-Display-demo.mp4")
OUT = os.path.join(ROOT, "assets/images/typelab")
FPS = 30
FADE = 12          # frames: one shot into the next, and the last back into the first

# (from, to, speed, box): the boxes are 16:10 where a cell shows a piece of the editor, or a window's own edges
LOOPS = {
    # Start from a style: the serif cards, lit by the welcome tour, the pointer going over them and Didone
    # picked ("Didone loaded in Couture"); from after the list's scroll, so the seam crossfades like for like
    "style": dict(size=(1280, 800), shots=[(11.7, 16.3, 1.0, (290, 270, 1140, 712))]),
    # Points: the Q with Only Q on, its tail's points picked and dragged out, the change kept
    "points": dict(size=(1280, 800), shots=[(127.0, 136.4, 1.5, (320, 225, 1100, 687))]),
    # Effects: the sample text, solid, then Halftone, its dots' size and spread dragged, and solid again
    "effects": dict(size=(1280, 800), shots=[(139.6, 151.0, 1.5, (295, 128, 960, 600))]),
    # My designs: the font just saved ("just now") among the others, the pointer going over them
    "library": dict(size=(1280, 800), shots=[(156.6, 159.45, 0.85, (166, 81, 1190, 744))]),
    # Export, then the Mac, the WHOLE SCREEN as recorded, never cut (since 2026-12-13, the user's ask, of the
    # windows cut out and fitted each its own size into an iPad: "아이패드 화면과 아이패드 제품 모양이
    # 안맞고 화면 크기가 계속 바뀌어. 전체화면을 녹화한걸로 다시 녹화해줘"): five styles picked, Download,
    # "5 fonts exported"; Finder opens and the recording's own camera moves in on it; the zip opened, its
    # fonts; macOS's font preview, a style picked, Install; Font Book with Amibes Display in it. One run of
    # the recording, faster where little happens: shots that start where the one before ends join with no
    # fade, so only the loop's seam crossfades. From 164.6, not 163.4: the window's previews draw
    # themselves about a second after it opens. Shown in an iPad on the page: tools/tile-stage/tablet.py.
    "export": dict(size=(1440, 810), shots=[
        (164.6, 172.6, 1.6, (0, 0, 1920, 1080)),
        (172.6, 175.6, 2.0, (0, 0, 1920, 1080)),
        (175.6, 197.6, 2.8, (0, 0, 1920, 1080)),
        (197.6, 207.4, 2.4, (0, 0, 1920, 1080)),
    ]),
}


def ffmpeg():
    if os.environ.get("FFMPEG"):
        return os.environ["FFMPEG"]
    try:
        import imageio_ffmpeg
        return imageio_ffmpeg.get_ffmpeg_exe()
    except ImportError:
        sys.exit("Needs ffmpeg with libx264: python3 -m pip install --user imageio-ffmpeg, or set FFMPEG to one.")


def shot(ff, t0, t1, speed, box, size, ground, radius):
    """The shot's frames at FPS, its box fitted whole into size, on ground."""
    x, y, w, h = box
    k = min(size[0] / w, size[1] / h)
    fw, fh = round(w * k / 2) * 2, round(h * k / 2) * 2
    vf = (f"crop={w}:{h}:{x}:{y},scale={fw}:{fh}:flags=lanczos,"
          f"setpts=(PTS-STARTPTS)/{speed},fps={FPS}")
    raw = subprocess.run([ff, "-loglevel", "error", "-ss", str(t0), "-to", str(t1), "-i", DEMO, "-vf", vf,
                          "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], check=True, capture_output=True).stdout
    n = len(raw) // (fw * fh * 3)
    mask = None
    if radius:
        r = round(radius * k)
        q = 4
        big = Image.new("L", (fw * q, fh * q), 0)
        ImageDraw.Draw(big).rounded_rectangle((0, 0, fw * q - 1, fh * q - 1), r * q, fill=255)
        mask = big.resize((fw, fh), Image.LANCZOS)
    out = []
    for i in range(n):
        im = Image.frombytes("RGB", (fw, fh), raw[i * fw * fh * 3:(i + 1) * fw * fh * 3])
        frame = Image.new("RGB", size, ground)
        frame.paste(im, ((size[0] - fw) // 2, (size[1] - fh) // 2), mask)
        out.append(frame)
    return out


def make(name, spec, ff, folder):
    size, ground = spec["size"], spec.get("ground", (254, 245, 236))
    seq, last = [], None
    for s in spec["shots"]:
        t0, t1, speed, box = s[:4]
        frames = shot(ff, t0, t1, speed, box, size, ground, s[4] if len(s) > 4 else 0)
        if seq and t0 == last:  # a shot that runs on from the one before: joined, no fade
            pass
        elif seq:  # crossfade into the shot: its first FADE frames over the last FADE of the one before
            for i in range(FADE):
                seq[-FADE + i] = Image.blend(seq[-FADE + i], frames[i], (i + 1) / (FADE + 1))
            frames = frames[FADE:]
        seq += frames
        last = t1
    # the loop's seam: its last FADE frames run into its first FADE, and it starts after them
    for i in range(FADE):
        seq[-FADE + i] = Image.blend(seq[-FADE + i], seq[i], (i + 1) / (FADE + 1))
    seq = seq[FADE:]
    base = os.path.join(folder, f"loop-{name}")
    enc = subprocess.Popen([ff, "-loglevel", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24",
                            "-s", f"{size[0]}x{size[1]}", "-r", str(FPS), "-i", "-",
                            "-vf", "scale=out_color_matrix=bt709:out_range=tv",
                            "-c:v", "libx264", "-preset", "slow", "-crf", "20", "-pix_fmt", "yuv420p",
                            "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
                            "-movflags", "+faststart", "-an", base + ".mp4"], stdin=subprocess.PIPE)
    for im in seq:
        enc.stdin.write(im.tobytes())
    enc.stdin.close()
    if enc.wait():
        sys.exit(f"{name}: the encoder failed")
    seq[0].save(base + ".jpg", quality=88)
    print(f"{base}.mp4  {len(seq) / FPS:.1f} s  {os.path.getsize(base + '.mp4') / 1e6:.1f} MB")


def main():
    args = sys.argv[1:]
    folder = OUT
    if "--out" in args:
        i = args.index("--out")
        folder = os.path.abspath(args[i + 1])
        del args[i:i + 2]
        os.makedirs(folder, exist_ok=True)
    if not os.path.exists(DEMO):
        sys.exit(f"No recording at {DEMO}")
    ff = ffmpeg()
    for name in args or LOOPS:
        make(name, LOOPS[name], ff, folder)


if __name__ == "__main__":
    main()
