// The magpie flying in dots (since 2026-12-12, the user's ask, after two pins of a horse
// galloping in dots: "까치가 나는 픽셀 에니메이션", then, of its two versions, the all-white one
// for waiting screens): one wingbeat, in place, white dots with a soft glow on black. The dots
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
(() => {
  const MARGIN = 2;      // dots of room round the bird, each side, for the glow
  const STILL = 1;       // the frame shown still: the wings up, the fingers spread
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

  const fly = (canvas) => {
    const ctx = canvas.getContext("2d");
    let data = null, raf = 0, stopped = false, shown = -1, start = 0;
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
      const { cols, rows, dot } = data;
      const cells = data.frames[i];
      const W = canvas.width, H = canvas.height;
      const pitch = Math.min(W / (cols + 2 * MARGIN), H / (rows + 2 * MARGIN));
      const x0 = (W - cols * pitch) / 2, y0 = (H - rows * pitch) / 2;
      ctx.clearRect(0, 0, W, H);
      ctx.beginPath();
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const level = cells.charCodeAt(r * cols + c) - 48;
          if (level <= 0) continue;
          const rad = (pitch * dot / 2) * (level / 9);
          const cx = x0 + (c + 0.5) * pitch, cy = y0 + (r + 0.5) * pitch;
          ctx.moveTo(cx + rad, cy);
          ctx.arc(cx, cy, rad, 0, Math.PI * 2);
        }
      }
      // the dots twice, each with its glow, as flap.py lays its two blurs: a wide faint one,
      // then a near one; the dots themselves come out the same
      const color = getComputedStyle(canvas).color;
      const [r, g, b] = (color.match(/[\d.]+/g) || [255, 255, 255]).map(Number);
      ctx.fillStyle = color;
      ctx.shadowColor = `rgba(${r}, ${g}, ${b}, 0.16)`;
      ctx.shadowBlur = pitch * 2.8;
      ctx.fill();
      ctx.shadowColor = `rgba(${r}, ${g}, ${b}, 0.3)`;
      ctx.shadowBlur = pitch * 0.7;
      ctx.fill();
      ctx.shadowBlur = 0;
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
      canvas.style.aspectRatio = `${d.cols + 2 * MARGIN} / ${d.rows + 2 * MARGIN}`;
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
