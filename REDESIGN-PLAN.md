# Kyuri Park portfolio: redesign brief for Fable

Draft 2, 2026-12-19 (with the user's answers, and the work screen designed: §6.1). Written to be
handed to Claude Fable in Claude Code, on the machine that has Node, the Rive CLI and Chrome installed.

The site in this repo is the **artist's impression**: it holds the content, the story and a set
of ideas that work (the dot magpie, the persimmon, POP). It is not a layout to keep. Keep what it
says, rebuild how it says it, and change the flow wherever a better one serves the visitor.

---

## 1. The goal

A portfolio that a design lead remembers after one visit and a recruiter can skim in 30 seconds:

- **Gorgeous and current**: editorial, type-led, one warm accent, a signature dot system that
  feels alive. It should look like it belongs to late 2026, not 2021 (no bento grid, no glass
  cards, no generic scroll-jacking).
- **Smooth**: every transition continuous and interruptible, 60fps (120 on ProMotion), with no
  cuts between the intro, pages and case studies.
- **Easy to use**: work visible within one screen, case studies scannable (role, team, timeline,
  outcome up top), everything reachable by keyboard, and nothing that makes you wait.
- **Complete**: everything the current site says is still said (see §3 and the parity check in Phase 6).

## 2. Rules of engagement (read before doing anything)

This project gets **about half of one week's usage**. Spend it on what only Fable can do well:
design judgment, the signature motion, and review.

1. **Don't read the old code wholesale.** `README.md` (290 KB), `build.py` (425 KB),
   `assets/css/style.css` (400 KB) and `assets/js/main.js` (76 KB) are a changelog of 358 small
   decisions. Reading them costs a lot and pulls you toward the old layout. Read `content/*.json`,
   this plan, and the specific files named in §7. Use grep in the old code only for a specific
   behavior.
2. **Delegate the mechanical work** to subagents on `model: sonnet`: asset conversion and
   encoding, content schemas and migration, assembling pages from finished components, link, alt
   and a11y sweeps, and screenshot sweeps across viewports. Keep the direction, the Dot Field, the
   intro, transitions, Rive scenes and every final review on Fable.
3. **Check your own work visually.** After each component, take screenshots at 390 px and
   1440 px wide and look at them before moving on. For motion, take a frame sequence. Use
   Playwright if it is installed; otherwise use `tools/screens/shoot.py` (Python standard library
   only, headless Chrome; it also takes timed frames).
4. **Work in checkpoints, not in drips.** Stop and present at Checkpoints A, B and C (§8), take
   all the feedback in one batch, and apply it in one pass. The old site was built one tweak at a
   time, and that is how it got heavy.
5. **Keep a short decision log**, `site/DECISIONS.md`, with one line per decision and why. Don't
   write a changelog README.
6. **Commit at the end of each phase on the `redesign` branch.** Never push, deploy, merge, or
   change Netlify settings without asking first.
7. **Watch the budget.** Each phase has a share (§8). If a phase runs 50% over its share, stop
   and report with options: cut, simplify, or continue. If the total runs short, cut in this
   order: sound → the Light Life day scrubber (fall back to a crossfade) → Rive (use the Dot Field
   only) → the Editorial flick-stack (fall back to a plain gallery) → About's scroll chapters
   (fall back to still frames). Never cut content parity, the quality gates, or the intro hand-off.
8. Feedback may come in Korean or English. Answer in the language it came in.

## 3. The story the site must tell

**Who**: Kyuri Park, product designer in Chicago. Works across scales: objects (industrial
design), brands and pages (graphic design), screens (UX, M.S. HCI at DePaul), and the space they
always wanted to reach (architecture). Uses AI to rework the design process itself.

**The thread**: Kyuri grew up in Kkachiul, a village in Korea full of magpies, which there bring
good luck. Every fall the village left the last persimmons on the tree for the magpies
(까치밥, *kkachi-bap*, "the magpie's share"). *"Something sweet, saved for someone else. That's
how I design."* Then the payoff: *"Hi, I'm Kyuri. I'll make your products POP!"*

A Korean saying fits the site's welcome: when a magpie sings, a welcome guest is coming. Here the
visitor is that guest. Use it if it fits the direction; it is not in the current copy.

**The work** (all text lives in `content/projects.json`):

| # | Work | What it is | Ground | Pieces already made |
|---|---|---|---|---|
| 1 | TypeLab | Font design tool in the browser, built with Claude Code (2026). "Don't edit numbers. Design letters." | dark | 5 steps as cells (22 typefaces, reshape the grid, edit points, effects, export .otf), stage video, design decisions |
| 2 | Light Life | Sleep-rhythm lamp and app (2023 to 2026): competition win at Temple, graduation show at Sejong, app rebuilt | paper/sky | lamp renders, phone screens, a **live prototype** of the app and lamp working in sync (`assets/prototypes/light-life`) |
| 3 | Clack | Browser extension, a personal project (no team): while AI writes, you play with sound and touch; when it's done, it fades to gray so you go back to work | dark | **playable prototype** (`assets/prototypes/clack`, `clack-chat`), menubar and panel videos, ten materials |
| 4 | NBCUniversal | Product design internship, Seoul 2025: trend research, IP product concepts | dark | **locked**: encrypted in the browser with Web Crypto (`assets/js/lock.js`, `assets/locked/nbcuniversal/`). Keep the mechanism and restyle the gate |
| 5 | Editorial Collection | Posters, 7 works with motion versions | mixed | `gallery` in projects.json; **three placeholder pairs** (a label and a few sentences each) to fill |

**Archive**: 15 pieces (`content/archive.json`), photographs and experiments with alt text.

**About** (`content/site.json` → `about`, `scales`, `scalesDrawing`, `qaPoster`): the story in
three beats (magpie, persimmon, POP); a portrait; two paragraphs; the four scales
(Object, Branding, Digital, Space, the last one "wanted to be, I never became one"); how AI is
used; Light Life's 2023→2024→2026 growth; six Q&A answers; the resume PDF; contact.

**Open to work**: "I'll make your products POP!" *is* the open-to-work line. Don't add a separate
availability badge or call-out.

**Voice**: short, plain sentences, no jargon, warm. The alt text is unusually good: keep it word
for word. Don't invent facts, numbers or quotes. Where content is missing, write
`[ASK KYURI: ...]` and list it at the next checkpoint.

## 4. Creative direction

### Concept: the magpie's share
The site is something sweet, saved for the visitor. The **dot** is the atom: the logo, cursor,
loader, transitions, image reveals and characters are all drawn at one dot pitch (the header
logo's dot; the current site settled on this in commit d288ef7). The dot motif sits right on the
current dither and halftone trend, and it is Kyuri's own, so lean into it with restraint.

### Dramaturgy: dusk to day
The site opens at night (the intro: dots glowing on black, like the current film) and the
persimmon's POP brings daylight: the burst floods to paper and the page is there. Light is also
Light Life's subject. Project pages keep their own ground (`"ground": "dark" | "paper"` in the
content).

### Visual language (starting point; the direction boards may push it)
- **Color**: paper (a warm white with fine grain, as now), ink (#111), night (#050505).
  **Persimmon** `#FF7C32` → ripe `#E2481B`, with calyx green `#2E3A24` (from
  `assets/about/persimmon-dots.json`). Persimmon is the only accent: POP moments, the hover and
  focus states of key actions. It stays rare so it stays special.
- **Type**: three families at most. The current pairing is DM Serif Display (headlines), Libre
  Franklin (text) and IBM Plex Mono (labels and numbers). Drop the other ~10 font files.
  Amibes Display (Kyuri's own font, made in TypeLab) stays off the pages.
- **Grid**: 12 columns; solid 1 px ink rules as the structural line (Kyuri's pick: "thicker and
  sharper", not grey). Generous but deliberate space, with no half-empty two-column layouts like
  the current "Design decisions" block.
- **Nothing touches.** Pictures never run edge to edge into each other; each sits on the paper
  with margin and gutter round it, a caption under it (§6.1). One full-bleed picture per page at
  most: a case study's hero.
- **Motion principles**: *ripe, not rushed.* Entrances 500 to 700 ms on one expo-out curve;
  feedback within 150 ms on springs; everything interruptible; scroll effects scrubbed, never
  time-locked. **One POP per page at most.** Ambient idle motion only at low amplitude. With
  reduced motion: static frames, crossfades of 200 ms or less, no smooth scroll.

Earlier picks of Kyuri's that still hold: the projects come first and plainly (the work is
visible without scrolling far); the header stays legible over any image (the old fix was a halo,
commit ce43778); the footer doesn't jump when the Q&A opens; the opening can be paused and
replayed. In the new design that last one comes for free: scroll is the playhead.

## 5. Signature pieces

### 5.1 The Dot Field (code: the core of the identity)
One WebGL2 renderer for every field of dots, written in TypeScript with no library (or OGL if it
saves real time), ≤ 25 KB gzipped.
- One fixed full-window `<canvas>`, `pointer-events: none`, DPR capped at 2, **kept across page
  navigations** (Astro `transition:persist`), so dots can travel from one page to the next.
- **Dot maps are data**. Existing maps, in the format `{cols, rows, dot, cells: [[col, row, size, hex]]}`:
  `assets/about/persimmon-dots.json`, `magpie-pied.json`, `pop-dots.json`, and the logo's
  wingbeat frames `assets/logo/*-flap.json`, `magpie-*.json`. Write a bake script that makes new
  maps from SVG, PNG or text (the wordmark, the POP! letters, 404).
- Every dot has a spring (position, size, color). A **morph** pairs dots between two maps (sort by
  angle and radius, or a greedy nearest match) and spawns or fades the extras. A **pointer** pushes
  dots aside within a radius and brightens them slightly. A **burst** gives a radial impulse, then
  gravity and drag; a chosen subset of dots **homes to DOM targets** (the header logo's box, the
  hero's POP letters), measured live.
- **Image reveal**: a shader draws a texture as halftone (dot size from luminance), then hands off
  to the real `<img>`. The `<img>` is the LCP element and the accessible one; the canvas is only
  decoration.
- Budget: ≤ 4,000 dots, one instanced draw call, no allocations per frame, asleep when nothing
  moves or the tab is hidden. Fallbacks: no WebGL2 → Canvas2D (≤ 1,500 dots) or still SVG;
  reduced motion → still frames.

### 5.2 The intro, rebuilt live (replaces the 5.5 s MP4 film)
The current opening (`assets/js/opening.js` and the film `assets/images/opening/opening.mp4`,
rendered offline by `tools/opening/cine.py`) is the right story. What holds it back: a video to
wait for, a hidden page, a hard handover, and a fixed resolution. The live version:
1. **Night.** Out-of-focus dots drift in and gather into the magpie; a wingbeat. *"Hi, I'm Kyuri."*
2. The magpie spins into the persimmon, which **ripens** as it swells (green-gold → orange → ripe
   red, dot by dot). It **squishes under the pointer** (finger on touch). *"I'll make your products"*
3. **POP!** It bursts on its own at about 2.6 s, or at once on click, tap, key or wheel. The light
   floods to paper.
4. **The hand-off is the trick**: the dots don't fade. Some fly up and *become the header's magpie
   logo*, some land as the hero's dot-matrix *POP!*, and the rest fall away as the page settles in
   focus. The intro becomes the page; there is no cut.
- ≤ 3.2 s in all. The page is rendered underneath from the first frame, so the intro is never the
  LCP and nothing waits on a download.
- Once per session (`?intro` replays it). On later visits: a 600 ms nod (the logo magpie flaps
  once). Reduced motion: one still composed frame, then the page.
- Sound: off by default. If the visitor has turned sound on, a soft pop.

### 5.3 Rive scenes (characters with states; at most 3)
Rive fits where a character needs a **state machine** that Kyuri might want to tune later in the
Rive Editor. Per Rive's docs (December 2026), the CLI builds `.riv` from Rive Markup Language
(RML) that an agent writes, previews with `rive <dir>`, checks with `rive <dir> --verify`, and
renders stills with `rive <dir> --screenshot=out.png`. Check the exact flags with `rive --help`.
- **`magpie-mark`**: the header logo. Idle: a blink or head tilt about every 8 s. Hover: a wingbeat.
  Press: a hop. It must match the Dot Field's magpie dot for dot at the same size.
- **`kkachibap`**: the footer. A branch with the last persimmon on it. When the pointer comes near,
  the magpie lands. On **Copy email** it pecks, the persimmon pops a small burst, and the toast
  says "Email copied." The scene carries the story; the words stay plain.
- *(optional)* **`persimmon`**: its ripeness data-bound to scroll for About's chapters, if the Dot
  Field version feels too abstract there.
- **Build the dots from the same JSON** with a script that writes RML, so Rive's dots and the Dot
  Field's dots are the same dots. Bone the groups (wing, tail, head). Inputs and view-model
  properties: `hover` (bool), `press` (trigger), `ripeness` (0 to 1), `copied` (trigger).
- Commit the RML sources and the `.rev` under `site/rive/` so Kyuri can open them in the Editor.
  Load the web runtime (`@rive-app/canvas` or `webgl2`; check that the version supports data
  binding) lazily, and only where a scene is on screen.
- **Spike first** (the start of Phase 3): build `kkachibap` in Rive. Keep Rive only if (a) it
  matches the dot pitch exactly, (b) the runtime plus the file are ≤ 200 KB gzipped, loaded after
  the first paint, (c) it holds 60 fps on a phone, and (d) the spike takes no more than its share.
  Otherwise build the scenes with the Dot Field plus SVG and GSAP, and record why in DECISIONS.md.

### 5.4 One bespoke piece per project
- **TypeLab: "Words, not numbers."** A live specimen: the title set in a variable font (check the
  axes of `assets/fonts/switzer-var.woff2` and `bodoni-moda-var.woff2`), with sliders labeled in
  words (Light ↔ Black, Narrow ↔ Wide), as TypeLab's own controls are. TypeLab's construction lines
  (ascender, cap height, x-height, baseline, descender) are drawn on hover. Below it, a device
  pinned while scrolling, its video changing through the five steps.
- **Light Life: drag the sun.** A day scrubber from 6:00 to 23:00 that drives the existing synced
  prototype (`assets/prototypes/light-life/`, lamp and app; an iframe that loads on click). The
  page's background takes a faint tint of the scrubbed sky. The 2023 → 2024 → 2026 milestones are
  drawn as one growing line.
- **Clack: the idea in ten seconds.** The real playable in a card, started by a click (audio needs a
  gesture), with a mock "Claude is writing… 0:07" timer. When it runs out, the card fades to gray:
  "Your answer is waiting."
- **NBCUniversal**: keep `lock.js` and the encrypted files exactly as they work now; do not
  re-encrypt. Redesign the gate: a blurred halftone preview, a password field, and "Ask me for the
  password" (mailto).
- **Editorial Collection**: a poster wall that opens into a full-screen viewer; the motion versions
  play on focus; drag or flick through them on touch.

## 6. Site map and pages

Keep the URLs: `/`, `/work/<slug>/`, `/archive/`, `/about/`, the 404, and `/contact/` (which
redirects). The flow inside each page is free to change.

- **Header**: Work (5) · Archive (15) · magpie logo · About · Resume ↗. The counts are a good
  editorial touch. Mobile: a full-screen menu that opens as a dot curtain. Legible over any media.
- **Home** `/`: intro (once) → **the work screen, as designed in §6.1**: the two-line statement
  "Hi, I'm Kyuri. / I'll make your products POP!" (POP! in dots, as the intro left it), a short
  positioning text, and the five works as plates, with the first row inside the first screen.
  Then a compact **scales** strip (Object · Branding · Digital · Space, from `scalesDrawing`;
  hovering a scale lights its works), then an **archive** teaser (halftone thumbnails that
  resolve), then the footer.
- **Case study** `/work/<slug>/`: the plate **morphs into the hero** (shared-element view
  transition). Hero: title, one-liner, stage media. Then "At a glance": role, team, timeline,
  type, and **outcome**, to be workshopped with Kyuri: at Checkpoint A, Fable drafts two or three
  candidate outcome lines per project from what the content already says, inventing nothing. Then
  the statement and intro, the bespoke piece (§5.4), the media cells as plates (§6.1: margins,
  gutters, a caption under each; UI captures at most two to a row on desktop so they stay
  legible, three only for phone screens), the design decisions, and the **next project** as a
  large card that transitions the same way.
- **Archive** `/archive/`: a calm grid of 15 plates (§6.1); halftone resolve on view or hover; a
  viewer with a shared-element zoom, arrows, swipe and Esc; captions.
- **About** `/about/`: three **scroll-scrubbed chapters** in the Dot Field (magpie in Kkachiul →
  persimmon, "something sweet, saved for someone else" → POP, "See my work →"). The visitor's
  scroll is the playhead, so it pauses and rewinds by itself. Then the portrait and two
  paragraphs, the four scales with their works, how AI is used, the six Q&A answers (an accordion
  that animates `grid-template-rows`, with the footer kept still), and the resume.
- **Footer** (every page): the big email (copies it, with the `kkachibap` scene), LinkedIn, GitHub,
  Resume, and a sound toggle (off by default; stretch goal).
- **404**: "This page flew off." The magpie's dots scatter around the pointer, with a link home.
- **Cursor**: a dot on fine pointers only; it grows on links and says View or Play on media.
  None on touch or with reduced motion.
- **Page transitions**: a persimmon-dot curtain of 450 ms or less between sections; a shared-element
  morph from a work's plate to its hero.
- **SEO**: a title and description per page, OG images (`assets/images/og.png` and one per
  project), a sitemap, and a canonical URL once the domain is known `[ASK KYURI]`.

### 6.1 The work screen: plates (designed 2026-12-19)

**Reference: `redesign/work-screen/index.html`**, built with the real pictures, fonts and dot data.
Open it through a local server from the repo root (`python3 -m http.server`, then
`/redesign/work-screen/`). Build it as designed. The chosen direction may change its tokens (type,
color, paper), not its structure.

Why: the old Work grid ran the pictures edge to edge, so five different grounds (black, sky,
concrete) touched with only a line between them and read as one noisy patchwork. Kyuri asked for
it much cleaner.

- **Nothing touches.** Page margin `clamp(16px, 2.8vw, 48px)`, gutter `clamp(16px, 1.7vw, 28px)`.
  Every picture sits on the paper with air round it.
- **A 2 + 3 rhythm** on a 6-column grid from 1000 px: TypeLab and Light Life lead at 5:4 (3 columns
  each), then Clack, Editorial Collection and NBCUniversal at 4:5 (2 columns each). The two rows
  stand about equally tall, and the grid ends on a full row, with no empty cell. From 640 to 999 px:
  the two leads full width at 5:4, Clack and Editorial side by side at 4:5, NBCUniversal full width
  at 5:4. Under 640 px: one column at 4:5.
- **The pictures**: each work's `stage.jpg` (1440 × 2000, its object on its own ground) and
  `stage.mp4` (Editorial: `pieces/editorial-stage-left.jpg` and `editorial-stage.mp4`), with an
  `object-position` per plate where the 5:4 crop is tight.
- **One caption per plate, on one ink rule** the plate's width: the number (mono, 11 px), the title
  (display, 22 to 30 px) and the years (mono, right); under them the one-liner (text, 14 px,
  muted) and the scale tags (mono capitals, right). Editorial Collection carries its count, (7);
  NBCUniversal a small LOCKED tag. The whole plate is one link.
- **Hover and focus** (fine pointer): the picture eases 3.5% closer inside its frame (1.1 s,
  expo-out); its loop fades in and plays, loaded the first time it's wanted; a persimmon dot lights
  by the number and an arrow slides in after the title. The other plates stay as they are (Kyuri
  turned dimming off on 2026-11-28). Focus: a 2 px persimmon outline. Touch: a loop plays while
  its plate is mostly in view. Reduced motion: stills only.
- **Above the plates**: the statement, full width on two lines, with POP! in persimmon dots
  (`assets/about/pop-dots.json`) that pop in once and pop again on hover. The positioning text sits
  in the room right of the short first line; under 1000 px it goes below. Then a mono label row:
  SELECTED WORK · 2020 – 2026. The first row of work begins inside the first screen at 1440 × 900.
- **The same plates everywhere**: case-study media cells, Archive and the Editorial wall use them
  too (margins, gutters, a caption under each, no touching tiles).

## 7. Tech

- **Astro** (current stable), static output, TypeScript, in a new folder **`site/`** on the branch
  **`redesign`**. The old site stays runnable beside it (`python3 build.py serve`) for side-by-side
  comparison until launch.
- **Content stays in `content/*.json`** as the single source of truth, read through Astro content
  collections with zod schemas, so editing text never needs code. Drop the old layout flags
  (`sheets`, `detail`, `motion`, `grade`, ...) from the schema.
- **CSS**: hand-written, tokens as custom properties, cascade layers, ≤ 40 KB in all (the current
  file is 400 KB). No CSS framework.
- **Motion**: GSAP (all plugins have been free since 2025: ScrollTrigger, SplitText, Flip) and
  Lenis for smooth scrolling on desktop only, off with reduced motion. Astro's `ClientRouter` for
  view transitions; re-initialise on `astro:page-load`.
- **Media**: `astro:assets` for AVIF, WebP and JPEG srcsets. Re-encode videos to H.264 with
  faststart (AV1 as an extra source where it is smaller), poster first, `preload="none"`, played
  when in view and paused when not, respecting Save-Data. The current `assets/` folder is 214 MB;
  the built site should be a fraction of that.
- **Prototypes** (`assets/prototypes/*`): as they are, in iframes loaded on click.
- **Deploy**: Netlify (base directory `site`, `npm run build`, publish `dist`); deploy previews
  from the `redesign` branch. Switch `main` only once the gates pass, and ask before changing
  anything on Netlify.

**Files worth reading in the old site**: `content/*.json`; the dot maps (§5.1);
`assets/js/lock.js` (the crypto parameters) and `assets/locked/`; `assets/prototypes/*`;
`assets/js/opening.js` (only the intro's timing and its subtitle lines);
`assets/images/opening/opening.json` (the subtitle times); `assets/logo/*.svg`; `assets/fonts/`.
`tools/dongji/` is DONGJI 동지, a separate concept brand: not part of this site. Leave it alone.

## 8. Phases, budget and checkpoints

Shares are of this project's budget (half a week).

| Phase | Share | What | Who |
|---|---|---|---|
| **0. Preflight and inventory** | 5% | Check `node`, `rive`, Chrome and git, and that every asset exists (§10). Create the `redesign` branch and scaffold `site/`. Write `site/CONTENT-PARITY.md`: every field in `content/*.json` → where it will appear, or "cut, because...". Inventory and size the media. | Sonnet subagent, Fable reviews |
| **1. Direction** | 10% | Three direction boards as static pages in `site/directions/`: type, color, grid, the work screen (§6.1's structure in each direction's tokens), a case-study fragment, and a 10 s motion sketch of the intro. **A** "Dusk to day" (recommended, §4). **B** "Night orchard": dark first, the dots glowing as the only light, cinematic. **C** "Swiss dot": grotesk-led, a tight grid, dot-matrix type, more playful. | Fable |
| → **Checkpoint A** | | The user picks a direction and gives notes in one batch. Fable writes down the tokens. | |
| **2. Foundation** | 15% | Tokens, type scale, grid; header, footer, menu; page transitions and smooth scroll; image and video components; content collections. **Every route renders with all its real content** in plain form. That gives a shippable baseline. | Fable on the systems, Sonnet on the plumbing |
| **3. Signature** | 25% | Rive spike (§5.3) → the Dot Field → the live intro with its hand-off → logo, cursor, curtain, 404. | Fable |
| → **Checkpoint B** | | Frame sequences and a local URL: intro, hand-off, transitions, footer scene. Notes in one batch. | |
| **4. Pages** | 20% | Home (the work screen to §6.1's reference), the 5 case studies, Archive, About, from the finished components. | Sonnet assembles, Fable reviews every page |
| **5. Bespoke pieces** | 15% | TypeLab specimen, Light Life day scrubber, Clack ten-second demo, Editorial viewer, NBCU gate, About chapters. | Fable |
| **6. Polish and QA** | 10% | The gates in §9, the parity check, cross-browser, phones, reduced motion, the copy pass. | Sonnet sweeps, Fable fixes and makes the final calls |
| → **Checkpoint C** | | Launch review: a Netlify deploy preview link (ask before deploying). | |

At each checkpoint, report the usage so far against these shares (`/usage`).

## 9. Quality gates (Phase 6 must pass all of them)

- **Lighthouse** (mobile): Performance ≥ 90 (desktop ≥ 95); Accessibility, Best Practices and SEO 100.
- **Web Vitals**: LCP ≤ 2.0 s on simulated 4G mobile, CLS < 0.05, INP < 150 ms.
- **Weight**: first-load JS ≤ 60 KB gzipped before the Dot Field (≤ 25 KB) and Rive (lazy only);
  Home's first load ≤ 1.5 MB, not counting videos that load later.
- **Smoothness**: 60 fps through the intro and transitions on a mid-range phone (iPhone 12 class)
  and a 2020 MacBook Air; no task over 50 ms during the intro (check with a performance trace).
- **Reduced motion**: no intro animation, no parallax, no smooth scroll; every piece has a still
  state.
- **Keyboard and screen reader**: a skip link, visible focus (persimmon), a logical order, Esc closes
  the viewer and the menu, the lock form labeled, the alt text carried over word for word.
- **Viewports**: 375, 390, 768, 1024, 1280, 1440, 1920, 2560. **Browsers**: Chrome, Safari on macOS and
  iOS, Firefox. Where view transitions aren't supported, navigation is simply plain.
- **Parity**: every row in `CONTENT-PARITY.md` checked off.
- **Header legibility**: a screenshot of the header over every hero and media cell.

## 10. Before starting, and what's still needed

**Getting the repo to the other machine.** Everything on the old Mac was committed and pushed to
GitHub on 2026-12-19, so a clone has it all. The one thing left out is `--out/`, a stray copy of
NBCUniversal's public hero.

**Already settled** (the user, 2026-12-19): `content/*.json` holds nearly all of the content.
"I'll make your products POP!" is the open-to-work line, with no separate call-out. Clack is a
personal project. Amibes Display stays off the pages. DONGJI is separate. Outcomes will be
workshopped.

**Still needed from Kyuri** (Fable collects these at Checkpoint A rather than guessing):
1. Editorial Collection: the three label-and-sentences placeholders in `projects.json`.
2. Outcomes: workshop the candidate lines Fable drafts (see the case-study spec in §6).
3. The domain, for canonical URLs and OG.
4. *(optional)* A 3D model of the Light Life lamp (.glb, .fbx or .blend), which would allow a
   real-time 3D lamp in place of the renders.
5. *(optional)* Clack's sounds, for the site's sound toggle.

## 11. Starter prompt (paste into Fable)

> You're redesigning Kyuri Park's portfolio. Read `REDESIGN-PLAN.md` in full first; it is the
> brief. Follow it phase by phase, keep to its budget rules and shares, and stop at each
> checkpoint for my feedback. Start with Phase 0 (preflight on this machine), then Phase 1, and
> stop at Checkpoint A with the three direction boards and the list of content you still need from
> Kyuri.
