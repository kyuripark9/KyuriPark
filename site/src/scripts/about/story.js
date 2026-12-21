// About's story in dots (since 2026-12-13, the user's ask: the magpie and the persimmon told
// in the introduction, in the site's new look). One canvas stays in the window beside the
// story's steps (style.css "About as a story") and draws the figure of the step being read,
// in the site's dot grid, one pitch for all three so they read as one drawing:
//
//   magpie     the waiting screen's in its own black and white (assets/about/magpie-pied.json,
//              flap.py --pied): its black feathers in ink, its white ones in a light gray, so
//              they show on the paper; its wingbeat playing while it shows
//   persimmon  a halftone on the paper (assets/about/persimmon-dots.json), in its own colors
//   pop        POP! in DM Serif Display (the display face since 2026-12-13; Bodoni Moda before) as halftone dots, Home's draft 3 (assets/about/pop-dots.json),
//              in ink
// (2026-12-13, the user's notes on the first draft: the magpie black and white (gray), POP!
// black, the persimmon redrawn: the opening's lit 3D one read muddy on the paper.)
//
// From one to the next the figure turns about its own level line, as the magpie turns into
// the persimmon in the opening: it flattens to a line of dots and opens out as the next one.
// From the persimmon to POP! it swells, trembles and bursts, its dots flying out as POP!'s
// spring in. With reduced motion: no wingbeat, no turns, the figure just changes.
/** @param {AbortSignal} signal */
export function storySteps(signal) {
  const canvas = document.querySelector(".story-canvas");
  const stage = canvas && canvas.closest(".story-stage");
  const steps = [...document.querySelectorAll(".story-step")];
  if (!canvas || !steps.length) return;
  const ctx = canvas.getContext("2d");
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const srcs = JSON.parse(canvas.dataset.figures || "{}");

  const FIT_W = 0.78;   // the widest figure (the magpie) at most this much of the stage's width
  const FIT_H = 0.74;   // and the tallest this much of its height
  const ROLL = 560;     // ms, one figure turning into the next
  const BURST = 900;    // ms, the persimmon swelling and bursting into POP!
  const STILL = 1;      // the magpie's frame shown still: its wings up

  const figures = {};
  let current = null, target = null, move = null, raf = 0, shown = "", start = 0, onScreen = true;

  const colors = () => {
    const cs = getComputedStyle(canvas);
    return { ink: cs.color, light: cs.getPropertyValue("--dot-light").trim() || "#bdbcb7" };
  };

  // each figure as frames of dots: [col, row, size 0-1, color]
  const shape = (key, d, { ink, light }) => {
    if (key === "magpie") {
      const frames = d.frames.map((cells, f) => {
        const white = d.white ? d.white[f] : "";
        const dots = [];
        for (let r = 0; r < d.rows; r++) {
          for (let c = 0; c < d.cols; c++) {
            const i = r * d.cols + c;
            const level = cells.charCodeAt(i) - 48;
            if (level > 0) dots.push([c, r, level / 9, white[i] === "1" ? light : ink]);
          }
        }
        return dots;
      });
      return { cols: d.cols, rows: d.rows, dot: d.dot, fps: d.fps, frames };
    }
    const dots = d.cells.map(([c, r, s, hex]) => [c, r, s, hex ? `#${hex}` : ink]);
    return { cols: d.cols, rows: d.rows, dot: d.dot, frames: [dots] };
  };

  const size = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
    if (w && h && (canvas.width !== w || canvas.height !== h)) {
      canvas.width = w;
      canvas.height = h;
      shown = "";
    }
  };

  // one pitch for all: the magpie (the widest and tallest) fits the stage
  const pitch = () => {
    const m = figures.magpie || Object.values(figures)[0];
    return Math.min((canvas.width * FIT_W) / m.cols, (canvas.height * FIT_H) / m.rows);
  };

  // a figure's dots, at a pitch, round the stage's middle: [x, y, radius, color]
  const place = (key, frame, p) => {
    const f = figures[key];
    const dots = f.frames[frame % f.frames.length];
    const cx = canvas.width / 2, cy = canvas.height / 2;
    const ox = cx - (f.cols * p) / 2, oy = cy - (f.rows * p) / 2;
    return dots.map(([c, r, s, color]) => [ox + (c + 0.5) * p, oy + (r + 0.5) * p, (p * f.dot / 2) * s, color]);
  };

  const dot = (x, y, rad, color) => {
    if (rad <= 0.15) return;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();
  };

  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
  const out = (t) => 1 - (1 - t) ** 3;
  // a spring that settles at 1 (as the opening's Pop!)
  const spring = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.exp(-6 * t) * Math.cos(10 * t));

  const frameOf = (key, now) => {
    const f = figures[key];
    if (f.frames.length < 2) return 0;
    if (still.matches) return STILL;
    return Math.floor(((now - start) / 1000) * f.fps) % f.frames.length;
  };

  // a figure squashed about its level middle: k from 1 (as drawn) to 0 (a line)
  const drawFlat = (key, frame, p, k, scale = 1, dx = 0, dy = 0) => {
    const cy = canvas.height / 2, cx = canvas.width / 2;
    for (const [x, y, rad, color] of place(key, frame, p)) {
      dot(cx + (x - cx) * scale + dx, cy + (y - cy) * k * scale + dy, rad * scale, color);
    }
  };

  const draw = (now) => {
    const p = pitch();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (!move) {
      drawFlat(current, frameOf(current, now), p, 1);
      return;
    }
    const t = Math.min(1, (now - move.t0) / move.ms);
    if (move.kind === "burst") {
      // swell and tremble (to .4), then the persimmon's dots fly out as POP!'s spring in
      const swell = Math.min(1, t / 0.4);
      if (t < 0.4) {
        const s = 1 + 0.14 * ease(swell);
        const shake = p * 0.6 * swell * swell;
        drawFlat(move.from, 0, p, 1, s, Math.sin(now / 23) * shake, Math.cos(now / 31) * shake);
      } else {
        const b = (t - 0.4) / 0.6;
        const cx = canvas.width / 2, cy = canvas.height / 2, s = 1.14;
        // out as far as a third of the stage, gone before they reach its edges
        const reach = Math.min(canvas.width, canvas.height) * 0.3 * out(b);
        const fade = Math.max(0, 1 - b / 0.7) ** 1.5;
        for (const [x, y, rad, color] of place(move.from, 0, p)) {
          const vx = (x - cx) * s, vy = (y - cy) * s, d = Math.hypot(vx, vy) || 1;
          const k = 1 + (reach / d) * (0.6 + 0.4 * Math.min(1, d / (p * 12)));
          dot(cx + vx * k, cy + vy * k, rad * s * fade, color);
        }
        const far = Math.hypot(canvas.width, canvas.height) / 4;
        for (const [x, y, rad, color] of place(move.to, 0, p)) {
          const delay = Math.min(1, Math.hypot(x - cx, y - cy) / far) * 0.3;
          dot(x, y, rad * spring((b - delay) / (1 - 0.3) * 1.6), color);
        }
      }
    } else {
      // the roll: the old figure flattens to its line, the new one opens out of it
      const e = ease(t);
      if (e < 0.5) drawFlat(move.from, frameOf(move.from, now), p, Math.cos(e * Math.PI));
      else drawFlat(move.to, frameOf(move.to, now), p, -Math.cos(e * Math.PI));
    }
    if (t >= 1) {
      current = move.to;
      move = null;
    }
  };

  const loop = (now) => {
    raf = 0;
    if (signal.aborted) return;
    if (!current) return;
    if (!move && current !== target && target) begin(now);
    const busy = move || (!still.matches && figures[current].frames.length > 1);
    const key = `${current}:${frameOf(current, now)}`;
    if (move || key !== shown) {
      draw(now);
      shown = move ? "" : key;
    }
    if (busy && onScreen) raf = requestAnimationFrame(loop);
  };

  const wake = () => {
    if (!raf && current) raf = requestAnimationFrame(loop);
  };

  const begin = (now) => {
    const from = current, to = target;
    if (still.matches) {
      current = to;
      shown = "";
      return;
    }
    const burst = from === "persimmon" && to === "pop";
    move = { from, to, t0: now, kind: burst ? "burst" : "roll", ms: burst ? BURST : ROLL };
  };

  // the step being read: the last whose top has come up past a line under the middle of the
  // box its words are held in (beside the stage: the stage; on a phone: under it), so the
  // figure changes as the next words come up to the middle, the last ones already gone
  const read = () => {
    const box = stage.getBoundingClientRect();
    const beside = box.width < canvas.parentElement.parentElement.clientWidth * 0.9;
    const top = beside ? Math.max(0, box.top) : Math.max(0, box.bottom);
    const bottom = beside ? Math.min(innerHeight, box.bottom) : innerHeight;
    const line = top + (bottom - top) * 0.4;
    let i = 0;
    steps.forEach((s, n) => {
      if (s.getBoundingClientRect().top <= line) i = n;
    });
    steps.forEach((s, n) => s.classList.toggle("is-reading", n === i));
    const key = steps[i].dataset.figure;
    if (key !== target && figures[key]) {
      target = key;
      wake();
    }
  };

  let queued = false;
  const onScroll = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      read();
    });
  };

  Promise.all(Object.entries(srcs).map(([key, src]) =>
    fetch(src).then((r) => (r.ok ? r.json() : Promise.reject(new Error(`${src}: ${r.status}`))))
      .then((d) => [key, d]),
  )).then((list) => {
    const c = colors();
    list.forEach(([key, d]) => { figures[key] = shape(key, d, c); });
    size();
    start = performance.now();
    read();
    current = target;
    canvas.classList.add("is-drawn");
    wake();
    new ResizeObserver(() => {
      size();
      shown = "";
      wake();
    }).observe(canvas);
    new IntersectionObserver(([e]) => {
      onScreen = e.isIntersecting;
      wake();
    }).observe(stage);
    still.addEventListener("change", () => {
      shown = "";
      wake();
    }, { signal });
  }).catch(() => { /* no figures: the story reads without them */ });

  // the steps light as they're read even before (or without) the figures
  addEventListener("scroll", onScroll, { passive: true, signal });
  addEventListener("resize", onScroll, { signal });
  read();
}
