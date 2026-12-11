// Home's opening, the first time Home opens in a browser tab. Since 2026-12-10 (the user's asks:
// the old opening gone and a new one in a new style, from their moodboard of black-and-white
// prints, their initials KR rolled out as "Krrrr"; then the scenes as they told them, and then,
// in turn, how each should go; since 2026-12-11 on two of their prints, a big K over an R in
// light over the city at night, and KRR on Chicago's Bean, black, the towers behind it),
// two scenes on those prints, their letters taken out and carried out to the sides so a wide
// window shows each whole, their lights twinkling, now and then flashing
// (assets/images/opening/, tools/opening/), the city's own K and R as layers of their own, every
// other word in capitals drawn for it (build.py's OPENING_GLYPHS), about 8.5 s on a laptop's
// window:
//   The city, clear, its lights twinkling. "HI, I'M KYURI." streaks in, letter by letter, as the
//   city's lights streak, each letter's light bleeding out sideways; all but its K and R streak
//   off; those two grow till they fill the window, as in the print (side by side on a wide
//   window, one over the other on a tall one, where the print has them), turning into the
//   print's own K and R as they come, the city's lights bleeding at once; and R after R is typed
//   on the end, pushing the K off the window, and the view whips.
//   The Bean, its lights twinkling and flashing, a sheen going over it. The R's, left over it,
//   go, one after another, from the end; and "I'LL MAKE YOUR PRODUCTS" runs in at once, word by
//   word, coming round the Bean on its rows, as on a sign, where the print had its KRR; then
//   "POP" pops on after it, swells, and bursts, the Bean's light flaring out, and the window
//   washes white, then the page.
// A click or tap, a key, or the wheel jumps to the burst, played quicker.
// Every part is set going at the start with its delay, so the whole is one timeline: paused, it
// can be looked at frame by frame, and a cut jumps it on. (An element's first animation of a
// property fills both ways; any later one fills forwards only, so it can't cover the first.)
// Later arrivals at Home come with the 300 ms fade between pages, as every page does; with
// reduced motion, or with storage blocked, there's no opening.
// (Before: on 2026-12-10 and 11 till 2 am, two other prints of the user's, KRRR over the city
// streaked by a pan and KRR on the Bean with the user's back in front of it, the R's typed small
// in the middle, the word growing both ways, the user's head lifting to look up at the line;
// earlier on
// 2026-12-10, the prints filling the window's width, the view moving up the Bean; before that, a
// night drawn in vector, streaks, KRRR, the Bean's dome in rows of dots, POP; from 2026-11-24 the
// user's portrait under milky tracing paper, the name and a line typed on it; from 2026-11-23 a
// sheet of vellum over the work, the logo's two suns drawn on it as orbits; from 2026-11-10 a
// black screen, the name and then the sentence rising in, after mastak.framer.website; from
// 2026-11-09 About's first sentence, made of dots. Since 2026-11-10 Home is Work's grid,
// HOME_TRACK in build.py.)
// Loaded at the end of Home's page, so it decides at once (style.css keeps the work hidden until
// then). build.py writes the cover (home_intro); this sets the words, places the prints to the
// window, runs it, and removes the cover when it's done, or at once when it doesn't play.
(() => {
  // When each thing happens, in ms from the start. The typing's length depends on the window
  // (it goes on till the K is off it), so what follows it is worked out below (timeline).
  const HELLO = 750;           // "HI, I'M KYURI." streaks in, a letter every HELLO_STEP ms
  const HELLO_STEP = 55;
  const STREAK_IN = 620;       // ms a letter takes to streak in and stop
  const DROP = 2150;           // all but K and R streak off, a letter every 28 ms
  const STREAK_OUT = 430;
  const GATHER = 2250;         // K and R grow till they fill the window, turning into the print's
  const GATHER_IN = 720;       // own; the city's lights bleed at once as they land
  const HOLD = 420;            // ms the print's KR holds, filling the window
  const FIRST_GAP = 210;       // then R after R typed on, the first gap FIRST_GAP ms, each next
  const TYPE_EASE = 0.84;      // TYPE_EASE of the one before, down to MIN_GAP
  const MIN_GAP = 28;
  const PAST = 1;              // R's typed after the K is off the window
  const WHIP_OUT = 450;        // the city whips off to the left
  const BEAN_IN = 620;         // the Bean whips in from the right
  const RS_HOLD = 0.55;        // the R's left over the Bean go when it's this far in
  const RS_GO = 380;           // ms from the first R going to the last
  const RS_OUT = 240;          // ms an R takes to go
  const TICK_IN = 820;         // a word of the line running in
  const WORD_STEP = 170;
  const POP_IN = 420;
  const BURST_IN = 700;
  const EXPOSE_IN = 560;
  const FADE = 560;
  const CUT_RATE = 1.6;        // how much quicker the end plays when cut short
  const IMAGE_WAIT = 3000;     // ms at most to wait for the prints
  // The prints' canvas (tools/opening/extend.py: the 1904 x 2544 prints in the middle of a 16:9
  // canvas, from PRINT_X), and where things are on it, in its px.
  const CANVAS_W = 4524;
  const CANVAS_H = 2544;
  const PRINT_X = 1310;
  // The print's own K and R (tools/opening/plates.py): each image's size, where the letter itself
  // is in it (left, top, width, height, as fractions of it), and where it is in the print (px).
  const LETTERS = {
    K: { size: [1206, 1021], at: [0.0498, 0.0588, 0.9005, 0.8825], print: [432, 264, 1086, 901] },
    R: { size: [1256, 984], at: [0.0478, 0.061, 0.9045, 0.878], print: [440, 1345, 1136, 864] },
  };
  const BIG_GAP = 0.05;        // between the big letters side by side, of their height
  // The Bean (extend.py's TOP): the middle of its top, the rows the words go on (where the print
  // had KRR), its widest row (its rows close in on it at its ends), its half width as the words
  // go round it, and how square its top is.
  const BEAN_X = PRINT_X + 900;
  const SIGN_TOP = 1010;
  const SIGN_BOTTOM = 1480;
  const BEAN_YC = 1500;
  const BEAN_A = 1250;
  const BEAN_P = 1.85;
  const DOT = 18.7;            // the sign's dots, how far apart (on the canvas)
  // The words.
  const SLICES = 6;            // slices a letter in the city is cut into
  const GAP = 6;               // between letters, and a space, in the letters' units
  const SPACE = 42;
  // The twinkling: soft spots (SPOT px across, on the window) a print's lights show through,
  // from LOW to full, two layers drifting different ways; the flashes; the Bean's sheen.
  const SPOT = { city: 13, bean: 7 };
  const LOW = 0.2;
  const SEEN = "home-intro-seen";  // sessionStorage key

  const html = document.documentElement;
  const intro = document.querySelector(".intro");
  // Only this opening's cover is played. Any other (2026-12-11: a preview server still running
  // an old build.py kept writing the old opening's cover, the portrait, into the page, and this
  // script, made for the new one, broke on it, leaving the portrait over Home) is taken away at
  // once, and the tab's one opening isn't used up on it.
  const ours = Boolean(intro?.dataset.glyphs
    && intro.querySelector(".intro-city .intro-plate")
    && intro.querySelector(".intro-bean .intro-plate")
    && intro.querySelector(".intro-kr img[data-letter]"));
  let play = false;
  try {
    play = ours && !sessionStorage.getItem(SEEN)
      && !matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (ours) sessionStorage.setItem(SEEN, "1");
  } catch (e) {
    // Storage blocked: no opening, rather than one on every visit.
  }
  const skip = () => {
    intro?.remove();
    html.classList.remove("intro-on");
    html.classList.add("intro-done");
  };
  if (!play) {
    skip();
    return;
  }
  html.classList.add("intro-on");
  // And if anything goes wrong before it starts playing, the page shows, not a cover that stays.
  const fail = () => { if (!intro.classList.contains("is-playing")) skip(); };
  addEventListener("error", fail, { once: true });
  addEventListener("unhandledrejection", fail, { once: true });
  setTimeout(fail, IMAGE_WAIT + 2000);

  const W = innerWidth;
  const H = innerHeight;
  const advances = JSON.parse(intro.dataset.glyphs);
  const ids = { "'": "apos", ",": "comma", ".": "period" };
  const cityPlate = intro.querySelector(".intro-city .intro-plate");
  const beanPlate = intro.querySelector(".intro-bean .intro-plate");
  const bigs = intro.querySelector(".intro-kr");
  const sign = intro.querySelector(".intro-sign");
  const ink = intro.querySelector(".intro-ink");
  const burst = intro.querySelector(".intro-burst");
  const expose = intro.querySelector(".intro-expose");
  const rand = (a, b) => a + Math.random() * (b - a);
  const px = (v) => `${v.toFixed(1)}px`;
  const clamp = (v, a, b) => Math.min(Math.max(v, a), b);

  let state = "on";  // then "leaving", then "done"
  const all = [];    // every animation, so a cut can jump them all on
  const run = (el, keyframes, options) => {
    const a = el.animate(keyframes, { fill: "both", ...options });
    all.push(a);
    return a;
  };
  // A list of stops, [ms, keyframe, easing to the next], as one animation.
  const stops = (el, list, extra = {}) => {
    const t0 = list[0][0];
    const span = Math.max(1, list[list.length - 1][0] - t0);
    return run(el, list.map(([t, frame, easing]) => ({
      ...frame, offset: (t - t0) / span, easing: easing || "linear",
    })), { duration: span, delay: t0, ...extra });
  };
  // A loop, from the start, round and round.
  const loop = (el, frames, ms, easing = "ease-in-out") => run(el, frames, {
    duration: ms, iterations: Infinity, easing, fill: "none",
  });
  const LATER = { fill: "forwards" };  // for an element's later animations of a property
  const OUT = "cubic-bezier(0.16, 1, 0.3, 1)";       // quick, then easing to a stop
  const IN = "cubic-bezier(0.6, 0, 0.9, 0.4)";       // gathering speed

  // The prints: covering the window, the whole height in a wide one.
  const PW = Math.max(W, (H * CANVAS_W) / CANVAS_H);
  const PH = (PW * CANVAS_H) / CANVAS_W;
  const PX = (W - PW) / 2;
  const PY = (H - PH) / 2;
  const S = PH / CANVAS_H;  // window px a canvas px
  for (const plate of [cityPlate, beanPlate]) {
    Object.assign(plate.style, { left: px(PX), top: px(PY), width: px(PW), height: px(PH) });
  }
  const signTop = PY + SIGN_TOP * S;
  const signBottom = PY + SIGN_BOTTOM * S;
  const signY = (signTop + signBottom) / 2;  // the middle of the words, on the Bean
  // Copies of a print's lights laid over it in light (screen).
  const copies = (plate, n, cls) => {
    const lights = plate.querySelector(".intro-lights");
    const print = plate.querySelector(".intro-print");
    return Array.from({ length: n }, () => {
      const copy = lights.cloneNode();
      copy.className = cls;
      print.after(copy);
      return copy;
    });
  };

  // The words, in the drawn capitals. A line: its letters and where each sits along it, in the
  // letters' units.
  const lineOf = (text) => {
    let x = 0;
    const letters = [];
    for (const c of text) {
      if (c === " ") {
        x += SPACE;
        continue;
      }
      letters.push({ c, x });
      x += advances[c] + GAP;
    }
    return { letters, width: x - GAP };
  };
  const art = (c, attrs = "") => `<svg viewBox="0 0 ${advances[c]} 100" focusable="false">`
    + `<use href="#intro-g-${ids[c] || c}"${attrs}/></svg>`;
  // A letter in the city: cut in slices, its light bled out sideways under it.
  const cityLetter = (c) => {
    const box = document.createElement("span");
    box.className = "intro-letter";
    box.style.width = `${advances[c]}px`;
    box.innerHTML = art(c, ' filter="url(#intro-bleed)"');
    const trail = box.firstElementChild;
    trail.classList.add("intro-trail");
    const slices = Array.from({ length: SLICES }, (_, i) => {
      const s = document.createElement("span");
      s.className = "intro-slice";
      const top = i === 0 ? -12 : (i / SLICES) * 100;
      const bottom = i === SLICES - 1 ? -22 : 100 - ((i + 1) / SLICES) * 100;
      s.style.clipPath = `inset(${top.toFixed(2)}% -14% ${bottom.toFixed(2)}% -14%)`;
      s.innerHTML = art(c);
      return s;
    });
    box.append(...slices);
    ink.append(box);
    return { box, trail, slices, c };
  };
  // A letter on the Bean: lit in dots, about the Bean's own apart on the window (closer for a
  // small letter, so it has ten rows of them at least).
  const signLetter = (c, kk) => {
    const box = document.createElement("span");
    box.className = "intro-letter intro-led";
    box.style.width = `${advances[c]}px`;
    const pitch = Math.max(2.4, Math.min(DOT * S, (100 * kk) / 10));
    box.style.setProperty("--pitch", `${(pitch / kk).toFixed(3)}px`);
    box.innerHTML = art(c);
    sign.append(box);
    return { box, c };
  };
  const at = (x, y, kk, sx = 1) => `translate(${px(x)}, ${px(y)}) scale(${(kk * sx).toFixed(4)}, ${kk.toFixed(4)})`;
  // A letter's light, stretched behind it as it moves: to its right (it's going left) or left.
  const trailBehind = (f, right, opacity = 0.55) => ({
    transform: `translateX(${((right ? 1 : -1) * (f - 1) * 50).toFixed(1)}%) scaleX(${f.toFixed(2)})`,
    opacity,
  });
  const REST = { transform: "translateX(0%) scaleX(1)", opacity: 0.3 };
  // The slices: in apart, snapping together (at t, over ms).
  const snapTogether = (letter, t, ms) => {
    for (const s of letter.slices) {
      stops(s, [
        [t, { transform: `translateX(${rand(-30, 30).toFixed(1)}%)` }, "steps(3, end)"],
        [t + ms * 0.45, { transform: `translateX(${rand(-8, 8).toFixed(1)}%)` }, "steps(2, end)"],
        [t + ms * 0.7, { transform: "translateX(0%)" }],
      ]);
    }
  };

  // ---- The words' layout, and the timeline after the typing ----
  const mark = intro.dataset.mark;
  const helloText = intro.dataset.hello;
  // "HI, I'M KYURI." as large as fits in one line (two on a narrow window), in the middle
  const hello = (() => {
    const words = helloText.split(" ");
    let best = null;
    for (let cut = 0; cut < words.length; cut++) {
      const lines = cut ? [words.slice(0, cut).join(" "), words.slice(cut).join(" ")] : [helloText];
      if (lines.length > 1 && W > H) continue;
      const set = lines.map(lineOf);
      const kk = Math.min((W * 0.74) / Math.max(...set.map((l) => l.width)),
                          (H * (W > H ? 0.125 : 0.3)) / (100 * (lines.length + (lines.length - 1) * 0.32)));
      if (!best || kk > best.k) best = { set, k: kk };
    }
    return best;
  })();
  const k = hello.k;

  // The big letters, the print's own K and R, filling the window: side by side on a wide one, as
  // large as the two fit; on a tall one, one over the other, where the print has them. Where
  // each is, the letter itself (not its image's margin), as a box on the window: slot(m, j) in
  // the word with m R's, j = -1 its K, 0, 1, ... its R's. R's typed on the end push the word
  // back (left, or up), so the newest is where the first was.
  const COLUMN = W < H * 0.95;
  const aspect = (c) => LETTERS[c].print[2] / LETTERS[c].print[3];
  const onWindow = (c) => {
    const [x, y, w, h] = LETTERS[c].print;
    return { x: PX + (PRINT_X + x) * S, y: PY + y * S, w: w * S, h: h * S };
  };
  let slot;
  let sizeOf;
  let step;  // how far the word moves for an R
  if (COLUMN) {
    const kBox = onWindow(mark[0]);
    const rBox = onWindow(mark[1]);
    step = rBox.y - kBox.y;
    sizeOf = (j) => (j < 0 ? kBox : rBox);
    slot = (m, j) => (j < 0 ? { ...kBox, y: kBox.y - (m - 1) * step }
                            : { ...rBox, y: rBox.y + (j - (m - 1)) * step });
  } else {
    const LH = Math.min(H * 0.7, (W * 0.94) / (aspect(mark[0]) + aspect(mark[1]) + BIG_GAP));
    const kw = aspect(mark[0]) * LH;
    const rw = aspect(mark[1]) * LH;
    const g = BIG_GAP * LH;
    step = g + rw;
    const right = (W + kw + g + rw) / 2;  // where the word ends, KR in the middle
    const left = (m) => right - kw - m * step;
    const y = (H - LH) / 2;
    sizeOf = (j) => ({ w: j < 0 ? kw : rw, h: LH });
    slot = (m, j) => ({ x: j < 0 ? left(m) : left(m) + kw + g + j * step, y, ...sizeOf(j) });
  }
  const onScreen = (r) => r.x + r.w > 0 && r.x < W && r.y + r.h > 0 && r.y < H;
  // R's typed till the K is off the window, and PAST more
  let off = 1;
  while (onScreen(slot(off, -1))) off += 1;
  const TYPED = off - 1 + PAST;
  const LAND = GATHER + GATHER_IN;           // the print's KR fills the window
  const TYPE = LAND + HOLD;                  // R after R typed on
  const gaps = Array.from({ length: TYPED }, (_, i) => Math.max(MIN_GAP, FIRST_GAP * TYPE_EASE ** i));
  const typedAt = gaps.reduce((t, g) => [...t, t[t.length - 1] + g], [TYPE]).slice(0, TYPED);
  const LAST = typedAt[TYPED - 1];
  const OFF = typedAt[Math.max(0, off - 2)];  // the K goes off
  const WHIP = OFF + 60;                     // the city whips off to the left
  const BEAN = WHIP + 280;                   // the Bean whips in from the right
  const GO = Math.max(LAST + 120, BEAN + BEAN_IN * RS_HOLD);  // the R's left over it go
  const TICK = GO + RS_GO * 0.35;            // the line runs in, behind them
  const POP = TICK + 2250;                   // POP pops on after it
  const SWELL = POP + 520;                   // it swells
  const BURST = SWELL + 420;                 // and bursts
  const EXPOSE = BURST + 160;                // the window washes white
  const GONE = EXPOSE + EXPOSE_IN - 60;      // and gives way to the page

  // ---- The city ----
  const playCity = () => {
    stops(cityPlate, [[0, { opacity: 0 }, "ease-out"], [700, { opacity: 1 }],
                      [BEAN + 80, { opacity: 1 }, "ease-in"], [WHIP + WHIP_OUT, { opacity: 0 }]]);
    stops(cityPlate, [[WHIP, { transform: "translateX(0px)" }, IN],
                      [WHIP + WHIP_OUT, { transform: `translateX(${px(-W * 0.26)})` }]]);
    // its lights bleeding sideways at once as the print's KR comes (the print as a pan blurs
    // it, laid over it in part, sliding a little to the left), then wholly as the view whips
    const whip = cityPlate.querySelector(".intro-whip");
    stops(whip, [[LAND - 160, { opacity: 0 }, OUT], [LAND + 60, { opacity: 0.42 }, "linear"],
                 [WHIP, { opacity: 0.5 }, "ease-in"], [WHIP + 200, { opacity: 1 }]]);
    stops(whip, [[LAND - 160, { transform: "translateX(0px)" }, OUT],
                 [WHIP, { transform: `translateX(${px(-W * 0.03)})` }]]);
  };

  // A big letter: the print's own, its image (a copy of the page's, .intro-kr's), its light
  // stretched out sideways under it (another copy), sized so the letter itself is its box at
  // full size.
  const bigLetter = (c, j) => {
    const { at: [fx, fy, fw, fh] } = LETTERS[c];
    const { w, h } = sizeOf(j);
    const el = document.createElement("div");
    el.className = "intro-big";
    const ew = w / fw;
    const eh = h / fh;
    el.style.width = px(ew);
    el.style.height = px(eh);
    const src = bigs.querySelector(`img[data-letter="${c}"]`);
    const trail = src.cloneNode();
    trail.className = "intro-big-trail";
    const img = src.cloneNode();
    img.className = "intro-big-img";
    el.append(trail, img);
    bigs.append(el);
    // its transform for the letter itself to fill box r
    const place = (r) => {
      const sx = r.w / w;
      const sy = r.h / h;
      return `translate(${px(r.x - fx * ew * sx)}, ${px(r.y - fy * eh * sy)}) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`;
    };
    return { el, trail, place };
  };
  const REST_BIG = { transform: "translateX(0%) scaleX(1)", opacity: 0 };
  // A drawn letter's transform for it to fill box r.
  const drawnAt = (c, r) => at(r.x, r.y, r.h / 100, r.w / ((advances[c] * r.h) / 100));

  // "HI, I'M KYURI." in the middle; its K and R growing into the print's, filling the window;
  // R after R typed on the end, pushing the word back; then the R's left going.
  const playHello = () => {
    const { set } = hello;
    const lines = set.length;
    const top = H / 2 - ((lines + (lines - 1) * 0.32) * 100 * k) / 2;
    const placed = set.flatMap((line, i) => line.letters.map((l) => ({
      c: l.c, x: W / 2 - (line.width * k) / 2 + l.x * k, y: top + i * 132 * k,
    })));
    const first = placed.findIndex((p) => p.c === mark[0]);
    const second = placed.findIndex((p, i) => i > first && p.c === mark[1]);

    // The word's changes, in turn: each an R typed on the end (m R's before, m + 1 after), at t,
    // taking d ms.
    const changes = typedAt.map((t, i) => ({ t, d: Math.min((gaps[i + 1] ?? MIN_GAP) * 0.92, 190), m: 1 + i, to: 2 + i }));
    const M = TYPED + 1;  // R's at the end
    // The R's left over the Bean going, one after another from the end (the word not moving
    // now): the last on the window first, each at GO + its share of RS_GO, thinning to its left
    // edge, its light stretched out behind it.
    const on = Array.from({ length: M }, (_, j) => j).filter((j) => onScreen(slot(M, j)));
    const firstOn = on.length ? on[0] : 0;
    const lastOn = on.length ? on[on.length - 1] : 0;
    const goAt = (j) => GO + clamp((lastOn - j) / Math.max(1, lastOn - firstOn), 0, 1) * RS_GO;
    // A big letter (j = -1 the K) from `from` on, through every change after it: where it is, its
    // light stretched behind it (to its right) as it moves; then going.
    const follow = (b, j, from, lead, trailLead) => {
      const list = [...lead];
      const trail = [...trailLead];
      const moves = changes.filter((ch) => ch.t >= from);
      moves.forEach((ch, n) => {
        list.push([ch.t, { transform: b.place(slot(ch.m, j)) }, ch.d >= 90 ? OUT : "linear"],
                  [ch.t + ch.d, { transform: b.place(slot(ch.to, j)) }]);
        const speed = step / ch.d;  // px a ms
        trail.push([ch.t, trailBehind(1 + Math.min(0.5, speed * 0.12), true, 0.12 + Math.min(0.1, speed * 0.03))]);
        const settle = Math.min(ch.t + ch.d * 2, (moves[n + 1]?.t ?? Infinity) - 1);
        if (settle > ch.t + 1) trail.push([settle, REST_BIG]);
      });
      const r = slot(M, j);
      const t = Math.max(goAt(j), list[list.length - 1][0] + 1);
      list.push([t, { transform: b.place(r), opacity: 1 }, IN],
                [t + RS_OUT, { transform: b.place({ ...r, x: r.x - r.w * 0.7, w: r.w * 0.08 }), opacity: 0 }]);
      stops(b.el, list);
      const tt = Math.max(t, trail[trail.length - 1][0] + 1);
      stops(b.trail, [...trail, [tt, REST_BIG, IN], [tt + RS_OUT, trailBehind(2.2, true, 0.3)]]);
    };

    placed.forEach((p, i) => {
      const letter = cityLetter(p.c);
      const t = HELLO + i * HELLO_STEP;
      const from = p.x + W * 0.55 + i * 18;
      const into = [[t, { transform: at(from, p.y, k) }, OUT],
                    [t + STREAK_IN, { transform: at(p.x, p.y, k) }]];
      // streaking in from the right, its light stretched out behind it, stopping
      stops(letter.box, [[t, { opacity: 0 }], [t + 70, { opacity: 1 }]]);
      stops(letter.trail, [[t, trailBehind(6, true, 0.7), OUT], [t + STREAK_IN, REST]]);
      snapTogether(letter, t, STREAK_IN);
      if (i === first || i === second) {
        // growing till it fills the window, turning into the print's own as it comes (the
        // drawn one fading as the print's comes up in its place, the two moving as one)
        const j = i === first ? -1 : 0;
        const t0 = GATHER + (j < 0 ? 0 : 50);
        const start = { x: p.x, y: p.y, w: advances[p.c] * k, h: 100 * k };
        const end = slot(1, j);
        const grow = "cubic-bezier(0.7, 0, 0.2, 1)";
        stops(letter.box, [...into, [t0, { transform: drawnAt(p.c, start) }, grow],
                           [LAND, { transform: drawnAt(p.c, end) }]]);
        stops(letter.box, [[t0 + GATHER_IN * 0.12, { opacity: 1 }], [t0 + GATHER_IN * 0.42, { opacity: 0 }]], LATER);
        stops(letter.trail, [[t0, REST, "ease-in"], [t0 + GATHER_IN * 0.4, trailBehind(1.4, p.x > end.x, 0.3)]], LATER);
        const b = bigLetter(p.c, j);
        stops(b.el, [[t0 + GATHER_IN * 0.08, { opacity: 0 }], [t0 + GATHER_IN * 0.45, { opacity: 1 }]]);
        follow(b, j, TYPE, [[t0, { transform: b.place(start) }, grow], [LAND, { transform: b.place(end) }]],
               // its light bleeding out sideways at once as it lands, then settling
               [[LAND - 120, REST_BIG, OUT], [LAND + 60, trailBehind(1.5, true, 0.25), "ease-in-out"],
                [LAND + HOLD * 0.8, REST_BIG]]);
      } else {
        // streaking off to the left, its light stretched out behind it
        const out = DROP + (i - (i > first ? 2 : 0)) * 28;
        stops(letter.box, [...into,
          [out, { transform: at(p.x, p.y, k) }, IN],
          [out + STREAK_OUT, { transform: at(p.x - W * 0.75, p.y, k) }]]);
        stops(letter.box, [[out + STREAK_OUT * 0.5, { opacity: 1 }], [out + STREAK_OUT, { opacity: 0 }]], LATER);
        stops(letter.trail, [[out, REST, IN], [out + STREAK_OUT, trailBehind(6, true, 0.7)]], LATER);
      }
    });

    // R after R typed on the end: each thin at first, at the word's end, growing as the word
    // moves back to make room
    typedAt.forEach((t, i) => {
      const j = i + 1;  // after KYURI's R
      const b = bigLetter(mark[1], j);
      const d = changes[i].d;
      const before = slot(j, j);
      stops(b.el, [[t, { opacity: 0 }], [t + d * 0.3, { opacity: 1 }]]);
      follow(b, j, t + d, [
        [t, { transform: b.place({ ...before, w: before.w * 0.08 }) }, d >= 90 ? OUT : "linear"],
        [t + d, { transform: b.place(slot(j + 1, j)) }],
      ], [[t, trailBehind(1.5, true, 0.2)], [Math.min(t + d * 2, (typedAt[i + 1] ?? Infinity) - 1), REST_BIG]]);
    });
  };

  // ---- The Bean ----
  const playBean = () => {
    stops(beanPlate, [[BEAN, { opacity: 0 }], [BEAN + 150, { opacity: 1 }]]);
    stops(beanPlate, [[BEAN, { transform: `translateX(${px(W * 0.26)})` }, OUT],
                      [BEAN + BEAN_IN, { transform: "translateX(0px)" }]]);
    stops(beanPlate.querySelector(".intro-whip"), [[BEAN, { opacity: 1 }], [BEAN + 120, { opacity: 1 }, "ease-out"],
                                                    [BEAN + 520, { opacity: 0 }]]);
  };

  // ---- The lights ----
  // Soft spots, as a tile (a data URL): a small grid of random greys, LOW to full, drawn large
  // and smooth, wrapping round at its edges.
  const spots = (size) => {
    const n = 24;
    const tile = Math.round(n * size);
    const small = document.createElement("canvas");
    small.width = small.height = n * 3;
    const g = small.getContext("2d");
    const values = Array.from({ length: n * n }, () => LOW + (1 - LOW) * Math.random() ** 1.3);
    for (let y = 0; y < n * 3; y++) {
      for (let x = 0; x < n * 3; x++) {
        const v = Math.round(values[(y % n) * n + (x % n)] * 255);
        g.fillStyle = `rgb(${v},${v},${v})`;
        g.fillRect(x, y, 1, 1);
      }
    }
    const big = document.createElement("canvas");
    big.width = big.height = tile;
    const b = big.getContext("2d");
    b.imageSmoothingEnabled = true;
    b.imageSmoothingQuality = "high";
    b.drawImage(small, n, n, n, n, 0, 0, tile, tile);
    return { url: big.toDataURL(), tile };
  };
  // Twinkling: a print's lights through two layers of spots, drifting different ways.
  const twinkle = (plate, size) => {
    const glints = plate.querySelector(".intro-glints");
    for (const [dx, dy, ms] of [[-2, -1, 9000], [1, -2, 13000]]) {
      const { url, tile } = spots(size);
      const layer = document.createElement("div");
      layer.className = "intro-spots";
      layer.style.backgroundImage = `url(${url})`;
      layer.style.backgroundSize = `${tile}px ${tile}px`;
      glints.append(layer);
      loop(layer, [{ transform: "translate(0px, 0px)" },
                   { transform: `translate(${dx * tile}px, ${dy * tile}px)` }], ms, "linear");
    }
  };
  // Flashing: the brightest lights' glows, each half its own way, now and then flaring.
  const flash = (plate, beats) => {
    plate.querySelectorAll(".intro-flare").forEach((flare, i) => {
      const [ms, peaks] = beats[i];
      const frames = [{ opacity: 0.15, offset: 0 }];
      for (const [p, high] of peaks) {
        frames.push({ opacity: 0.15, offset: Math.max(0, p - 0.05) },
                    { opacity: high, offset: p, easing: "cubic-bezier(0.2, 0.6, 0.4, 1)" },
                    { opacity: 0.15, offset: Math.min(1, p + 0.16) });
      }
      frames.push({ opacity: 0.15, offset: 1 });
      loop(flare, frames, ms, "linear");
    });
  };
  // A sheen going over the Bean now and then, as light goes over its steel.
  const sheen = () => {
    const band = document.createElement("div");
    band.className = "intro-band";
    beanPlate.querySelector(".intro-sheen").append(band);
    loop(band, [{ transform: "translateX(-33.4%)", offset: 0 },
                { transform: "translateX(-33.4%)", offset: 0.3, easing: "cubic-bezier(0.45, 0, 0.55, 1)" },
                { transform: "translateX(33.4%)", offset: 1 }], 4200, "linear");
  };
  const playLights = () => {
    twinkle(cityPlate, SPOT.city);
    twinkle(beanPlate, SPOT.bean);
    flash(cityPlate, [[1700, [[0.1, 0.8], [0.45, 0.5], [0.78, 0.65]]], [2300, [[0.25, 0.85], [0.68, 0.55]]]]);
    flash(beanPlate, [[2700, [[0.2, 0.75], [0.7, 0.45]]], [3500, [[0.45, 0.8]]]]);
    sheen();
  };

  // A letter on the Bean's curve: u is where its middle is along the curve (px, from the middle
  // of the Bean, as if the curve were flat), row the height of its row in the middle; it's
  // squeezed as the Bean turns away, and its row comes down toward the Bean's ends as its top
  // does (the Bean's rows close in on its widest there), the letter leaning with it.
  const R = BEAN_A * S;
  const YC = PY + BEAN_YC * S;
  const beanX = PX + BEAN_X * S;
  const pose = (c, u, row, kk) => {
    const th = clamp(u / R, -1.5, 1.5);
    const dx = R * Math.sin(th);
    const sq = Math.cos(th);
    const v = Math.min(Math.abs(dx) / R, 0.97);
    const h = YC - row;
    const root = Math.sqrt(1 - v ** BEAN_P);        // its top (extend.py)
    const cx = beanX + dx;
    const cy = YC - h * root;
    const lean = Math.atan(Math.sign(dx) * (h * BEAN_P * v ** (BEAN_P - 1)) / (2 * root * R));
    const w = advances[c] * kk * sq;
    return {
      transform: `translate(${px(cx - w / 2)}, ${px(cy - 50 * kk - (Math.tan(lean) * w) / 2)}) `
        + `skewY(${lean.toFixed(4)}rad) scale(${(kk * sq).toFixed(4)}, ${kk.toFixed(4)})`,
      opacity: clamp((1.38 - Math.abs(u / R)) / 0.22, 0, 1),
      cx, cy,
    };
  };
  // A letter moving along the curve from u0 to u1 (ms from t, easing e), as many stops.
  const along = (el, c, row, kk, t, ms, u0, u1, ease, extra = {}) => {
    const list = [];
    for (let i = 0; i <= 16; i++) {
      const f = i / 16;
      const { transform, opacity } = pose(c, u0 + (u1 - u0) * ease(f), row, kk);
      list.push([t + ms * f, { transform, opacity }]);
    }
    return stops(el, list, extra);
  };
  const easeOut = (f) => 1 - (1 - f) ** 4;

  // The words for the Bean: the line and POP after it, on as many lines as let them be largest
  // (a little against more lines), POP on the last.
  let popAt = { x: beanX, y: signY };
  const playSign = () => {
    const words = [...intro.dataset.line.split(" "), intro.dataset.word];
    const room = signBottom - signTop;
    const splits = (from, n) => {
      if (n === 1) return [[words.slice(from)]];
      const out = [];
      for (let i = from + 1; i <= words.length - n + 1; i++) {
        for (const rest of splits(i, n - 1)) out.push([words.slice(from, i), ...rest]);
      }
      return out;
    };
    let best = null;
    for (let n = 1; n <= Math.min(4, words.length); n++) {
      for (const lines of splits(0, n)) {
        const set = lines.map((ws) => ({ ws, line: lineOf(ws.join(" ")) }));
        const widest = Math.max(...set.map((l) => l.line.width));
        const kk = Math.min(Math.min(W * 0.88, R * 1.5) / widest, room / (100 * (n + (n - 1) * 0.3)));
        const score = kk * (1 - 0.08 * (n - 1));
        if (!best || score > best.score) best = { set, k: kk, score };
      }
    }
    const { set } = best;
    const ks = best.k;
    const rows = set.map((_, i) => signY + (i - (set.length - 1) / 2) * 130 * ks);
    // each letter: its word, its row, where it ends up along the curve
    const letters = [];
    let wi = 0;
    set.forEach(({ ws, line }, li) => {
      let x = -line.width / 2;
      for (const wd of ws) {
        const start = x * ks;
        for (const c of wd) {
          letters.push({ c, u: (x + advances[c] / 2) * ks, row: rows[li], word: wi, start });
          x += advances[c] + GAP;
        }
        x += SPACE;
        wi += 1;
      }
    });
    const popWord = wi - 1;

    // the line running in along the curve from its right, word by word, stopping; POP popping
    // on after it, swelling, bursting
    const pops = [];
    letters.forEach((l) => {
      const { box } = signLetter(l.c, ks);
      if (l.word === popWord) {
        const grow = (f) => pose(l.c, l.u, l.row, ks * f).transform;
        pops.push(pose(l.c, l.u, l.row, ks));
        stops(box, [
          [POP, { transform: grow(0.3), opacity: 0 }, "cubic-bezier(0.2, 0.9, 0.3, 1.4)"],
          [POP + 80, { opacity: 1 }],
          [POP + POP_IN, { transform: grow(1), opacity: 1 }],
          [SWELL, { transform: grow(1) }, "cubic-bezier(0.4, 0, 0.6, 1)"],
          [SWELL + 140, { transform: grow(1.12) }, "ease-in-out"],
          [SWELL + 240, { transform: grow(1.07) }, "cubic-bezier(0.5, 0, 0.9, 0.5)"],
          [BURST, { transform: grow(1.3), opacity: 1 }, "cubic-bezier(0.1, 0.7, 0.3, 1)"],
          [BURST + 380, { transform: grow(2.6), opacity: 0 }],
        ]);
        stops(box, [[SWELL, { filter: "brightness(1)" }, "ease-in"], [BURST, { filter: "brightness(2.4)" }]]);
        return;
      }
      const t = TICK + 100 + l.word * WORD_STEP;
      const from = R * 1.62 - l.start + l.u;  // its word's left edge just round the Bean
      along(box, l.c, l.row, ks, t, TICK_IN, from, l.u, easeOut);
      stops(box, [[BURST, { opacity: 1 }, "ease-in"], [BURST + BURST_IN, { opacity: 0 }]], LATER);
    });
    if (pops.length) {
      popAt = { x: pops.reduce((a, p) => a + p.cx, 0) / pops.length,
                y: pops.reduce((a, p) => a + p.cy, 0) / pops.length };
    }
  };

  // ---- The burst ----
  const playBurst = () => {
    // the Bean's light: its lights blooming, flaring out from POP
    const origin = `${px(popAt.x - PX)} ${px(popAt.y - PY)}`;
    for (const bloom of copies(beanPlate, 1, "intro-bloom")) {
      bloom.style.transformOrigin = origin;
      stops(bloom, [[SWELL, { opacity: 0, transform: "scale(1)" }, "ease-in"],
                    [BURST, { opacity: 0.35, transform: "scale(1)" }, OUT],
                    [BURST + BURST_IN, { opacity: 1, transform: "scale(1.08)" }]]);
    }
    copies(beanPlate, 3, "intro-smear").forEach((copy, i) => {
      const n = i + 1;
      copy.style.transformOrigin = origin;
      stops(copy, [[BURST, { opacity: 0, transform: "scale(1, 1)" }, OUT],
                   [BURST + BURST_IN * 0.5, { opacity: 0.45 }],
                   [BURST + BURST_IN, { opacity: 0.4, transform: `scale(${(1 + n * 0.07).toFixed(2)}, ${(1 + n * 0.012).toFixed(3)})` }]]);
    });
    const reach = Math.hypot(Math.max(popAt.x, W - popAt.x), Math.max(popAt.y, H - popAt.y));
    const place = (f) => `translate(${px(popAt.x - 50)}, ${px(popAt.y - 50)}) scale(${((f * reach * 2.6) / 100).toFixed(3)})`;
    stops(burst, [[BURST, { transform: place(0.04), opacity: 0 }, OUT],
                  [BURST + 120, { opacity: 1 }],
                  [BURST + BURST_IN, { transform: place(1), opacity: 1 }]]);
    stops(expose, [[EXPOSE, { opacity: 0 }, "ease-in"], [EXPOSE + EXPOSE_IN, { opacity: 1 }]]);
    return run(intro, [{ opacity: 1 }, { opacity: 0 }], { duration: FADE, delay: GONE, easing: "ease-in-out" });
  };

  const end = () => {
    if (state === "done") return;
    state = "done";
    removeEventListener("keydown", onKey, true);
    removeEventListener("wheel", cut);
    all.forEach((a) => a.cancel());
    intro.remove();
    html.classList.remove("intro-on");
    html.classList.add("intro-done");
    document.dispatchEvent(new Event("intro:done"));  // track.js waits for it on phones
  };
  // From here, input reaches the page.
  const leave = () => {
    if (state !== "on") return false;
    state = "leaving";
    intro.style.pointerEvents = "none";
    document.dispatchEvent(new Event("intro:reveal"));  // track.js starts Home's cards turning
    return true;
  };
  // Cut short: on to the burst, played quicker (or, before it has started, the black just fades).
  let started = false;
  const cut = () => {
    if (!leave()) return;
    if (!started) {
      intro.animate({ opacity: [1, 0] }, { duration: 300, easing: "ease", fill: "forwards" })
        .finished.then(end, end);
      return;
    }
    for (const a of all) {
      if ((a.currentTime ?? 0) < BURST) a.currentTime = BURST;
      a.playbackRate = CUT_RATE;
    }
  };
  // While it's on, a key only cuts the opening short: the page doesn't move.
  const onKey = (e) => {
    if (state === "on") e.stopPropagation();
    cut();
  };
  addEventListener("keydown", onKey, true);
  addEventListener("wheel", cut, { passive: true });
  intro.addEventListener("pointerdown", cut);

  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const prints = [...intro.querySelectorAll(".intro-plate img, .intro-kr img")]
    .map((img) => (img.decode ? img.decode().catch(() => {}) : Promise.resolve()));

  (async () => {
    await Promise.race([Promise.all(prints), wait(IMAGE_WAIT)]);
    if (state !== "on" || !intro.isConnected) return;
    playCity();
    playLights();
    playHello();
    playBean();
    playSign();
    playBurst().finished.then(end, end);
    started = true;
    intro.classList.add("is-playing");
    setTimeout(leave, GONE);
  })();
})();
