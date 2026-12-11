"""A slideshow video with every scene held as long as its first one, for the Editorial page's
gallery (since 2026-12-10, the user's ask for the Mock & Proper reel: "모든 장면이 같은 [the first
scene's] 길이의 시간동안 진행되게"). Its five scenes are stills, cut at 1.95, 1.38, 1.5, 1.28 and
0.88 s; each was then 1.95 s, 9.75 s in all, and is 1.75 s since, 8.75 s (the user's ask, the
same evening: "아주 조금만 더 빨리"), then 1.6 s, 8 s (the same ask again): --hold=SECONDS
holds each scene that long instead.

Finds the cuts (where a frame differs from the one before by more than CUT, on a mean of 0-255),
takes each scene's middle frame, as decoded, and holds it for the first scene's number of frames
(or --hold's, rounded to a whole frame), at the source's frame rate. Encoded as H.264, crf 20,
keyframes only at the cuts, moov first, silent: visually the source (PSNR over 50 dB against its
frames), about 3 MB.

    python3 tools/editorial/even.py ~/Documents/Portfolio/Mock\\&Proper.mp4 \\
        assets/images/pieces/editorial-mock-proper.mp4 --hold=1.6

Only for a video whose scenes are stills: one that moves within a scene would stop moving.
Needs numpy and ffmpeg with libx264 (FFMPEG, imageio-ffmpeg, or one on the PATH).
"""
import os
import shutil
import subprocess
import sys
import tempfile

import numpy as np

CUT = 8          # mean change, 0-255, between two frames that marks a cut
W, H = 230, 288  # the size frames are compared at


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
    sys.exit("Needs ffmpeg with libx264: python3 -m pip install --user imageio-ffmpeg, "
             "or set FFMPEG to one.")


def main(src, out, hold_s=None):
    ff = find_ffmpeg()
    info = subprocess.run([ff, "-hide_banner", "-i", src], capture_output=True, text=True).stderr
    fps = next(w.split()[0] for w in info.split(",") if w.strip().endswith(" fps"))
    raw = subprocess.run([ff, "-v", "error", "-i", src, "-vf", f"scale={W}:{H},format=gray",
                          "-f", "rawvideo", "-pix_fmt", "gray", "-"], capture_output=True,
                         check=True).stdout
    frames = np.frombuffer(raw, np.uint8).reshape(-1, H, W).astype(np.int16)
    change = np.abs(np.diff(frames, axis=0)).mean(axis=(1, 2))
    cuts = [0, *(int(i) + 1 for i in np.nonzero(change > CUT)[0]), len(frames)]
    hold = round(hold_s * float(fps)) if hold_s else cuts[1] - cuts[0]
    print(f"{len(cuts) - 1} scenes, frames {cuts}; each now {hold} frames at {fps} fps")
    with tempfile.TemporaryDirectory() as tmp:
        lines = []
        for k, (a, b) in enumerate(zip(cuts, cuts[1:])):
            still = os.path.join(tmp, f"{k}.png")
            subprocess.run([ff, "-v", "error", "-y", "-i", src, "-vf",
                            f"select=eq(n\\,{(a + b) // 2})", "-frames:v", "1", "-update", "1",
                            still], check=True)
            lines += [f"file '{still}'"] * hold
        seq = os.path.join(tmp, "seq.txt")
        with open(seq, "w") as f:
            f.write("\n".join(lines) + "\n")
        subprocess.run([ff, "-v", "error", "-y", "-f", "concat", "-safe", "0", "-r", fps,
                        "-i", seq, "-c:v", "libx264", "-preset", "slow", "-tune", "stillimage",
                        "-crf", "20", "-g", str(len(lines)), "-pix_fmt", "yuv420p",
                        "-vf", "scale=out_color_matrix=bt709:out_range=tv",
                        "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
                        "-color_range", "tv", "-movflags", "+faststart", "-an", out], check=True)
    print(out)


if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if not a.startswith("--hold=")]
    holds = [float(a.split("=", 1)[1]) for a in sys.argv[1:] if a.startswith("--hold=")]
    if len(args) != 2:
        sys.exit("usage: even.py SOURCE.mp4 OUT.mp4 [--hold=SECONDS]")
    main(*args, holds[-1] if holds else None)
