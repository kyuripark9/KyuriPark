"""Palette's cell on Archive: its walkthrough playing on a phone on the black stage (README.md here,
Palette's phone). Since 2026-11-29, the user's ask, with the cell of its phone among tubes in a
sky (010) and TypeLab's tile: "이 gif 대신에, ... 위에 비디오를 보여주는 폰 화면을 틀어줘. ...
예를 들어 이렇게".

    python3 tools/tile-stage/phone.py                       (or --out /some/folder, to compare)

Writes assets/images/archive/026.jpg (the still, 1080 x 1500: the screen at START) and 026.mp4 (the
whole recording on the phone, 2:08, 1080 x 1500, 30 fps, H.264, silent, opening on the still and
running round to it, its intro coming last). The phone is stage.html's (?device=phone), rendered
once (render.mjs phone); the recording is laid into its screen's shape (mask.png), at the screen's
size (540 x 1167 from the recording's 592 x 1280, so it stays sharp). Reads the recording from
~/Documents/Portfolio/Sejong/palette (or PALETTE_VIDEO). Needs Google Chrome, the node make.py
uses, and an ffmpeg with libx264 (as make.py finds it).
"""
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile

os.environ.setdefault("CDP_PORT", "9392")  # not make.py's, so both can run at once
import make  # noqa: E402  (its Chrome, node and ffmpeg)

VIDEO = os.environ.get("PALETTE_VIDEO", os.path.expanduser(
    "~/Documents/Portfolio/Sejong/palette/ＵＩ ｖｉｄｅｏ.mp4"))  # "ＵＩ ｖｉｄｅｏ.mp4"
START = 29.6  # s: Network, its matching grid (Vivid Resonance, Words We Weave), no callout over it
SCALE = 1.5   # stage.html's 720 x 1000 at 1.5: 1080 x 1500
OUT = "assets/images/archive/026"


def main():
    args = sys.argv[1:]
    base = os.path.join(make.ROOT, OUT)
    if "--out" in args:
        folder = os.path.abspath(args[args.index("--out") + 1])
        os.makedirs(folder, exist_ok=True)
        base = os.path.join(folder, os.path.basename(OUT))
    if not os.path.exists(VIDEO):
        sys.exit(f"No recording at {VIDEO} (set PALETTE_VIDEO).")
    ff = make.find_ffmpeg()
    work = tempfile.mkdtemp(prefix="tile-phone-")
    chrome = make.start_chrome(work)
    try:
        print("phone, ", end="", flush=True)
        make.node(os.path.join(make.HERE, "render.mjs"), "phone", "-", work, str(SCALE))
    finally:
        chrome.kill()
        chrome.wait()
    try:
        with open(os.path.join(work, "screen.json")) as f:
            s = json.load(f)
        body, mask = (os.path.join(work, n) for n in ("body.png", "mask.png"))
        # the recording at the screen's size, begun at START and run round to it; laid on the
        # phone through the screen's shape
        graph = (f"[2:v]fps=30,scale={s['w']}:{s['h']}:flags=lanczos,setsar=1,split[a][b];"
                 f"[a]trim=start={START},setpts=PTS-STARTPTS[a1];"
                 f"[b]trim=end={START},setpts=PTS-STARTPTS[b1];"
                 f"[a1][b1]concat=n=2:v=1:a=0,pad=iw+{s['x']}:ih+{s['y']}:{s['x']}:{s['y']}:black,"
                 f"pad=1080:1500:0:0:black[v];"
                 f"[1:v]format=gray[m];[v][m]alphamerge=shortest=1[va];"
                 f"[0:v][va]overlay=0:0:shortest=1:format=auto,format=yuv420p[out]")
        inputs = ["-framerate", "30", "-loop", "1", "-i", body,
                  "-framerate", "30", "-loop", "1", "-i", mask, "-i", VIDEO]
        # the phone's images loop forever: the loop ends with the recording, frame for frame
        probe = subprocess.run([ff, "-hide_banner", "-i", VIDEO], capture_output=True, text=True)
        h, m, sec = re.search(r"Duration: (\d+):(\d+):([\d.]+)", probe.stderr).groups()
        frames = int((int(h) * 3600 + int(m) * 60 + float(sec)) * 30)
        print(f"encoding {frames} frames, ", end="", flush=True)
        subprocess.run([ff, "-loglevel", "error", "-y", *inputs, "-filter_complex", graph,
                        "-map", "[out]", "-frames:v", str(frames), "-c:v", "libx264",
                        "-preset", "slow", "-crf", "24", "-movflags", "+faststart", "-an",
                        base + ".mp4"], check=True)
        print("still", flush=True)
        png = os.path.join(work, "still.png")
        subprocess.run([ff, "-loglevel", "error", "-y", *inputs, "-filter_complex", graph,
                        "-map", "[out]", "-frames:v", "1", png], check=True)
        subprocess.run(["sips", "-s", "format", "jpeg", "-s", "formatOptions", "88", png,
                        "--out", base + ".jpg"], check=True, capture_output=True)
    finally:
        shutil.rmtree(work, ignore_errors=True)


if __name__ == "__main__":
    main()
