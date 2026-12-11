"""Clack's project page, made from Clack itself (README.md here):

    python3 tools/clack/make.py hero [--capture]   the first screen's loop: the ten materials, one stroke round them
    python3 tools/clack/make.py stills             the pictures under it, from Clack and its history
    python3 tools/clack/make.py embed              Clack, to play on the page (assets/prototypes/clack)

hero: capture.mjs hero's frames (with --capture, made first, in a headless Chrome on CDP_PORT; see
capture.mjs), each material's last C frames crossfaded into its first so it loops (the picture healing
back where the stroke went), laid five over five as on the first screen, encoded as materials.mp4 and its
still materials.jpg (the stroke along the bottom row, the top one still healing) in assets/images/clack/.
stills: see stills() below. embed: the Keyboard repo's extension/build.sh into a temporary folder, and its
clack.html (as index.html), clack.js and fonts/ into assets/prototypes/clack/: Clack as its browser
extension carries it, its fonts its own, asking nothing of any other site."""
import os
import shutil
import subprocess
import sys
import tempfile

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
KEYBOARD = os.path.expanduser("~/Documents/Portfolio/Ai projects/Keyboard")
NODE = os.path.expanduser("~/Documents/Portfolio/Ai projects/TypeLab/.tools/node/bin/node")
IDS = ["slime", "cyano", "bubble", "wax", "thock", "gummy", "pudding", "soap", "snow", "sugar"]
N, C = 210, 12            # the loop's frames (7 s at 30 fps, a round of the stroke), and those crossfaded into its start
CELL = (480, 560)         # a material's cell on the first screen, in the loop's pixels
STILL = 120               # the still: the stroke along the bottom row, the top one still healing


def find_ffmpeg():
    if os.environ.get("FFMPEG"):
        return os.environ["FFMPEG"]
    try:
        import imageio_ffmpeg
        return imageio_ffmpeg.get_ffmpeg_exe()
    except ImportError:
        pass
    if shutil.which("ffmpeg"):
        return shutil.which("ffmpeg")
    sys.exit("Needs ffmpeg with libx264: python3 -m pip install --user imageio-ffmpeg, or set FFMPEG to one.")


