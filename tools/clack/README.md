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
CDP_PORT=9391 python3 tools/clack/make.py chat --capture    # one wait in a Mac's Chrome: the page's video (about 8 min)
CDP_PORT=9391 python3 tools/clack/make.py cells --capture   # the page's six cells (about 12 min)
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
- **the first cells** (on the page for an hour on 2026-12-14): store/frame.html's browser on paper (capture.mjs
  browser) and phones on black (capture.mjs phone play, materials, agent); make.py cells makes the six of
  **cells** below now. `CLACK_FRAMES=<folder>` composes earlier captures without capturing again.
- **chat** (on the page since 2026-12-14, the user's asks: the idea, keeping your focus while the AI writes and
  sending you back the moment it's done; "실제 맥 윈도우로, 사실감 있게"; the chat about Clack; no progress bar):
  `assets/prototypes/clack-chat/`, a Mac's Chrome in its dark theme, a chat on claude.ai and the real Clack in the
  side panel (`../clack/?agent=panel`), told "start" and "done" as the extension's panel tells it (done 1.5 s after
  the stop button goes). The chat is a sample: three questions about Clack, answered from its store listing
  (Keyboard/store/listing.md), written word by word; played by hand, pick a question and play while it answers
  (on the page as the toy for an hour, taken off as the video says the same). With `?demo` it plays its own part
  for capture.mjs chat, on one virtual clock with Clack (Date.now
  too): a question typed and sent at 2.2 s, the answer written to 8.4, Clack told done at 9.9, the next question
  sent at 19.3; the pointer a Mac's arrow, Clack's own ring over Clack, a click in Clack as it comes in and one on
  the answer as it goes back (15.8 s: BACK IN 6S), as headless Chrome's screenshots move the pointer for a moment
  to its point divided by DPR, which Clack would take for leaving. `chat.mp4`: 1440 x 810 at 2 (2880 x 1620,
  JPEG 100 frames, crf 18; 1280 x 720 at 1.5 was soft on a wide screen), 23 s less the first half second, the last 15 frames dissolving into the first (a loop, no controls); `chat-poster.jpg` its
  first frame.
