// The magpie flying in dots (since 2026-12-12, the user's ask, after two pins of a horse
// galloping in dots: "까치가 나는 픽셀 에니메이션", then, of its two versions, the all-white one
// for waiting screens): one wingbeat, in place, white dots lit like lamps on black. The dots
// are tools/magpie-flight/flap.py's (--data assets/logo/magpie-flight.json: each frame a digit a
// cell, 0 none, 1 to 9 the dot's size in ninths); drawn here on a canvas, in the canvas's own
// color, at any size, sharp. Where it waits: the screen while a locked page opens (lock.js) and
// the 404. With reduced motion, one frame, still.
//
//   <canvas class="flight" data-flight="/assets/logo/magpie-flight.json" width="62" height="57">
//
// starts by itself; one made later starts with window.siteFlight(canvas), which gives back
// { stop(), beatEnd() }: beatEnd() a promise kept at the end of the wingbeat under way, once a
// whole one has been shown, so a screen can lift between beats, never mid-stroke.
//
// The light (since 2026-12-13, the user's ask, of the first of those pins: "이 예시처럼 까치 등의
// 픽셀 아트에 빛 효과를 넣어줘"; in the pin the horse's rows of dots smear sideways into lines of
// light, over a bloom, the dots sharp in front): each dot a lamp, white-hot in its middle, soft
// at its rim; round the dots a near glow and a wide one; and each row smeared sideways, short
// and bright to long and faint. The light runs past the bird's box (MARGIN): the canvas
// reaches ROOM_X dots further out at each side and ROOM_Y above and below, held there by
// negative margins (style.css, from --flight-rx and --flight-ry), so the page lays out the
// box as before. The glows are worked out at half size, as blurred as they are.
(() => {
  const MARGIN = 2;      // dots of room round the bird, each side: the box the page lays out
  const ROOM_X = 40;     // the light's further room, dots, at each side
  const ROOM_Y = 8;      // and above and below
  const GLOW = [[0.6, 0.3], [3, 0.14], [8, 0.2]];               // [blur, dots; strength]
  const STREAK = [[4, 0.12], [8, 0.16], [16, 0.18], [28, 0.12]]; // [reach, dots; strength]
  const STILL = 1;       // the frame shown still: the wings up, the fingers spread
  const DOT = 0.88;      // a whole dot's width, of its cell: the logo's (since 2026-12-15, with
                         // style.css's --flight-w on the logo's dot; the data's own "dot", 0.74,
                         // is the films' and stays theirs)
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const loads = new Map();
  const load = (src) => {
    if (!loads.has(src)) {
      loads.set(src, fetch(src).then((r) => {
        if (!r.ok) throw new Error(`${src}: ${r.status}`);
        return r.json();
      }));
    }
    return loads.get(src);
  };

  // one dot as a lamp, drawn big once and scaled down to each dot: white-hot to half its
  // radius, the canvas's color at its rim, and a soft edge a fifth of a radius past it
  const LAMP = 64, EDGE = 1.2;
  const lamps = new Map();
  const lamp = (color) => {
    if (!lamps.has(color)) {
      const c = document.createElement("canvas");
      c.width = c.height = LAMP * 2;
      const g = c.getContext("2d");
      const [r, gr, b] = (color.match(/[\d.]+/g) || [255, 255, 255]).map(Number);
      const rim = (a) => `rgba(${r}, ${gr}, ${b}, ${a})`;
      const k = 1 / EDGE;
      const grad = g.createRadialGradient(LAMP, LAMP, 0, LAMP, LAMP, LAMP);
      grad.addColorStop(0, "#fff");
      grad.addColorStop(0.5 * k, "#fff");
      grad.addColorStop(0.92 * k, rim(1));
      grad.addColorStop(k, rim(0.85));
      grad.addColorStop(1, rim(0));
      g.fillStyle = grad;
      g.fillRect(0, 0, LAMP * 2, LAMP * 2);
      lamps.set(color, c);
    }
    return lamps.get(color);
  };
  const sheet = () => document.createElement("canvas");
  const fit = (c, w, h) => {
    w = Math.max(1, Math.round(w));
    h = Math.max(1, Math.round(h));
    if (c.width !== w || c.height !== h) {
      c.width = w;
      c.height = h;
    } else {
      c.getContext("2d").clearRect(0, 0, w, h);
    }
    return c.getContext("2d");
  };

  const fly = (canvas) => {
    const ctx = canvas.getContext("2d");
    let data = null, raf = 0, stopped = false, shown = -1, start = 0;
    const dots = sheet(), half = sheet(), glow = sheet(), halves = [], streaks = [];
    const waiting = [];
    const beat = () => (data.frames.length / data.fps) * 1000;

    const size = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      const w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
      if (w && h && (canvas.width !== w || canvas.height !== h)) {
        canvas.width = w;
        canvas.height = h;
        shown = -1;
      }
    };

    const draw = (i) => {
      const { cols, rows } = data, dot = DOT;
      const cells = data.frames[i];
      const W = canvas.width, H = canvas.height;
      const pitch = Math.min(W / (cols + 2 * (MARGIN + ROOM_X)), H / (rows + 2 * (MARGIN + ROOM_Y)));
      const x0 = (W - cols * pitch) / 2, y0 = (H - rows * pitch) / 2;
      const color = getComputedStyle(canvas).color;
      const [r, g, b] = (color.match(/[\d.]+/g) || [255, 255, 255]).map(Number);
      // the dots, each a lamp
      const d = fit(dots, W, H), one = lamp(color);
      for (let row = 0; row < rows; row++) {
        for (let c = 0; c < cols; c++) {
          const level = cells.charCodeAt(row * cols + c) - 48;
          if (level <= 0) continue;
          const rad = (pitch * dot / 2) * (level / 9) * EDGE;
          d.drawImage(one, x0 + (c + 0.5) * pitch - rad, y0 + (row + 0.5) * pitch - rad, rad * 2, rad * 2);
        }
      }
      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = "lighter";
      // the glows, at half size: each the dots' shadow alone, cast from a copy drawn off the
      // sheet (a canvas filter isn't in every browser; shadows are)
      const hw = W / 2, hh = H / 2;
      fit(half, hw, hh).drawImage(dots, 0, 0, half.width, half.height);
      const gl = fit(glow, hw, hh);
      gl.globalCompositeOperation = "lighter";
      gl.shadowOffsetX = glow.width * 2;
      for (const [blur, a] of GLOW) {
        gl.shadowColor = `rgba(${r}, ${g}, ${b}, ${a})`;
        gl.shadowBlur = (pitch / 2) * blur;
        gl.drawImage(half, -glow.width * 2, 0);
      }
      gl.shadowColor = "transparent";
      ctx.drawImage(glow, 0, 0, W, H);
      // the rows smeared sideways: the dots narrowed (only across, so the rows stay apart)
      // to a column a reach wide, and drawn back out to the whole width, smooth; narrowed
      // by halves first, so every dot counts
      let src = dots, f = 1, k = 0;
      STREAK.forEach(([reach, a], n) => {
        const want = reach * pitch;
        while (f * 2 <= want) {
          const h = halves[k] || (halves[k] = sheet());
          fit(h, src.width / 2, H).drawImage(src, 0, 0, h.width, H);
          src = h;
          f *= 2;
          k += 1;
        }
        const s = streaks[n] || (streaks[n] = sheet());
        fit(s, W / want, H).drawImage(src, 0, 0, s.width, H);
        ctx.globalAlpha = a;
        ctx.drawImage(s, 0, 0, W, H);
      });
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
      ctx.drawImage(dots, 0, 0);
      shown = i;
    };

    const tick = (now) => {
      raf = 0;
      if (stopped) return;
      const t = now - start;
      const i = Math.floor((t / 1000) * data.fps) % data.frames.length;
      if (i !== shown) draw(i);
      // the beats asked for, kept once a whole one has gone by
      for (let k = waiting.length - 1; k >= 0; k--) {
        if (t >= waiting[k].at) waiting.splice(k, 1)[0].keep();
      }
      raf = requestAnimationFrame(tick);
    };

    const play = () => {
      size();
      if (still.matches) {
        draw(STILL);
        waiting.splice(0).forEach((w) => w.keep());
        return;
      }
      start = performance.now();
      if (!raf) raf = requestAnimationFrame(tick);
    };

    const ready = load(canvas.dataset.flight).then((d) => {
      data = d;
      const across = d.cols + 2 * MARGIN;
      canvas.style.aspectRatio = `${across + 2 * ROOM_X} / ${d.rows + 2 * MARGIN + 2 * ROOM_Y}`;
      canvas.style.setProperty("--flight-rx", (ROOM_X / across).toFixed(5));
      canvas.style.setProperty("--flight-ry", (ROOM_Y / across).toFixed(5));
      if (!stopped) play();
    }).catch(() => { /* no bird: the screen and the page work without it */ });

    new ResizeObserver(() => {
      if (!data || stopped) return;
      size();
      if (shown === -1 && still.matches) draw(STILL);  // (playing, the next frame redraws)
    }).observe(canvas);

    return {
      stop() {
        stopped = true;
        if (raf) cancelAnimationFrame(raf);
        raf = 0;
        waiting.splice(0).forEach((w) => w.keep());
      },
      beatEnd() {
        return ready.then(() => new Promise((keep) => {
          if (!data || stopped || still.matches) return keep();
          const t = performance.now() - start, b = beat();
          waiting.push({ at: Math.max(1, Math.ceil(t / b)) * b, keep });
        }));
      },
    };
  };

  window.siteFlight = fly;
  window.siteFlight.load = load;
  window.siteFlight.MARGIN = MARGIN;
  document.querySelectorAll("canvas.flight[data-flight]").forEach((canvas) => {
    if (!canvas.closest(".flight-screen")) fly(canvas);
  });
})();