def frame(frames, n):
    """The loop's frame n: the ten cells, each crossfaded from its last C frames into its first."""
    W, H = CELL
    out = Image.new("RGB", (W * 5, H * 2))
    for k, id_ in enumerate(IDS):
        im = Image.open(os.path.join(frames, id_, f"{n:04d}.jpg")).convert("RGB").resize(CELL, Image.LANCZOS)
        if n < C:
            tail = Image.open(os.path.join(frames, id_, f"{N + n:04d}.jpg")).convert("RGB").resize(CELL, Image.LANCZOS)
            a = (n + 1) / (C + 1)
            a = a * a * (3 - 2 * a)
            im = Image.blend(tail, im, a)
        out.paste(im, ((k % 5) * W, (k // 5) * H))
    return out


def hero(capture):
    work = tempfile.mkdtemp(prefix="clack-hero-")
    frames = os.environ.get("CLACK_FRAMES") or os.path.join(work, "frames")
    try:
        if capture:
            subprocess.run([NODE, os.path.join(HERE, "capture.mjs"), "hero", frames], check=True)
        out = os.path.join(ROOT, "assets/images/clack")
        W, H = CELL[0] * 5, CELL[1] * 2
        ff = subprocess.Popen([find_ffmpeg(), "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
                               "-s", f"{W}x{H}", "-r", "30", "-i", "-", "-c:v", "libx264", "-preset", "slow",
                               "-crf", os.environ.get("CRF", "26"), "-tune", "grain", "-pix_fmt", "yuv420p",
                               "-movflags", "+faststart", "-an", os.path.join(out, "materials.mp4")],
                              stdin=subprocess.PIPE)
        for n in range(N):
            im = frame(frames, n)
            ff.stdin.write(im.tobytes())
            if n == STILL:
                im.save(os.path.join(out, "materials.jpg"), quality=88, optimize=True, progressive=True)
        ff.stdin.close()
        if ff.wait():
            sys.exit("ffmpeg failed")
        for f in ("materials.mp4", "materials.jpg"):
            print(f, os.path.getsize(os.path.join(out, f)) // 1024, "KB")
    finally:
        shutil.rmtree(work, ignore_errors=True)


def embed():
    work = tempfile.mkdtemp(prefix="clack-embed-")
    try:
        build = os.path.join(work, "build")
        subprocess.run(["bash", os.path.join(KEYBOARD, "extension/build.sh"), build], check=True)
        dest = os.path.join(ROOT, "assets/prototypes/clack")
        shutil.rmtree(dest, ignore_errors=True)
        os.makedirs(dest)
        shutil.copy(os.path.join(build, "clack.html"), os.path.join(dest, "index.html"))
        shutil.copy(os.path.join(build, "clack.js"), os.path.join(dest, "clack.js"))
        shutil.copytree(os.path.join(build, "fonts"), os.path.join(dest, "fonts"))
        print("Clack in", os.path.relpath(dest, ROOT))
    finally:
        shutil.rmtree(work, ignore_errors=True)


# the pictures under the first screen: (file, how capture.mjs makes it, its width at most, JPEG quality)
CLOSE = [("close-soap.jpg", "soap"), ("close-snow.jpg", "snow"), ("close-thock.jpg", "thock")]
# Wax Ball's looks, oldest first, each the commit where it had that look (the last: Clack now)
LOOKS = ["5cb0525", "2cd0539", "ad6f302", "e84d77b", "70eb44c", None]
# the first versions, a keyboard: 딸깍 (its first commit), and that day's clack with realistic keycaps
FIRST = [("first-ddalkkak.jpg", "b47c58a"), ("first-keyboard.jpg", "7019341")]
STORE = [("extension-writing.jpg", "1"), ("extension-play.jpg", "2"), ("extension-done.jpg", "3")]


def jpg(src, dst, quality=88, width=None):
    im = Image.open(src).convert("RGB")
    if width and im.width > width:
        im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
    im.save(dst, quality=quality, optimize=True, progressive=True)
    print(os.path.relpath(dst, ROOT), im.size)


def stills():
    """The page's other pictures, all from Clack itself: three materials close (still), Wax Ball's
    looks from the Keyboard repo's history (look), its first versions (first), and the browser
    extension as its store pictures show it, the browser alone (store, the repo served here)."""
    import functools
    import http.server
    import threading
    work = tempfile.mkdtemp(prefix="clack-stills-")
    out = os.path.join(ROOT, "assets/images/clack")
    node = lambda *a: subprocess.run([NODE, os.path.join(HERE, "capture.mjs"), *a], check=True)

    def at(commit):
        """The Keyboard repo's index.html as it was at commit, in the work folder."""
        if not commit:
            return os.path.join(KEYBOARD, "index.html")
        path = os.path.join(work, commit, "index.html")
        os.makedirs(os.path.dirname(path), exist_ok=True)
        with open(path, "wb") as f:
            f.write(subprocess.run(["git", "-C", KEYBOARD, "show", f"{commit}:index.html"],
                                   capture_output=True, check=True).stdout)
        return path
    try:
        for name, id_ in CLOSE:
            node("still", work, id_, "480", "720", "1.9")
            jpg(os.path.join(work, f"{id_}.jpg"), os.path.join(out, name))
        for k, commit in enumerate(LOOKS, 1):
            node("look", work, at(commit), "wax")
            jpg(os.path.join(work, "wax.jpg"), os.path.join(out, f"wax-{k}.jpg"))
        for name, commit in FIRST:
            node("first", work, at(commit))
            jpg(os.path.join(work, "first.jpg"), os.path.join(out, name), 85, 2400)
        handler = functools.partial(type("Quiet", (http.server.SimpleHTTPRequestHandler,),
                                         {"log_message": lambda *a: None}), directory=KEYBOARD)
        server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            for name, shot in STORE:
                node("store", work, shot, f"http://clack.localhost:{server.server_address[1]}")
                jpg(os.path.join(work, f"store-{shot}.png"), os.path.join(out, name))
        finally:
            server.shutdown()
    finally:
        shutil.rmtree(work, ignore_errors=True)
    print("Then: python3 build.py images, for their smaller copies.")


if __name__ == "__main__":
    what = sys.argv[1:2]
    if what == ["hero"]:
        hero("--capture" in sys.argv)
    elif what == ["embed"]:
        embed()
    elif what == ["stills"]:
        stills()
    else:
        sys.exit(__doc__)