- **cells** (since 2026-12-14 ~8:20pm, the user's asks: "모바일 화면보다는 노트북 화면이 이 툴에 더 걸맞아", the
  black cells as loops and the paper ones still; on the laptops Clack at the screen's right, as a widget window,
  and the ten materials in order, none of it twice; then, as TypeLab's, "검은 배경에 노트북안에 있는 화면을 보여주는
  에니메이션과 조합된 6개 체커보드"): three across and two down, paper and black by turns, every cell one shape (a
  wide laptop beside a paper still, tried first, was not it). On paper (`PAPER`), since 2026-12-14 ~9pm posters (the user's ask: "화질 좋게, 그리고 레이아웃이나
  이미지 바뀌어도 되니까 포스터처럼 보일 정도로 이쁘게"): `clack-chat/poster.html?state=MOMENT&sound=ID`, the real
  Clack (`?agent=panel`, in a frame as the side panel holds it) filling a 660 x 1064 window at 2x (`POSTER`), so its
  canvas is drawn whole (Clack draws at most at 2x; the side panel's frame captured at 3x came out soft), its marks
  twice the side panel's `&tidy` sizes so they sit on the picture as they do there; the page tells Clack the moment
  itself and gives the pointer one path drawn on purpose (capture.mjs laptop, `LAPTOP_KEEP` the last frame,
  `LAPTOP_Q` 100), 1320 x 2128: one straight cut rising across Soap Cutting, drawn at an even speed and rested 1.6 s so the dots it shook loose
  have dropped, at 4.45 s (an S came first: "이 s 라인 못생겼어"; strokes apart join, as Clack draws the pointer's
  jumps too) (`writing`, CLAUDE.AI WRITING ·
  0:07); Sugar Slime raked in five rows, done after the stroke and let go over Clack's 5 s, at 14.35 s (`gray`, CLACK
  LET GO · YOUR ANSWER IS WAITING; Cyanotype's gray read as a murky cloud field, Wax Ball's as nothing much); a ring
  of holes burned in Thocky Keys at 3.15 s, drawn in 2.6 s so its heat stays a ring (`back`, BACK IN 6S). On black (`LAPTOPS`), a Mac's screen, 1280 x 832 at 1.25x, captured by capture.mjs laptop from a
  page in `assets/prototypes/clack-chat/` that plays its own loop and gives its pointer's path (its `plan()`),
  each loop made to meet itself or dissolved, its last 15 frames into its first (`LAPTOPS`' last field):
  `?mac&demo=open` (Chrome zoomed under the menu bar, an answer being written, Clack's ring in the toolbar clicked,
  the side panel sliding in at the window's right with Pudding, played while the answer is written; the answer done
  at 4 s, Clack told at 5.5 (the stop button gone 1.5 s, as the extension counts it) and fading to gray, played on
  into it, shut at 8.7 s, the pointer back at the answer; 11 s), `menubar.html?demo` (the Mac app Clack first was,
  October 2026: Claude Code at work in Terminal on Keyboard's real cc26be4, the ring in the menu bar breathing,
  clicked, the 420 x 640 popover under it with Chewy Jellies (`&sound=gummy`: Sugar Slime is the gray poster's),
  played; Claude Code done at 5 s with cc26be4's own change (7 lines added to clack-menubar.swift, 1 removed) and its
  word, the ring holding still and filling its dot as the app's did, Clack fading to gray, played on into it, the
  ring clicked at 8.4 s, the pointer back in Terminal; 10.8 s; today's Clack in it, told "Claude Code" is writing).
  Until 2026-12-14 ~9:30pm both were shut while the agent still worked; the user's ask: "ai로 돌아갈때, 클락에서
  돌아가라는 유도가 나오면 돌아가는 걸로" and `play.html?demo` (the web
  version filling the screen, 01 to 10, a stroke across each, 1.2 s apiece; 12 s). Each frame on tile-stage's
  MacBook (render.mjs screen, laptop, at 3), whole, across its cell, set in the middle of the cell's shape on the
  stage's own black (`FIT`), 1080 x 1742, crf 22.
  Since 2026-12-21 (version 3, the user's ask: the laptops wide, two pictures a row, sharp) a laptop's cell takes two
  of the row's three columns: the screen captured at 2x, the stage at 4, the cell 2560 x 2064 (`WIDE`), crf 18, its
  poster `cell-*-wide.jpg`. `CLACK_CELLS=laptops` makes these three alone,
  `CLACK_CELLS=cell-menubar` one. The menu bar's Terminal fills the screen (the user's ask), the loop 11.8 s.
- **try-still.mjs**: the two stills of version 3's Try it (`try-wide.jpg`, `try-tall.jpg`), from the playable itself.
- **waves.mjs** (version 3, 2026-12-23): the row of three on Clack's page (`wave-1..3.jpg`), one stroke across Soap Cutting,
  Cyanotype and Sugar Slime. `ambient.mp4`, the color behind the page's chat film, is that film's side panel made tiny and soft:
  `ffmpeg -i chat.mp4 -vf "crop=680:960:2120:420,scale=160:84:flags=area,gblur=sigma=9,scale=480:254:flags=bicubic,eq=saturation=1.12" -an -c:v libx264 -crf 16 -preset slow -pix_fmt yuv420p -movflags +faststart ambient.mp4`
- **use.py, shape.mjs** (version 3, 2026-12-23): `use-menubar.mp4` and `use-panel.mp4`, Clack's two places, are one 12 s plan
  (`CELL_PLAN`, in both pages of `clack-chat/`), captured by `capture.mjs laptop` at 880 x 710 and 2x from
  `menubar.html?demo&cell&sound=cyano` and `index.html?mac&cell&demo=open&panel=312&sound=cyano` into `use-NAME/`, then
  `use.py NAME 4.6` (the loop begun with Clack open). On the page `pair.ts` keeps them at the same moment.
  `shape.mjs glass sugar` draws the poster's hourglass (`wait-sugar.jpg`). Both scripts hold their session's own paths.
- **laptop.py** (version 3, 2026-12-24, the user's ask: the How film on a laptop on black, its window as large as before):
  `chat-laptop.mp4`, `capture.mjs chat` of `index.html?mac&demo` at 1376 x 796 and 2x, each frame on the stage's MacBook
  (`render.mjs screen` at 4.3, `STAGE_QUERY="&lh=387&d=300"`: a lid and a deck a little lower, so all of it fits the panel), then
  `laptop.py STAGED OUT` (STAGED's frames in folders). `ambient.mp4`, the pink that was behind it, is no longer on the page.
