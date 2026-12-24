# TypeLab's displays

The display in the dark on TypeLab's cover and in its last row, rendered in Blender's Cycles, the app's own
film on its screen (assets/images/typelab/dark-cover, dark-cover-tall, dark-library), and on its tile on Home (dark-tile).

Needs Python 3.13 with `bpy==5.3.1 pillow numpy imageio-ffmpeg` in an environment of its own.

1. The app's screen, frame by frame: `tools/tile-stage/capture.mjs typelab FRAMES 2` (cover) or
   `typelab-library` (last row), through `make.py`'s Chrome.
2. `python set.py v=cover w=3360 h=1600 n=110 shot=FRAMES/0000.jpg out=W.png`, and again with `mask=1 out=MW.png`.
   The tall cover: `w=1170 h=2532`. The last row: `v=library w=2880 h=1371`.
   Home's tile: `v=cover lens=85 w=2160 h=2000`, and `whole` at the end of films.py's arguments.
   Renders wait for each other (a lock in set.py), so leave time for the queue: three at once crashed the Mac.
3. `python films.py FRAMES W.png MW.png W.json OUT` writes OUT.jpg and OUT.mp4 and prints the numbers for
   `.tlab-shot` in site/src/styles/typelab.css.
4. The film goes to site/public/v/typelab under its hash, its entry in site/src/data/videos.json.

The light is `scene.py`; `glow.py` is the lens's spread of light and the grain.
