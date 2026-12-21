// The direction boards' script (REDESIGN-PLAN.md, Phase 1). No library, no build step.
//   1. contrast ratios, worked out from the board's own tokens and printed
//   2. the grid's and the type scale's sizes at this window, printed
//   3. the plates' loops (as redesign/work-screen/), the grid laid over the work screen
//   4. dot type: a word drawn in dots from its own font (direction C's display moments)
//   5. the intro sketch: ten seconds on a 2D canvas, from the real dot data, a pure function of
//      time, so it can be replayed, scrubbed, and opened at any moment with ?t=<seconds>
// With reduced motion nothing moves: the POP! is still, the loops stay stills, and the sketch
// shows its last frame (the slider still steps through it by hand).
(() => {
  const root = document.documentElement;
  root.classList.add('js');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const assets = document.body.dataset.assets || '../../../assets/';
  const $ = (sel, el = document) => el.querySelector(sel);
  const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];

  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, k) => a + (b - a) * k;
  const seg = (t, a, b) => clamp((t - a) / (b - a));
  const expoOut = (k) => (k >= 1 ? 1 : 1 - 2 ** (-10 * k));
  const cubicOut = (k) => 1 - (1 - k) ** 3;
  const inOut = (k) => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2);
  const backOut = (k) => 1 + 2.4 * (k - 1) ** 3 + 1.4 * (k - 1) ** 2;
  const TAU = Math.PI * 2;

  // ── colours, read from the tokens ───────────────────────────────────────────────────────────
  // A token's colour where it is used: resolved by the browser on a probe inside that ground.
  const probes = new Map();
  const rgbOf = (token, scope = document.body) => {
    let probe = probes.get(scope);
    if (!probe) {
      probe = document.createElement('i');
      probe.hidden = true;
      scope.append(probe);
      probes.set(scope, probe);
    }
    probe.style.color = `var(${token})`;
    const m = getComputedStyle(probe).color.match(/[\d.]+/g) || [0, 0, 0];
    return [+m[0], +m[1], +m[2]];
  };
  const mix = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
  const css = (c, a = 1) => (a >= 1 ? `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})` : `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a.toFixed(3)})`);
  const ramp = (stops, n) =>
    Array.from({ length: n }, (_, i) => {
      const k = (i / (n - 1)) * (stops.length - 1);
      const s = Math.min(stops.length - 2, Math.floor(k));
      return css(mix(stops[s], stops[s + 1], k - s));
    });
  const luminance = (c) => {
    const f = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]);
  };
  const contrast = (a, b) => {
    const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return (hi + 0.05) / (lo + 0.05);
  };

  // ── 1. contrast ─────────────────────────────────────────────────────────────────────────────
  for (const row of $$('tr[data-fg]')) {
    const scope = $(`[data-probe="${row.dataset.on}"]`) || document.body;
    const fg = rgbOf(row.dataset.fg, scope), bg = rgbOf(row.dataset.bg, scope);
    const r = contrast(fg, bg);
    const sample = $('.sample', row);
    if (sample) {
      sample.style.color = css(fg);
      sample.style.background = css(bg);
    }
    $('.ratio', row).textContent = `${(Math.floor(r * 100) / 100).toFixed(2)} : 1`;
    $('.use', row).textContent = r >= 4.5 ? 'Any text' : r >= 3 ? 'Large text, rules and focus rings only' : 'Dots and pictures only: not text, not a focus ring';
  }

  // ── 2. sizes at this window ─────────────────────────────────────────────────────────────────
  const measure = () => {
    const fig = $('.gridfig');
    if (fig) {
      const cols = $('.gridfig-cols', fig);
      const px = (v) => `${Math.round(parseFloat(v) * 10) / 10} px`;
      const set = (key, v) => $$(`[data-g="${key}"]`).forEach((el) => (el.textContent = v));
      set('margin', px(getComputedStyle(fig).paddingLeft));
      set('gutter', px(getComputedStyle(cols).columnGap));
      set('column', px(cols.firstElementChild.getBoundingClientRect().width));
      set('window', `${root.clientWidth} px`);
    }
    for (const row of $$('.scale-row')) {
      const size = parseFloat(getComputedStyle($('.scale-sample', row)).fontSize);
      $('[data-px]', row).textContent = `${Math.round(size * 10) / 10} px here`;
    }
  };
  measure();
  addEventListener('resize', measure);

  // ── 3. the work screen ──────────────────────────────────────────────────────────────────────
  // POP! pops in once, when the statement is first seen.
  const statement = $('.screen .statement');
  if (statement) {
    const seen = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        statement.classList.add('is-in');
        seen.disconnect();
      }
    }, { threshold: 0.6 });
    seen.observe(statement);
  }

  // A plate's loop: on a fine pointer it plays while the plate is hovered or focused; on touch
  // while the plate is mostly in view. Its file loads the first time it is wanted.
  const saveData = navigator.connection && navigator.connection.saveData;
  if (!still.matches && !saveData) {
    const plates = $$('.plate[data-video]');
    const play = (p, on) => {
      const v = $('video', p);
      if (on) {
        if (!v.src) v.src = p.dataset.video;
        v.play().then(() => p.classList.add('is-playing')).catch(() => {});
      } else {
        p.classList.remove('is-playing');
        v.pause();
      }
    };
    if (fine.matches) {
      for (const p of plates) {
        p.addEventListener('pointerenter', () => play(p, true));
        p.addEventListener('pointerleave', () => play(p, false));
        p.addEventListener('focus', () => play(p, true));
        p.addEventListener('blur', () => play(p, false));
      }
    } else {
      const io = new IntersectionObserver((es) => es.forEach((e) => play(e.target, e.intersectionRatio > 0.6)), { threshold: [0, 0.6, 1] });
      plates.forEach((p) => io.observe(p));
    }
  }

  // The twelve columns, laid over the work screen.
  for (const button of $$('[data-grid-toggle]')) {
    button.addEventListener('click', () => {
      const on = button.getAttribute('aria-pressed') !== 'true';
      button.setAttribute('aria-pressed', String(on));
      button.textContent = on ? 'Hide the grid' : 'Show the grid';
      $('.screen').classList.toggle('show-grid', on);
    });
  }

  // The other boards open at the section being read here.
  const tabs = $$('.tabs a[data-href]');
  if (tabs.length) {
    const reading = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.isIntersecting) tabs.forEach((a) => (a.href = `${a.dataset.href}#${e.target.id}`));
      }
    }, { rootMargin: '-45% 0px -50% 0px' });
    $$('.sec[id]').forEach((s) => reading.observe(s));
  }

  // ── 4. dot type ─────────────────────────────────────────────────────────────────────────────
  // A word redrawn as dots on one pitch, sampled from its own font: [data-dots="<rows>"], rows
  // being the dots in a capital's height. The word stays in the page for screen readers.
  const dotType = async (el) => {
    const text = el.textContent.trim();
    const rows = Number(el.dataset.dots) || 12;
    const cs = getComputedStyle(el);
    const F = 200; // sampled at this size, whatever the size on the page
    const font = `${cs.fontWeight} ${F}px ${cs.fontFamily}`;
    try {
      await document.fonts.load(font, text);
    } catch {
      return;
    }
    const c = document.createElement('canvas');
    const x = c.getContext('2d', { willReadFrequently: true });
    const tracking = (parseFloat(cs.letterSpacing) || 0) * (F / parseFloat(cs.fontSize));
    const setup = () => {
      x.font = font;
      if ('letterSpacing' in x) x.letterSpacing = `${tracking}px`;
      x.textBaseline = 'alphabetic';
    };
    setup();
    const cap = x.measureText('H').actualBoundingBoxAscent;
    const cell = cap / rows;
    const m = x.measureText(text);
    const up = Math.ceil(m.actualBoundingBoxAscent / cell), down = Math.ceil(m.actualBoundingBoxDescent / cell);
    const colsN = Math.ceil((m.actualBoundingBoxLeft + m.actualBoundingBoxRight) / cell);
    c.width = Math.ceil(colsN * cell);
    c.height = Math.ceil((up + down) * cell);
    setup();
    x.fillText(text, m.actualBoundingBoxLeft, up * cell);
    const data = x.getImageData(0, 0, c.width, c.height).data;
    let dots = '';
    for (let r = 0; r < up + down; r++) {
      for (let q = 0; q < colsN; q++) {
        const x0 = Math.floor(q * cell), x1 = Math.floor((q + 1) * cell), y0 = Math.floor(r * cell), y1 = Math.floor((r + 1) * cell);
        let sum = 0, n = 0;
        for (let py = y0; py < y1; py += 2) {
          for (let px = x0; px < x1; px += 2) {
            sum += data[(py * c.width + px) * 4 + 3];
            n++;
          }
        }
        const cover = n ? sum / (n * 255) : 0;
        if (cover < 0.14) continue;
        const size = cover >= 0.6 ? 1 : lerp(0.42, 1, cover / 0.6);
        dots += `<circle cx="${q + 0.5}" cy="${r + 0.5}" r="${(0.46 * size).toFixed(3)}" style="--i:${(q * 7 + r * 13) % 23}"/>`;
      }
    }
    const em = cell / F; // one dot's pitch, in ems of the word's own size
    const label = document.createElement('span');
    label.className = 'sr-only';
    label.textContent = text;
    el.textContent = '';
    el.append(label);
    el.insertAdjacentHTML('beforeend',
      `<svg class="dots" aria-hidden="true" viewBox="0 0 ${colsN} ${up + down}" style="display:inline-block;height:${((up + down) * em).toFixed(4)}em;width:auto;max-width:100%;vertical-align:${(-down * em).toFixed(4)}em">${dots}</svg>`);
    el.classList.add('is-dotted');
  };
  $$('[data-dots]').forEach(dotType);

  // ── 5. the intro sketch ─────────────────────────────────────────────────────────────────────
  const DUR = 10;        // seconds
  const GATHER = 2.0;    // the dots have gathered into the magpie
  const TURN0 = 2.8;     // after one wingbeat, the magpie spins into the persimmon
  const RIPE0 = 4.2;     // the persimmon, small and green: it swells and ripens
  const POP = 7.0;       // it bursts
  const S0 = 0.76;       // the persimmon's size before it swells

  const rng = (seed) => () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);

  const sketch = async (fig) => {
    const canvas = $('canvas', fig), ctx = canvas.getContext('2d');
    const replay = $('[data-replay]', fig), scrub = $('input[type="range"]', fig), out = $('output', fig), note = $('.sketch-still', fig);
    const cs = getComputedStyle(fig);
    const tok = (name) => cs.getPropertyValue(name).trim();
    const C = (name) => rgbOf(name, fig);
    const T = {
      from: C('--sk-from'), to: C('--sk-to'), inkFrom: C('--sk-ink-from'), inkTo: C('--sk-ink-to'),
      dark: C('--sk-bird-dark'), light: C('--sk-bird-light'), unripe: C('--sk-unripe'),
      calyxFrom: C('--sk-calyx-from'), calyxTo: C('--sk-calyx-to'), accent: C('--persimmon'), ripe: C('--ripe'),
      glow: parseFloat(tok('--sk-glow')) || 0, bounce: tok('--sk-bounce') === '1', pop: tok('--sk-pop'),
      display: tok('--font-display'), displayWeight: tok('--display-weight') || '400', tracking: parseFloat(tok('--display-tracking')) || 0,
      leading: parseFloat(tok('--display-leading')) || 1, text: tok('--font-text'), textWeight: tok('--text-weight') || '400', mono: tok('--font-mono'),
    };
    const line1 = fig.dataset.line1, line2 = fig.dataset.line2;

    let mag, per, pop;
    try {
      [mag, per, pop] = await Promise.all(
        ['about/magpie-pied.json', 'about/persimmon-dots.json', 'about/pop-dots.json'].map((f) => fetch(assets + f).then((r) => r.json())));
      await Promise.all([
        document.fonts.load(`${T.displayWeight} 40px ${T.display}`, line1 + line2),
        document.fonts.load(`${T.textWeight} 16px ${T.text}`, line1),
        document.fonts.load(`400 12px ${T.mono}`, 'SELECTED WORK'),
      ]).catch(() => {});
    } catch {
      // no dot data: most likely the page was opened as a file and not through a server
      note.hidden = false;
      note.textContent = 'The sketch could not load its dot data. Open this page through a local server, from the repository root.';
      $('.sketch-controls', fig).hidden = true;
      return;
    }
    // the header's magpie, dot for dot, from the logo on this page
    const logo = [];
    const d = ($('.logo path') || { getAttribute: () => '' }).getAttribute('d') || '';
    for (const m of d.matchAll(/M([\d.]+) ([\d.]+)a([\d.]+)/g)) {
      if (+m[2] > 1) logo.push([+m[1] + +m[3], +m[2] - 1, +m[3]]); // the row above the viewBox is cut off
    }
    logo.sort((a, b) => a[0] - b[0]);

    // the plates' pictures, for the page the intro lands on
    const pictures = $$('.plate.lead .frame img').slice(0, 2).map((img) => {
      const im = new Image();
      im.src = img.currentSrc || img.src;
      im.onload = () => !playing && draw();
      const pos = (getComputedStyle(img).objectPosition || '50% 50%').split(' ').map((v) => parseFloat(v) / 100);
      return { im, px: pos[0], py: pos[1] };
    });

    // ── the dots ──
    const rand = rng(7);
    const centre = (pts) => {
      let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
      for (const [x, y] of pts) {
        x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      }
      return [(x0 + x1) / 2 + 0.5, (y0 + y1) / 2 + 0.5, y0, y1];
    };
    // the magpie's wingbeat: each frame as [x, y, size, white], about the middle of the whole beat
    const cellsOf = (f) => {
      const list = [];
      for (let i = 0; i < mag.frames[f].length; i++) {
        const level = mag.frames[f].charCodeAt(i) - 48;
        if (level > 0) list.push([i % mag.cols, Math.floor(i / mag.cols), level / 9, mag.white[f][i] === '1']);
      }
      return list;
    };
    const rawFrames = mag.frames.map((_, f) => cellsOf(f));
    const [mcx, mcy] = centre(rawFrames.flat());
    const frames = rawFrames.map((list) => list.map(([c, r, s, w]) => [c + 0.5 - mcx, r + 0.5 - mcy, s, w]));
    const [pcx, pcy, py0, py1] = centre(per.cells);

    // every persimmon dot is one particle; each is paired with a magpie dot at the same angle
    // round the middle, so the turn is a spin and not a shuffle
    const polar = (x, y) => ({ x, y, a: Math.atan2(y, x), r: Math.hypot(x, y) });
    const byAngle = (p, q) => p.a - q.a || p.r - q.r;
    const birds = frames[0].map(([x, y, s, w]) => ({ ...polar(x, y), s, w })).sort(byAngle);
    const fruit = per.cells.map(([c, r, s, hex]) => ({ ...polar(c + 0.5 - pcx, r + 0.5 - pcy), s, calyx: hex !== 'ff7c32', row: r })).sort(byAngle);
    const maxR = Math.max(...birds.map((b) => b.r));
    let lastBird = -1;
    const dots = fruit.map((f, k) => {
      const bi = Math.floor((k * birds.length) / fruit.length), b = birds[bi];
      const first = bi !== lastBird;
      lastBird = bi;
      let da = f.a - b.a;
      if (da > Math.PI) da -= TAU;
      if (da < -Math.PI) da += TAU;
      const ang = f.a + (rand() - 0.5) * 0.7, speed = (0.8 + 1.9 * rand() ** 0.8) * (0.55 + f.r / 22);
      return {
        px: f.x, py: f.y, pa: f.a, pr: f.r, ps: f.s, calyx: f.calyx,
        mx: b.x, my: b.y, ma: b.a, mr: b.r, ms: first ? b.s : 0, mw: b.w, da,
        gx: rand() * 1.2 - 0.1, gy: rand() * 1.2 - 0.1, gb: 5 + rand() * 15, gd: rand() * 0.6, dx: (rand() - 0.5) * 0.05, dy: (rand() - 0.5) * 0.05,
        td: 0.35 * (b.r / maxR),
        ro: clamp((1 - (f.row - py0) / (py1 - py0)) * 0.72 + rand() * 0.28),
        vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed, near: rand() < 0.22 ? 0.5 + rand() : 0,
        home: null, hd: rand() * 0.5,
      };
    });
    // which dots land: the orange ones, picked at random, then matched left to right
    const orange = dots.filter((p) => !p.calyx).map((p) => [rand(), p]).sort((a, b) => a[0] - b[0]).map(([, p]) => p);
    const landing = orange.slice(0, pop.cells.length).sort((a, b) => a.px - b.px);
    const popCells = [...pop.cells].sort((a, b) => a[0] - b[0]);
    landing.forEach((p, i) => (p.home = { kind: 'pop', c: popCells[i][0], r: popCells[i][1], s: popCells[i][2] }));
    const flying = orange.slice(pop.cells.length, pop.cells.length + logo.length).sort((a, b) => a.px - b.px);
    flying.forEach((p, i) => (p.home = { kind: 'logo', c: logo[i][0], r: logo[i][1], s: logo[i][2] }));

    // colours, as ready-made strings
    const N = 24;
    const turnLut = [ramp([T.dark, T.unripe], N), ramp([T.light, T.unripe], N), ramp([T.dark, T.calyxFrom], N), ramp([T.light, T.calyxFrom], N)];
    const ripeLut = ramp([T.unripe, T.accent, T.ripe], 48);
    const popLut = ramp([T.ripe, T.accent], N), logoLut = ramp([T.ripe, T.inkTo], N), calyxLut = ramp([T.calyxFrom, T.calyxTo], N);
    const darkCss = css(T.dark), lightCss = css(T.light);
    const at = (lut, k) => lut[Math.round(clamp(k) * (lut.length - 1))];

    // ── the frame's layout, in CSS pixels ──
    let W = 0, H = 0, dpr = 1, L = null;
    const fontOf = (weight, px, family) => `${weight} ${px.toFixed(2)}px ${family}`;
    const track = (px) => {
      if ('letterSpacing' in ctx) ctx.letterSpacing = `${px.toFixed(2)}px`;
    };
    const layout = () => {
      const narrow = W < 560;
      const m = narrow ? 14 : W * 0.033;
      const headerH = narrow ? 40 : clamp(H * 0.085, 36, 64);
      const fs = narrow ? W * 0.105 : Math.min(W * 0.064, H * 0.13);
      ctx.font = fontOf(T.displayWeight, fs, T.display);
      track(T.tracking * fs);
      const popH = 0.74 * fs, pp = popH / pop.rows, popW = pop.cols * pp, gap = 0.26 * fs;
      const words = line2.split(' ');
      const fits = ctx.measureText(line2).width + gap + popW <= W - 2 * m;
      const lines = fits ? [line1, line2] : [line1, words.slice(0, -1).join(' '), words[words.length - 1]];
      const lh = fs * Math.max(1, T.leading + 0.02);
      const top = headerH + H * (narrow ? 0.05 : 0.06);
      const base = lines.map((_, i) => top + fs * 0.82 + i * lh);
      const lastW = ctx.measureText(lines[lines.length - 1]).width;
      track(0);
      const lastBase = base[base.length - 1];
      const labelY = lastBase + (narrow ? 26 : fs * 0.62);
      const lw = clamp(W * 0.045, 34, 62);
      L = {
        narrow, m, headerH, fs, lines, base, pp,
        popX: m + lastW + gap, popY: lastBase - popH,
        labelY, platesY: labelY + (narrow ? 12 : 14),
        lp: lw / 20, logoX: W / 2 - lw / 2, logoY: headerH / 2 - (lw / 20) * 4.5,
        cx: W / 2, cy: H * (narrow ? 0.44 : 0.46),
        p: Math.min((W * (narrow ? 0.82 : 0.5)) / mag.cols, (H * 0.66) / mag.rows),
        unit: Math.min(W, H),
      };
    };

    // the persimmon's size and tremble at a moment
    const swell = (t) => {
      const k = seg(t, 6.3, POP);
      const s = lerp(S0, 1, inOut(seg(t, RIPE0, 6.4))) * (1 + 0.006 * Math.sin((t - RIPE0) * 2.4)) * (1 + 0.07 * k * k);
      const amp = L.p * 0.45 * k * k;
      return [s, Math.sin(t * 47) * amp, Math.cos(t * 59) * amp];
    };

    // ── drawing ──
    const MAX = dots.length + 64;
    const X = new Float32Array(MAX), Y = new Float32Array(MAX), R = new Float32Array(MAX), A = new Float32Array(MAX), K = new Array(MAX);
    let n = 0;
    const put = (x, y, r, a, k) => {
      if (r < 0.12 || a < 0.01) return;
      X[n] = x; Y[n] = y; R[n] = r; A[n] = a; K[n] = k; n++;
    };

    const collect = (t) => {
      n = 0;
      const { cx, cy, p, unit } = L, base = (p * mag.dot) / 2;
      if (t < GATHER) {
        // out of focus, adrift, then gathering into the magpie as the focus pulls in
        for (const q of dots) {
          if (!q.ms) continue;
          const e = expoOut(seg(t, 0.25 + q.gd, 1.4 + q.gd));
          const x = lerp(q.gx * W + q.dx * W * t, cx + q.mx * p, e), y = lerp(q.gy * H + q.dy * H * t, cy + q.my * p, e);
          const r0 = base * q.ms, blur = q.gb * (unit / 620) * (1 - e) ** 1.2, r = r0 + blur;
          const a = seg(t, q.gd * 0.5, 0.45 + q.gd * 0.5) * (blur > 0.05 ? clamp(0.06 + (r0 / r) ** 1.4) : 1);
          put(x, y, r, a, q.mw ? lightCss : darkCss);
        }
      } else if (t < TURN0) {
        // one wingbeat, straight from the frames
        const f = Math.floor((t - GATHER) * mag.fps) % frames.length;
        for (const [x, y, s, w] of frames[f]) put(cx + x * p, cy + y * p, base * s, 1, w ? lightCss : darkCss);
      } else if (t < RIPE0) {
        // the spin: every dot goes once round the middle, from its place in the magpie to its place in the persimmon
        for (const q of dots) {
          const e = inOut(seg(t, TURN0 + q.td, TURN0 + q.td + 1.05));
          const a = q.ma + (q.da + TAU) * e, r = lerp(q.mr, q.pr * S0, e) * (1 - 0.2 * Math.sin(Math.PI * e));
          put(cx + Math.cos(a) * r * p, cy + Math.sin(a) * r * p, base * lerp(q.ms, q.ps * S0, e), 1, at(turnLut[(q.calyx ? 2 : 0) + (q.mw ? 1 : 0)], e));
        }
      } else if (t < POP) {
        const [s, ox, oy] = swell(t);
        const calyx = at(calyxLut, 0);
        for (const q of dots) {
          const ripe = seg(t, RIPE0 + 0.2 + q.ro * 1.5, RIPE0 + 1.1 + q.ro * 1.5);
          put(cx + q.px * p * s + ox, cy + q.py * p * s + oy, base * q.ps * s, 1, q.calyx ? calyx : at(ripeLut, ripe));
        }
      } else {
        // the burst: out, slowing, and down; the dots with a home turn towards it and land
        const u = t - POP, [s, ox, oy] = swell(POP), drag = (1 - Math.exp(-2.4 * u)) / 2.4;
        const calyx = at(calyxLut, seg(u, 0, 0.5)), ripe = at(ripeLut, 1);
        for (const q of dots) {
          const bx = cx + q.px * p * s + ox + q.vx * unit * drag, by = cy + q.py * p * s + oy + q.vy * unit * drag;
          const r0 = base * q.ps * s;
          if (!q.home) {
            put(bx, by + 0.9 * H * u * u, r0 * (1 + q.near * 1.5 * seg(u, 0, 1)), (1 - seg(u, 0.3, 1.05)) * (q.near ? 0.4 : 1), q.calyx ? calyx : ripe);
            continue;
          }
          const k = seg(u, 0.12 + q.hd, 1.12 + q.hd), h = T.bounce ? clamp(backOut(k), 0, 1.2) : inOut(k);
          const isPop = q.home.kind === 'pop';
          const tx = isPop ? L.popX + (q.home.c + 0.5) * L.pp : L.logoX + q.home.c * L.lp;
          const ty = isPop ? L.popY + (q.home.r + 0.5) * L.pp : L.logoY + q.home.r * L.lp;
          const tr = isPop ? L.pp * 0.49 * q.home.s : L.lp * q.home.s;
          const land = T.bounce ? 1 + 0.6 * Math.sin(Math.PI * seg(k, 0.82, 1)) * (k < 1 ? 1 : 0) : 1;
          put(lerp(bx, tx, h), lerp(by, ty, h), lerp(r0, tr, clamp(h)) * land, 1, at(isPop ? popLut : logoLut, k));
        }
      }
    };

    const cover = (pic, x, y, w, h) => {
      const { im } = pic;
      if (!im.complete || !im.naturalWidth) return false;
      const k = Math.max(w / im.naturalWidth, h / im.naturalHeight), sw = w / k, sh = h / k;
      ctx.drawImage(im, (im.naturalWidth - sw) * pic.px, (im.naturalHeight - sh) * pic.py, sw, sh, x, y, w, h);
      return true;
    };

    // the page the intro lands on: header, statement, the label row and the first plates
    const page = (u) => {
      const a = inOut(seg(u, 0.55, 1.35));
      if (a <= 0) return;
      const { m, fs, lines, base, headerH, narrow } = L, ink = T.inkTo, rise = (1 - a) * fs * 0.12;
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = css(ink, a);
      ctx.font = fontOf(T.displayWeight, fs, T.display);
      track(T.tracking * fs);
      ctx.textAlign = 'left';
      lines.forEach((line, i) => ctx.fillText(line, m, base[i] + rise));
      track(0);
      const small = narrow ? 11 : clamp(W * 0.0105, 11, 15);
      ctx.font = fontOf(T.textWeight, small, T.text);
      ctx.fillText(narrow ? 'Work' : 'Work   Archive', m, headerH / 2 + small * 0.35);
      ctx.textAlign = 'right';
      ctx.fillText(narrow ? 'About' : 'About   Resume', W - m, headerH / 2 + small * 0.35);
      const b = inOut(seg(u, 0.8, 1.6));
      if (b > 0) {
        const tiny = narrow ? 8 : clamp(W * 0.0078, 8, 11);
        ctx.font = fontOf('400', tiny, T.mono);
        track(tiny * 0.08);
        ctx.fillStyle = css(mix(T.to, ink, 0.62), b);
        ctx.fillText('2020 \u2013 2026', W - m, L.labelY);
        ctx.textAlign = 'left';
        ctx.fillText('SELECTED WORK', m, L.labelY);
        track(0);
        const g = narrow ? 0 : W * 0.02, bw = narrow ? W - 2 * m : (W - 2 * m - g) / 2, bh = narrow ? bw * 1.25 : bw * 0.8;
        ctx.globalAlpha = b;
        for (let i = 0; i < (narrow ? 1 : 2); i++) {
          const x = m + i * (bw + g), y = L.platesY + (1 - b) * 10;
          ctx.fillStyle = css(mix(T.to, ink, 0.1));
          ctx.fillRect(x, y, bw, bh);
          if (pictures[i]) cover(pictures[i], x, y, bw, bh);
        }
        ctx.globalAlpha = 1;
      }
      ctx.textAlign = 'left';
    };

    const subtitle = (t) => {
      const lines = [[line1, 0.65, 2.65], [line2, 4.5, 6.95]];
      for (const [text, from, to] of lines) {
        const a = Math.min(seg(t, from, from + 0.3), 1 - seg(t, to - 0.3, to));
        if (a <= 0) continue;
        const px = clamp(W * 0.021, 13, 24);
        ctx.font = fontOf(T.textWeight, px, T.text);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'alphabetic';
        ctx.fillStyle = css(T.inkFrom, a * 0.92);
        ctx.fillText(text, W / 2, H * 0.9);
        ctx.textAlign = 'left';
      }
    };

    let t = 0, playing = false, raf = 0, t0 = 0;
    const draw = () => {
      if (!L) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const u = t - POP;
      // the ground: night, then (A) the burst's light floods it to paper
      let lit = T.pop === 'flood' ? cubicOut(seg(u, 0, 0.75)) : 0;
      ctx.fillStyle = css(lit >= 1 ? T.to : T.from);
      ctx.fillRect(0, 0, W, H);
      if (lit > 0 && lit < 1) {
        // a disc of daylight with a soft, warm edge, growing from the burst till it covers the frame
        const reach = Math.hypot(Math.max(L.cx, W - L.cx), Math.max(L.cy, H - L.cy)) * 1.25 * lit;
        const g = ctx.createRadialGradient(L.cx, L.cy, reach * 0.72, L.cx, L.cy, reach);
        g.addColorStop(0, css(T.to));
        g.addColorStop(0.55, css(mix(T.to, T.accent, 0.35), 0.75));
        g.addColorStop(1, css(T.accent, 0));
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
      }
      if (T.pop === 'flash' && u > 0 && u < 1) {
        const g = ctx.createRadialGradient(L.cx, L.cy, 0, L.cx, L.cy, L.unit * (0.45 + 0.6 * u));
        g.addColorStop(0, css(mix(T.accent, T.light, 0.5), 0.55 * (1 - u) ** 2));
        g.addColorStop(1, css(T.accent, 0));
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
      }
      if (u > 0) page(u);
      collect(t);
      // the glow, while it is night: each dot again, larger and faint, adding up
      const glow = T.glow * (1 - lit);
      if (glow > 0.02) {
        ctx.globalCompositeOperation = 'lighter';
        for (let i = 0; i < n; i++) {
          ctx.globalAlpha = A[i] * 0.11 * glow;
          ctx.fillStyle = K[i];
          ctx.beginPath();
          ctx.arc(X[i], Y[i], R[i] * 2.6 + 1.5, 0, TAU);
          ctx.fill();
        }
        ctx.globalCompositeOperation = 'source-over';
      }
      let fill = '';
      for (let i = 0; i < n; i++) {
        ctx.globalAlpha = A[i];
        if (K[i] !== fill) ctx.fillStyle = fill = K[i];
        ctx.beginPath();
        ctx.arc(X[i], Y[i], R[i], 0, TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      subtitle(t);
    };

    const show = (v) => {
      t = clamp(v, 0, DUR);
      const label = `${t.toFixed(1)} s`;
      if (out.textContent !== label) out.textContent = label;
      scrub.value = t.toFixed(2);
    };
    const tick = (now) => {
      raf = 0;
      if (!playing) return;
      show((now - t0) / 1000);
      draw();
      if (t >= DUR) playing = false;
      else raf = requestAnimationFrame(tick);
    };
    const play = (from = t) => {
      show(from >= DUR ? 0 : from);
      playing = true;
      t0 = performance.now() - t * 1000;
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const hold = (v) => {
      playing = false;
      show(v);
      draw();
    };

    const resize = () => {
      const box = canvas.getBoundingClientRect();
      if (!box.width || !box.height) return;
      W = box.width; H = box.height;
      dpr = Math.min(devicePixelRatio || 1, 2);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      layout();
      draw();
    };
    new ResizeObserver(resize).observe(canvas);
    resize();

    replay.addEventListener('click', () => play(0));
    scrub.addEventListener('input', () => hold(Number(scrub.value)));

    // it plays once, when it is first seen; it waits while it is out of sight
    const asked = new URLSearchParams(location.search).get('t');
    let started = asked !== null, waiting = false;
    const quiet = () => {
      replay.hidden = still.matches;
      note.hidden = !still.matches;
      if (still.matches) hold(DUR);
    };
    still.addEventListener('change', quiet);
    quiet();
    if (asked !== null) hold(Number(asked) || 0);
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting) {
        if (still.matches) return;
        if (!started) {
          started = true;
          play(0);
        } else if (waiting) play();
        waiting = false;
      } else if (playing) {
        playing = false;
        waiting = true;
      }
    }, { threshold: 0.35 }).observe(canvas);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && playing) {
        playing = false;
        waiting = true;
      } else if (!document.hidden && waiting && !still.matches) {
        waiting = false;
        play();
      }
    });
    fig.classList.add('is-ready');
  };
  $$('[data-sketch]').forEach(sketch);
})();
