// Home's mark (since 2026-12-13, the user's Figma frames "Home — 1440 · hover off / on", then:
// "평소에는 새가 계속 날갯짓을 하게. POP! 글자 더 크게 ... 새에서 팝으로 전환될때 터지는 효과가
// 연상되게"): the magpie in dots, large, beating its wings all the while (the waiting screen's
// wingbeat, assets/logo/magpie-flight.json, at its own pace); under the pointer it swells, then
// bursts, its dots flying out from its middle and shrinking to nothing, and POP! springs out of
// the burst, each dot from the burst's middle out to its place, a little past it and back, the
// middle's first. When the pointer leaves, POP! draws back in and the bird's dots come back
// together, and it beats its wings again. On a touch screen a tap turns it, and turns it back.
// (For its first hours: the bird still, wings up, turning into a smaller POP! dot by dot, as a
// flip-dot sign's.)
//
// The bird, since the evening of 2026-12-13 (the user's ask, with a pin of birds set in glyphs
// from a film of real flight: "홈화면에 있는 에니메이션이 좀 더 이렇게 퀄리티가 있음 좋겠어"): no
// longer the waiting screen's dots but its own wingbeat, modeled in 3D and lit, seen a little
// from the front and above so both wings show (tools/home/magpie3d.py, 20 frames at 24 fps,
// assets/logo/magpie-glyphs.json), each cell one of five glyphs by how dark the bird is there:
// a rounded square with a paper dot (black in shadow), a disc with a paper X (black in the
// light, its gloss), a cross (white in shadow), a ring (white in the light), a small dot (a
// thin part). They burst as the dots did. data.glyphs false: the waiting screen's dots.
//
// Later that evening (the user's Figma frames "Home — 1440 · bird": "이렇게 바꿔줘. 커서가
// 올라갔을 때의 효과는 아직 넣지 말아줘"): the bird far bigger, the canvas the band itself, the
// bird running out of it at its top, its foot and the window's left (style.css's --mark-*), and
// no hover: HOVER false keeps the bird beating its wings, no POP!.
//
// Then (the user's asks: slower; "픽셀 디자인은 로고와 다른 곳에 쓰인 픽셀스타일로 통일해줘. 이에
// 따라 픽셀의 크기도 더 작아야해"; and, of their four frames, the bird moving left, right, up
// and down with its beat): data.band, the frames drawn on one grid that is the band itself
// (assets/logo/magpie-home.json, tools/home/magpie3d.py --band: 144 by 55 cells, 10px at
// 1440px, 36 frames at 24 fps, 1.5 s a beat), the bird moving across it from frame to frame
// as the user placed it; its dots the site's, as About's pied magpie: round, sized by how much
// of the cell it covers and, as a halftone, smaller where the light falls; its black feathers
// in ink, its white ones in a light gray (--dot-light). A cell's character: 0 none, 1 to 9 an
// ink dot of that many ninths, a to i a light one.
// Since the user found the 3D bird odd ("까치가 입체적이여서 이상해 2d 로"), the frames are
// the site's flat magpie, side on (magpie3d.py --band --flat), its dots sized by cover alone.
// Since their next frame ("이렇게 바꿔줘"), the bird is small, in the header's middle, the band
// 230px tall at 1440px, 5px a dot (a grid 288 by 46); and since "까치가 제자리에서 날개짓만
// 하게 다시 바꿔줘. 상하좌우로 움직이는 거 빼줘", it beats its wings in one place. The frames
// hold only the middle columns the bird needs (data.cols of data.grid), drawn in the band's
// middle; with --mark-crop (phones) the canvas is those columns alone, as wide as the window.
//
// build.py's home_mark gives the canvas's data-dots: the wingbeat's address, fps, dot and width
// in cells; the still frame's digits, drawn until the wingbeat comes (and kept, with reduced
// motion); and POP! as {cols, rows, w}, w a character a cell, its dot's width in 35ths of a
// cell in base 36 (0 none). Where the frames go, and the mark's height, are style.css's, in
// cells (--mark-top, --mark-band; the canvas is 54 cells taller than --mark-top, over the
// tiles, a cell its height over that). POP! stands in the mark's middle. Drawn in the canvas's
// own color, sharp at any size. The bird stands --mark-shift cells off the middle.
// With reduced motion: no wingbeat, and it turns at once.
//
// Its bar's words follow: the name while the bird shows, "I'll make your products" while POP!
// does (.is-pop on the mark; style.css moves them). And the header: clear over the mark while
// the page is at its top (style.css's Home's mark), its paper back once the page moves
// (.is-scrolled).
(() => {
  const header = document.querySelector(".site-header");
  if (header) {
    const scrolled = () => header.classList.toggle("is-scrolled", window.scrollY > 0);
    addEventListener("scroll", scrolled, { passive: true });
    scrolled();
  }

  const canvas = document.querySelector(".home-mark-dots");
  if (!canvas) return;
  const mark = canvas.parentElement;
  let data;
  try {
    data = JSON.parse(canvas.dataset.dots);
  } catch {
    return;
  }
  const { fps, dot, cols, pop, glyphs } = data;
  let top = 2, band = 40, shift = 0;   // style.css's, read in fit
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");

  const SWELL = 140;     // ms: the bird swells before it bursts
  const SCATTER = 560;   // ms: its dots flying out, shrinking to nothing
  const FORM = 560;      // ms: each of POP!'s dots springing out to its place
  const SPREAD = 140;    // ms: POP!'s outermost dots that much later than its middle's
  const SHRINK = 220;    // ms: POP! drawn back in, when the pointer leaves
  const GATHER_AT = 90;  // ms: then the bird's dots coming back
  const GATHER = 460;
  const UNSWELL = 160;   // ms: a swell let go before it burst
  const HOVER = false;   // the pointer or a tap turning it into POP! (off since the bird grew)

  // a frame's dots, [col, row, width] in cells, or with glyphs [col, row, glyph]
  // (with data.band, [col, row, width, 1 for a light dot])
  const frameOf = (digits) => {
    const out = [];
    for (let i = 0; i < digits.length; i++) {
      const ch = digits[i];
      if (ch === "0") continue;
      if (data.band) {
        const light = ch > "9";
        out.push([i % cols, Math.floor(i / cols), (dot * (light ? ch.charCodeAt(0) - 96 : +ch)) / 9, light ? 1 : 0]);
      } else {
        out.push([i % cols, Math.floor(i / cols), glyphs ? +ch : (dot * +ch) / 9, 0]);
      }
    }
    return out;
  };
  let frames = [frameOf(data.still)];
  let frame = 0;                  // the frame showing
  let flapFrom = 0, flapAt = 0;   // the wingbeat: frame flapFrom at the time flapAt

  const rnd = (i, k) => {         // a steady number of its own, 0 to 1
    const h = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
    return h - Math.floor(h);
  };
  const clamp = (u) => Math.min(1, Math.max(0, u));
  const easeOut = (u) => 1 - (1 - u) ** 3;
  const easeIn = (u) => u * u * u;
  const spring = (u) => {         // past 1, about 14%, and back
    const c1 = 2.2, c3 = c1 + 1;
    return u <= 0 ? 0 : u >= 1 ? 1 : 1 + c3 * (u - 1) ** 3 + c1 * (u - 1) ** 2;
  };

  // POP!'s dots, [col, row, width, lag], the lag from its middle out
  const popDots = [];
  for (let i = 0; i < pop.w.length; i++) {
    if (pop.w[i] !== "0") popDots.push([i % pop.cols, Math.floor(i / pop.cols), parseInt(pop.w[i], 36) / 35]);
  }
  const reach = Math.hypot(pop.cols, pop.rows) / 2;
  popDots.forEach((d, i) => {
    d.push((Math.hypot(d[0] + 0.5 - pop.cols / 2, d[1] + 0.5 - pop.rows / 2) / reach) * SPREAD + rnd(i, 1) * 40);
  });

  // side: 0 the bird, 1 POP!, since the time `at`; `from`, the bird as it was then, as a whole
  // (its swell, how far its dots had flown, their size), and each of POP!'s dots' scale then
  let side = 0, at = -1e9;
  let from = { swell: 0, travel: 0, size: 1 };
  const popFrom = new Float32Array(popDots.length);
  let burst = null;   // the frame that bursts, held: [col, row, width, way out x, y] in cells
  let mid = [0, 0];   // its middle, cells

  const hold = () => {
    const dots = frames[frame];
    mid = [0, 0];
    for (const d of dots) { mid[0] += d[0] + 0.5; mid[1] += d[1] + 0.5; }
    mid = [mid[0] / dots.length, mid[1] / dots.length];
    burst = dots.map((d, i) => {
      const x = d[0] + 0.5 - mid[0], y = d[1] + 0.5 - mid[1];
      const r = Math.hypot(x, y) || 1;
      const turnBy = (rnd(i, 2) - 0.5) * 0.7;
      const far = (r * 0.9 + 6) * (0.6 + 0.8 * rnd(i, 3));
      const ux = x / r, uy = y / r;
      const wx = ux * Math.cos(turnBy) - uy * Math.sin(turnBy), wy = ux * Math.sin(turnBy) + uy * Math.cos(turnBy);
      return [d[0], d[1], d[2], wx * far, wy * far, d[3]];
    });
  };

  const bird = (e) => {
    if (reduce.matches) return side ? { swell: 0, travel: 1, size: 0, done: true } : { swell: 0, travel: 0, size: 1, done: true };
    if (side) {
      const pre = from.travel > 0.01 ? 0 : SWELL;   // a bird already bursting goes on at once
      const swell = pre ? from.swell + (1 - from.swell) * easeIn(clamp(e / pre)) : from.swell;
      const u = clamp((e - pre) / SCATTER);
      return { swell, travel: from.travel + (1 - from.travel) * easeOut(u),
               size: from.size * (1 - u ** 1.6), done: u >= 1, pre };
    }
    const back = from.travel > 0.01;
    const g = clamp((e - (back ? GATHER_AT : 0)) / (back ? GATHER : UNSWELL));
    return { swell: from.swell * (1 - easeOut(g)), travel: from.travel * (1 - easeOut(g)),
             size: from.size + (1 - from.size) * easeOut(g), done: g >= 1 };
  };
  const popScale = (i, e, pre) => {
    if (reduce.matches) return side;
    if (side) return spring(clamp(popFrom[i] + (e - pre - 30 - popDots[i][3]) / FORM));
    return popFrom[i] * (1 - easeIn(clamp(e / SHRINK)));
  };

  const ctx = canvas.getContext("2d");

  // the glyphs, s px wide at (x, y): one path, the paper in them wound the other way, so a
  // glyph's dot or X stays paper and two glyphs over each other (in the burst) still fill
  const plus = (a, w) => [[w, -a], [w, -w], [a, -w], [a, w], [w, w], [w, a], [-w, a], [-w, w],
    [-a, w], [-a, -w], [-w, -w], [-w, -a]];   // clockwise on the screen
  const CROSS = plus(0.44, 0.15);
  const X = plus(0.4, 0.05).map(([u, v]) => [(u - v) * Math.SQRT1_2, (u + v) * Math.SQRT1_2]).reverse();
  const poly = (pts, x, y, s) => {
    pts.forEach(([u, v], i) => (i ? ctx.lineTo(x + u * s, y + v * s) : ctx.moveTo(x + u * s, y + v * s)));
    ctx.closePath();
  };
  const circle = (x, y, r, paper) => {
    ctx.moveTo(x + r, y);
    ctx.arc(x, y, r, 0, Math.PI * 2, paper);
  };
  const glyphAt = (k, x, y, s) => {
    if (s < 0.6) return;
    if (k === 1) {          // a rounded square, a paper dot in its middle
      const q = s * 0.44;
      if (ctx.roundRect) ctx.roundRect(x - q, y - q, 2 * q, 2 * q, s * 0.16);
      else ctx.rect(x - q, y - q, 2 * q, 2 * q);
      circle(x, y, s * 0.15, true);
    } else if (k === 2) {   // a disc, a paper X through it
      circle(x, y, s * 0.46, false);
      poly(X, x, y, s);
    } else if (k === 3) {   // a cross
      poly(CROSS, x, y, s);
    } else if (k === 4) {   // a ring
      circle(x, y, s * 0.38, false);
      circle(x, y, s * 0.28, true);
    } else if (k === 5) {   // a small dot
      circle(x, y, s * 0.16, false);
    }
  };
  let W = 1, H = 1, cell = 1, dpr = 1, color = "#000", light = "#bdbcb7";
  let raf = 0, drawn = -1;
  const fit = () => {
    const box = canvas.getBoundingClientRect();
    const css = getComputedStyle(mark);
    top = parseFloat(css.getPropertyValue("--mark-top")) || 0;
    band = parseFloat(css.getPropertyValue("--mark-band")) || 40;
    shift = parseFloat(css.getPropertyValue("--mark-shift")) || 0;
    dpr = window.devicePixelRatio || 1;
    W = box.width;
    H = box.height;
    cell = H / band;   // the canvas is the band (it was top + 54 cells, over the tiles)
    if (data.band) {   // the frames' grid is the band: cols across, rows down
      top = 0;
      shift = 0;
      band = data.rows;
      // the frames are the middle cols of a band data.grid cols wide (drawn in the middle);
      // with --mark-crop (phones) the canvas is only those cols, as wide as the window
      const crop = parseFloat(css.getPropertyValue("--mark-crop")) || 0;
      cell = W / (crop || !data.grid ? cols : data.grid);
    }
    canvas.width = Math.max(1, Math.round(W * dpr));
    canvas.height = Math.max(1, Math.round(H * dpr));
    color = getComputedStyle(canvas).color;
    light = getComputedStyle(canvas).getPropertyValue("--dot-light").trim() || light;
    drawn = -1;
    wake();
  };

  // draws the mark at time t; whether it's still on the move
  const draw = (t) => {
    const e = t - at;
    const b = bird(e);
    if (!side && burst && b.done) {   // back together: the wingbeat goes on from where it was
      burst = null;
      flapFrom = frame;
      flapAt = t;
    }
    const flapping = !burst && frames.length > 1 && !reduce.matches;
    if (flapping) {
      const n = frames.length;
      frame = (((flapFrom + Math.floor(((t - flapAt) * fps) / 1000)) % n) + n) % n;
    }
    const moving = !!burst && !(side && b.done && popDots.every((d, i) => popScale(i, e, b.pre) === 1));
    if (!moving && !flapping && drawn === -2) return false;
    if (!moving && flapping && drawn === frame) return true;
    drawn = moving ? -3 : flapping ? frame : -2;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = color;
    ctx.beginPath();
    const ox = (W - cols * cell) / 2 + shift * cell;
    const dotAt = (x, y, r) => {
      if (r < 0.15) return;
      ctx.moveTo(x + r, y);
      ctx.arc(x, y, r, 0, Math.PI * 2);
    };
    // the bird's mark in a cell: with glyphs, its glyph s px wide; else a dot s px wide
    const birdAt = glyphs ? (k, x, y, s) => glyphAt(k, x, y, s) : (w, x, y, s) => dotAt(x, y, (w * s) / 2);
    // the bird in two passes: its ink dots, then its light ones (a new path, in --dot-light)
    for (const tone of data.band ? [0, 1] : [0]) {
      if (tone) {
        ctx.fill();
        ctx.fillStyle = light;
        ctx.beginPath();
      }
      if (!burst) {
        for (const [c, r, w, t] of frames[frame]) {
          if (t === tone) birdAt(w, ox + (c + 0.5) * cell, (top + r + 0.5) * cell, cell);
        }
      } else if (b.size > 0.01) {
        const mx = ox + mid[0] * cell, my = (top + mid[1]) * cell;
        const k = 1 + 0.08 * b.swell, ks = b.size * (1 + 0.25 * b.swell);
        for (const [c, r, w, wx, wy, t] of burst) {
          if (t !== tone) continue;
          const x = ox + (c + 0.5) * cell, y = (top + r + 0.5) * cell;
          birdAt(w, mx + (x - mx) * k + wx * cell * b.travel, my + (y - my) * k + wy * cell * b.travel, cell * ks);
        }
      }
    }
    if (data.band) {
      ctx.fill();
      ctx.fillStyle = color;
      ctx.beginPath();
    }
    if (side || burst) {
      const px = (W - pop.cols * cell) / 2, py = ((band - pop.rows) * cell) / 2;
      const mx = burst ? ox + mid[0] * cell : W / 2, my = burst ? (top + mid[1]) * cell : (band * cell) / 2;
      popDots.forEach(([c, r, w], i) => {
        const s = popScale(i, e, b.pre || 0);
        if (s <= 0) return;
        const x = px + (c + 0.5) * cell, y = py + (r + 0.5) * cell;
        dotAt(mx + (x - mx) * s, my + (y - my) * s, (w * cell * Math.min(s, 1.15)) / 2);
      });
    }
    ctx.fill();
    return moving || flapping;
  };
  const tick = () => {
    raf = draw(performance.now()) && seen ? requestAnimationFrame(tick) : 0;
  };
  const wake = () => {
    if (!raf) raf = requestAnimationFrame(tick);
  };

  let seen = true;    // no drawing while the mark is out of the window
  new IntersectionObserver(([entry]) => {
    seen = entry.isIntersecting;
    if (seen) wake();
  }).observe(canvas);
  new ResizeObserver(fit).observe(canvas);
  fit();

  if (!reduce.matches) {
    fetch(data.flight)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.status))))
      .then((d) => {
        frames = d.frames.map(frameOf);
        frame = data.frame;
        flapFrom = data.frame;
        flapAt = performance.now();
        if (burst) hold();
        drawn = -1;
        wake();
      })
      .catch(() => {});
  }

  const turn = (to) => {
    if (to === side) return;
    const t = performance.now(), e = t - at;
    const b = bird(e);
    popDots.forEach((d, i) => { popFrom[i] = popScale(i, e, b.pre || 0); });
    from = { swell: b.swell, travel: b.travel, size: b.size };
    if (to && !burst) hold();
    side = to;
    at = t;
    mark.classList.toggle("is-pop", to === 1);
    drawn = -1;
    wake();
  };

  // the pointer over the bird (or POP!) turns it, its leaving turns it back; a tap, either way
  const over = (ev) => {
    const box = canvas.getBoundingClientRect();
    const x = ev.clientX - box.left - W / 2, y = ev.clientY - box.top;
    const half = (Math.max(cols, pop.cols) * cell) / 2 + Math.abs(shift) * cell;
    return Math.abs(x) <= half && y >= top * cell && y <= band * cell;
  };
  if (!HOVER) return;
  let touch = false;
  mark.addEventListener("pointerdown", (ev) => { touch = ev.pointerType === "touch"; });
  mark.addEventListener("pointermove", (ev) => { if (ev.pointerType !== "touch") turn(over(ev) ? 1 : 0); });
  mark.addEventListener("pointerleave", (ev) => { if (ev.pointerType !== "touch") turn(0); });
  mark.addEventListener("click", (ev) => { if (touch && over(ev)) turn(side ? 0 : 1); });
})();
