# Clack's page, from Clack itself

Clack's page opens on its Work tile's MacBook (`tools/tile-stage/make.py clack-page`,
`stage-page.mp4`). Everything else on it is made here, from Clack (the Keyboard repo,
`~/Documents/Portfolio/Ai projects/Keyboard`) and its git history, with a headless Chrome over
CDP (TypeLab's `tools/browser/chrome.sh` and `cdp.mjs`) and an ffmpeg with libx264
(`python3 -m pip install --user imageio-ffmpeg`, or `FFMPEG`):

```sh
cd ~/Documents/Portfolio/"Ai projects/TypeLab" && CDP_PORT=9391 sh tools/browser/chrome.sh
cd "<portfolio>"
CDP_PORT=9391 python3 tools/clack/make.py hero --capture   # materials.mp4 + materials.jpg (about 4 min)
CDP_PORT=9391 python3 tools/clack/make.py stills           # close-*, wax-1..6, first-*, extension-*
python3 tools/clack/make.py embed                          # assets/prototypes/clack
python3 build.py images                                    # the stills' smaller copies
cd ~/Documents/Portfolio/"Ai projects/TypeLab" && CDP_PORT=9391 sh tools/browser/chrome.sh stop
```

- **hero**: each material in a window of its own (480 x 560 at 1.25x, Clack's words and arrows
  hidden), on a virtual clock, played by one closed stroke going round the ten as the first
  screen lays them (five over five: along the top, down through 05, back along the bottom, up
  through 06), 7 s a round. Each window gets the part of the stroke over it, and Clack's ring
  cursor just past its edges, so the ring runs on from one into the next. The second round is the
  loop (the first warms the materials up), its end crossfaded into its start over 12 frames.
  2400 x 1120, CRF 26 (`CRF` to change).
- **stills**: (on the page since 2026-12-11's third ask: only the extension's three, the steps;
  the rest kept for later) Soap Cutting, Squeaky Snow and Thocky Keys close (480 x 720 at 2x, after a stroke);
  Wax Ball at the commits of six of its looks (`LOOKS` in make.py: cell foam, pebbles, line print,
  towers, halftone, and now: lime on lavender), the picture only; the first two versions, 딸깍 and
  that day's keyboard with realistic keycaps (`FIRST`), whole; the extension from the repo's
  `store/frame.html`, the browser alone on the site's paper, while an answer is written and when
  it's done, and the store's second picture between them, played on ChatGPT (`STORE`).
- **embed**: the repo's `extension/build.sh` into a temporary folder, its `clack.html` (as
  `index.html`), `clack.js` and `fonts/` into `assets/prototypes/clack/`. Run it again after
  Clack changes. The page's buttons switch it through its own `__clack` (`main.js`).
