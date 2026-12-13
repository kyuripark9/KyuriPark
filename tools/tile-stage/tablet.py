"""TypeLab's Export band: its loop playing on an iPad, seen straight on, on the black stage.

    python3 tools/tile-stage/tablet.py              (or --out /some/folder, to compare)

Since 2026-12-13, TypeLab's page (the user's asks, of the Export band, a window on black: "같은
형태의 모니터 안에 있도록", then, of the hero's iMac drawn round it, "모니터가 정면으로 보이는
아이패드로"). The iPad is stage.html's (?device=tablet: an iPad Pro 11" on its side, its screen
square to us, the phone's body and light), rendered once (render.mjs phone - OUT 1.5 tablet); the
loop, tools/typelab-figures/loops.py's loop-export.mp4 (1440 x 810: the whole screen as recorded,
never cut, the user's ask: "전체화면을 녹화한걸로 다시 녹화해줘"), is laid into its screen's shape
(mask.png) at its own size: the screen is 1440 x 810 at 1.5x, the loop's own 16:9, so the loop is
drawn pixel for pixel and fills it, the same size all through. Its bezel a hairline,
6 px (the user's ask: "검은 테두리 부분을 아주 얇게, 기기가 거의 티가 안나게"). Writes
assets/images/typelab/stage-tablet-export.mp4 (2400 x 1500, 30 fps, H.264, silent, moov first) and
.jpg (its first frame, the still). Needs Google Chrome, the node make.py uses, and an ffmpeg with
libx264 (as make.py finds them).
"""
import json
import os
import shutil
import subprocess
import sys
import tempfile

os.environ.setdefault("CDP_PORT", "9393")  # not make.py's or phone.py's, so all can run at once
import make  # noqa: E402  (its Chrome, node and ffmpeg)

SCALE = 1.5   # stage.html's tablet stage, 1600 x 1000, at 1.5: 2400 x 1500
LOOP = "assets/images/typelab/loop-export.mp4"
OUT = "assets/images/typelab/stage-tablet-export"


def main():
    args = sys.argv[1:]
    base = os.path.join(make.ROOT, OUT)
    if "--out" in args:
        folder = os.path.abspath(args[args.index("--out") + 1])
        os.makedirs(folder, exist_ok=True)
        base = os.path.join(folder, os.path.basename(OUT))
    ff = make.find_ffmpeg()
    work = tempfile.mkdtemp(prefix="tile-tablet-")
    chrome = make.start_chrome(work)
    try:
        print("tablet, ", end="", flush=True)
        make.node(os.path.join(make.HERE, "render.mjs"), "phone", "-", work, str(SCALE), "tablet")
    finally:
        chrome.kill()
        chrome.wait()
    try:
        with open(os.path.join(work, "screen.json")) as f:
            s = json.load(f)
        W, H = round(1600 * SCALE), round(1000 * SCALE)
        # the loop fitted to the screen's width, the screen's black over and under it, in its place
        graph = (f"[2:v]scale={s['w']}:-2:flags=lanczos,format=rgb24,"
                 f"pad={s['w']}:{s['h']}:0:(oh-ih)/2:black,"
                 f"pad={W}:{H}:{s['x']}:{s['y']}:black[v];"
                 f"[1:v]format=gray[m];[v][m]alphamerge=shortest=1[va];"
                 f"[0:v][va]overlay=0:0:shortest=1:format=auto,format=yuv420p[out]")
        inputs = ["-framerate", "30", "-loop", "1", "-i", os.path.join(work, "body.png"),
                  "-framerate", "30", "-loop", "1", "-i", os.path.join(work, "mask.png"),
                  "-i", os.path.join(make.ROOT, LOOP)]
        print("encoding, ", end="", flush=True)
        subprocess.run([ff, "-loglevel", "error", "-y", *inputs, "-filter_complex", graph,
                        "-map", "[out]", "-c:v", "libx264", "-preset", "slow", "-crf", "20",
                        "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
                        "-movflags", "+faststart", "-an", base + ".mp4"], check=True)
        print("still", flush=True)
        png = os.path.join(work, "still.png")
        subprocess.run([ff, "-loglevel", "error", "-y", *inputs, "-filter_complex",
                        graph.replace(",format=yuv420p[out]", "[out]"),
                        "-map", "[out]", "-frames:v", "1", png], check=True)
        subprocess.run(["sips", "-s", "format", "jpeg", "-s", "formatOptions", "88", png,
                        "--out", base + ".jpg"], check=True, capture_output=True)
        print(f"{base}.mp4  {os.path.getsize(base + '.mp4') / 1e6:.1f} MB")
    finally:
        shutil.rmtree(work, ignore_errors=True)


if __name__ == "__main__":
    main()
