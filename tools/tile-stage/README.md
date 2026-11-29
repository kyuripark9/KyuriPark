# Tile stage

Makes Work's tile images (README's Thumbnail rule, Stage): every work on one black stage,
under one light, doing its one thing, so the grid reads as one wall, as gougoucore.com's does.

- **Work that is a screen** (`stage.html`): a MacBook seen from nearly level, the eye at its
  deck's height, its keyboard only a sliver, its metal edges catching one light from the right in crisp white lines (Clack), or an iMac seen from a little above, no keyboard (TypeLab), both as
  wide as each other and on one baseline (both a little bigger since 2026-11-29, the user's ask:
  "typelab과 clack의 컴퓨터 크기를 아주조금씩 더 키워줘"; `--k` in `stage.html`), straight on in a pure black room; or a phone
  standing upright. No light hangs in the air: the screen lights only the machine itself, its
  keys and deck, its stand's foot, in the screen's own colours, and shows a faint pixel grid, so
  it reads as a lit screen without a glow round it (not on TypeLab's iMac or Clack's MacBook:
  no grid or grain on their screens, and no grade on their tiles on the site, `"grade": "clean"`;
  the user's asks, 2026-11-28, they dimmed the screens and got in the way). The screen is the real app, captured frame by
  frame (`capture.mjs`), with its cursor where it has one (a hand on gougoucore's tiles; drawn by
  `stage.html` for TypeLab, since a headless screen has none). (The phone still has its earlier
  light round it in the air.)
- **Work that is printed** (`print.html`): the prints lying on the black table under a light
  from above, seen from above, in a stack; every so often the top one is drawn away toward
  you, out of the light, and the next lies under it.
- **Work that is a book** (`book.html`; Editorial Collection's tile until 2026-11-28, now its
  posters, below): the book lying open on the same black table under the
  same light, seen from above, after gougoucore.com's magazine tile. No page turns: a spread, then
  the next, cut like a GIF's frames, each as if copied by hand on its own, so the book never lies
  quite the same (a little moved and turned, its pages rising off the spine more or less, their
  edges fanning out at the sides more or less; `seed` in its SETUPS picks the set). The pages are
  the book's own print files.
- **Work that can't be shown** (`globe.html`; NBCUniversal's, shown on request only: the
  site's README, Locked projects): an object on the same stage that says where the work was
  done. Since 2026-11-28 (the user's ask: the wire globe on a desk stand, drawn, read as a
  drawing and not as Universal), the globe that stands at a theme park's gate, built in 3D
  (three.js r147, its classic build, here) and lit: a lattice of flat steel straps, the land as
  steel plates on it (Natural Earth 1:110m, public domain), caps at the poles; the word
  UNIVERSAL in solid steel letters standing in front of it on a ring held by three legs, in
  the site's own face (Source Serif Text 500, not the brand's lettering; no logo); a low round
  plinth. The globe turns inside the ring, the word holds still; the light pools on the floor,
  the lattice's shadows turning in it. A quarter turn in 6 s (the user's asks: faster, as
  gougoucore.com's turning objects, then slower than their turn in about 5 s, twice), so its
  loop is a whole turn, 24 s, 720 frames (`frames` in `make.py`, `FRAMES` in the page): the
  land comes round only once a turn. Its letters and land are in `globe-data.js`, written by
  `globe-data.py` (which says what it needs). Then (the user's ask, the same day: more
  vintage, cleaner, stronger) fewer, bolder straps (every 30°), one leg, hidden behind the
  pedestal, deep letters with satin faces, a low eye nearly level with the word, a harder
  light from the left; and printed as an old silver print (`post()` in the page): warm
  monochrome, deep blacks, the highlights glowing a little into the dark, the corners falling
  off, grain. Then (that night, the letters thinner, the north pole's finial off; and, asked why
  it still didn't read as real, the user's pick of the answer's first four, 2026-11-29) made to
  read as a photograph of a steel thing: its finish uneven (brushed, duller and brighter in
  patches), the straps' edges chamfered, the land cut from sheet with a thickness, a little
  warped, its edges rolled, the straps' crossings riveted under small plates; shadows that
  soften the further they fall, a little light bounced into them, contact shadows where parts
  meet; a long lens's focus on the word; the print's curve rolling into its blacks and whites,
  not cut off at them. Drawn in passes (the scene, its depth, the contact shadows, the lens);
  `?off=pcss,ao,dof,maps,nmap` on the page leaves any of them out, to compare. Then (the user's
  next ask, the same day) a little of the grain new each frame, as film's, and the letters as
  cut stainless: their faces brushed across, satin, weathered a little toward their feet, their
  returns polished (with dim cards to each side for them to mirror, so the word holds to its
  ends), a flat chamfer between catching the light round each letter. Then (the user's ask, the
  same day: "universal이 띠 위에 올려진 연출 말고, 지구본에 부착되어 함께 회전하는 건 어때?") the ring
  and its leg taken off and the letters bolted to the globe's equator, a little off its face,
  turning with it: read whole from the front at the loop's start (its still), then carried round,
  seen backwards through the lattice behind, coming back from the left. Then (the user's pick, the
  same day, the front bare for about 8 s of the 24 with one word on a third of the equator) the
  word twice, on opposite sides: one going, the other coming, every 12 s.
- **Light Life, the lamp itself** (`lamp.py`; since 2026-11-28, the user's asks: the product, not
  its app; in a sky, as the work is about sunlight; the moving shadow under it kept): its own
  2024 render (`Portfolio/Sejong/light life/linked_1.252.avi`), keyed off its studio and
  floating in an overcast sky, with the render's own floor shadow and floor light laid on the
  sky under it, so they move as the lamp does. The one tile not on the black stage. The sky,
  `light-life-sky.jpg`, is "Cloudy Sky (Via Andrea Costa) in 2024.01.jpg" by CAPTAIN RAJU on
  Wikimedia Commons, CC0 (no credit needed), cropped to its clouds. Needs numpy, Pillow, and
  scipy.
- **Editorial Collection, its posters on a wall** (`posters.py`; since 2026-11-28, the user's
  ask, with a gougoucore.com tile of a banner hung on an old stone wall: "포스터들로 ... 같은
  배경 위에 포스터 여러개가 번갈아가며 나오게"): on an old stone wall a poster hangs from two
  black binder clips on strings, as the user's own mockup in Archive (019) hangs theirs; every
  1.2 s it is swapped for the next, cut like a GIF's frames, all five in the loop (one tile, the
  wall's middle half, since that night, the user's ask: "Editorial collection 이 지금은 두칸을
  차지하고 있는데, 한칸으로 줄여줘"; before, the wide tile, the whole wall, a poster in each half,
  the halves taking turns), each poster hung a little differently (a little moved and turned, its top sagging
  more or less between the clips, its paper waving a little). The posters are their print files
  (`Portfolio/Sejong/poster`, or `POSTER_DIR`). The wall (since that evening, the user's ask:
  "좀더 realistic한 회색 돌벽으로"; worn beige concrete for the afternoon, "좀 더 직접 찍은 것
  같이 자연스럽고 빈티지한 배경으로"; a flat photo of a stone wall before), `editorial-wall.jpg`,
  is Poly Haven's "Rock Wall 08" by Amal Kumar, CC0 (no credit needed), a scan of a real wall of
  weathered stones in rough courses, 1.8 m of it across: `posters.py --bake DIR` (DIR holding
  its 4k diffuse, normal (OpenGL) and AO maps from polyhaven.com/a/rock_wall_08) grays its
  colors and lights each stone by its own relief from a soft daylight from the upper left, its
  joints dark. Then the whole frame, posters and all, is graded as one phone photo (kept from the
  afternoon's ask: an uneven light falling off to the corners, a little warm, flat, a touch soft,
  the sensor's noise new each shot). Like Light Life's, not on
  the black stage. Needs numpy, Pillow, and scipy.

- **Palette's cell on Archive, its walkthrough on a phone** (`phone.py`; since 2026-11-29, the
  user's ask, with the cell of its phone among tubes in a sky, 010, and TypeLab's tile: "이 gif
  대신에, ... 위에 비디오를 보여주는 폰 화면을 틀어줘. ... 예를 들어 이렇게"): `stage.html`'s
  phone, redone in the black stage's light (straight on, nothing round it, its island and
  buttons, its metal edge catching one light from the right in one white hairline all the way
  round, brightest at the top-right corner and down the right side, fading toward the left; at
  first each corner was an arc of its own, ending hard, and the user found them awkward: "폰
  모서리 하이라이터가 어색해"), rendered once (`render.mjs phone`: the body, and its
  screen's shape as a mask), and the user's whole screen recording (`Portfolio/Sejong/palette/ＵＩ
  ｖｉｄｅｏ.mp4`, 2:08, or `PALETTE_VIDEO`) laid into the screen by ffmpeg, at the screen's
  size so it stays sharp. It opens on Network's matching grid at 0:29.6 (`START`, no callout over
  it) and runs round to it, the recording's intro coming last. `archive/026.jpg` (the still,
  1080 × 1500) and `026.mp4` (the loop, 1080 × 1500, 30 fps, about 5 MB); `"motion"` in
  archive.json plays it over the still. Not on Work, so not in `make.py`'s TILES.

```sh
python3 tools/tile-stage/make.py typelab           # or clack, nbcu, all
python3 tools/tile-stage/phone.py                  # Palette's phone on Archive (above)
python3 tools/tile-stage/lamp.py                   # Light Life's (below)
python3 tools/tile-stage/posters.py                # Editorial Collection's (below)
python3 tools/tile-stage/make.py nbcu --out ~/Desktop/try   # somewhere else, to compare
```

Each tile gets `stage.jpg` (the still, 1440 × 2000) and `stage.mp4` (the loop: 6 s, 30 fps,
720 × 1000, silent, seamless, opening on the still; TypeLab's and Clack's 1440 × 2000, so their
screens stay sharp) in its project's image folder; Editorial
Collection, `pieces/editorial-posters.jpg` and `.mp4` (the wide tile's `editorial-stage-left.jpg`,
`-right.jpg` and `.mp4` before, kept, unused). `content/projects.json` points
each tile's `"detail"` at the still and its `"motion"` at the loop.

| Tile | What's on the stage | Its one thing |
|---|---|---|
| TypeLab | typelab.ink on an iMac, 16:9 at 1440 × 810: DM Serif Display's h (the Headline Serif card) on its construction grid, All letters (since 2026-11-28, the user's asks: a letter's construction grid edited, in place of Weight on "Galaxy", the change dramatic for a tile's small screen; then a letter that reads at once as a font's, so the tool reads as a font tool: Block's Q, tried first, didn't) | the cursor holds the h's x-height line and drags it down from Lowercase height ~97 (the shoulder high under the ascender) to ~22 (the shoulder low, the grid's circles swelling round it) and back up; the lowercase row under it and the grid's row over it grow and shrink with it. It rests on the tall h and passes over the h's own 74 from one frame to the next, since near 74 the grid reads the top serif's slant as a line across the canvas that would flicker. The grid's lines and the letter's outline are drawn about twice as heavy as the app draws them, so they read at a tile's size |
| Light Life | the lamp itself, its 2024 render, in an overcast sky (`lamp.py`, not on the stage) | lit; its light out; the head turned up and set down; the base's flash; its gold coming in, the shadow under it moving with it |
| Clack | Clack's own page (`Ai projects/Keyboard/index.html`) on a laptop | one stroke over Cyanotype, the print sinking back |
| NBCUniversal | a steel globe, its land in plates, steel letters, UNIVERSAL, bolted round its equator, on a plinth, seen from low, printed as an old warm silver print (`globe.html`; the work is shown on request: README, Locked projects) | a whole turn in the 24 s loop (a quarter turn in 6 s), the word, twice, on opposite sides, carried round with it, one facing front at the start and the other 12 s on, the lattice's shadows turning on the floor |
| Editorial Collection | its posters on an old gray stone wall, as if photographed with a phone (`posters.py`, not on the stage): Regine Schumann's and ZINO VATNAYA's for MMCA Seoul 2020, and the Just Jerk dance festival's three (節度, yellow, dark), one at a time (since 2026-11-28 night, the tile one cell; before, one in each half of the wide tile) | swapped for the next every 1.2 s: Regine Schumann, 節度, yellow Just Jerk, ZINO VATNAYA, dark Just Jerk (`SCHEDULE` in `posters.py`; the two blue ones never one after the other) |
| Editorial Collection, until 2026-11-28 | the WAVE LENGTH font book open (`Portfolio/Sejong/book/RGB font book`), a letter a spread: drawn on its grid on the left, set on the right | a spread a second, each a new copy, from all through the book (A, the whole alphabet near the back, Grid A's opener near the front, T, the magenta spread after the cover, M), so the pages under the open ones lie thick on one side, then the other, the thicker side higher with its edges fanned wider; the spine sunk deeper or shallower, the book turned, moved, nearer or further (since 2026-11-28, the user's ask: A to F alone lay the same way every time); a slim book, as it is (80 pages, its stacks, their edges, the spine and the shadow under it shallow; less grain, less darkening toward its foot: the user's asks, the same day); a soft shade into the spine, no bands (no P, V, W or X: the book's labels under them are a letter off) |

What goes on the stage, and when the loop starts (its still), is set in `make.py` (TILES),
`capture.mjs` (each app's action), `print.html` (SETUPS: which prints, in what order),
`book.html` (SETUPS: which book, which spreads), `globe.html` (SETUPS: the turn's length;
WORD, PLINTH and the rest: the globe's sizes; the camera and the light at its end), and `posters.py` (POSTERS, SCHEDULE: which posters, when).

Needs Google Chrome, the node in `~/Documents/Portfolio/Ai projects/TypeLab/.tools` (or set
`NODE`), TypeLab's `tools/browser/cdp.mjs`, and an ffmpeg with libx264 (set `FFMPEG`, or
`python3 -m pip install --user imageio-ffmpeg`). TypeLab's tile needs the internet (it's
captured from typelab.ink); Light Life's reads its render from `~/Documents/Portfolio/Sejong/light life`
(or `LAMP_AVI`);
Editorial Collection's reads its posters from `~/Documents/Portfolio/Sejong/poster` (or
`POSTER_DIR`); its book, when it was the tile, read its pages from
`~/Documents/Portfolio/Sejong/book/RGB font book`.
