// TypeLab's fills on one letter (components/bespoke/TypeLab.astro, data-fill): the letter in
// Amibes Display, a font made in TypeLab, in halftone, then lines, then dots, each growing in. It runs
// only in view; with reduced motion it stands in halftone.
import { onPage, reducedMotion } from '../lifecycle';

const INK = '#161616';
const FAMILY = 'Fill Amibes';
const FILE = '/fonts/amibes-display-400.woff2';
/** Seconds a fill stays, and the share of them it takes to grow in. */
const STAY = 1.9;
const GROW = 0.42;
let face: Promise<unknown> | undefined;

/**
 * The ink of a picture (its alpha), blurred by sigma pixels: three box blurs, as good as a Gaussian.
 * Worked out here and not by the canvas's own filter, which Safari has not: every browser draws the same letter.
 */
function soften(rgba: Uint8ClampedArray, w: number, h: number, sigma: number): Float32Array {
  let from = new Float32Array(w * h);
  let to = new Float32Array(w * h);
  for (let i = 0; i < from.length; i++) from[i] = (rgba[i * 4 + 3] ?? 0) / 255;
  const r = Math.max(1, Math.round((Math.sqrt(4 * sigma * sigma + 1) - 1) / 2));
  /** One blur along lines of n places, step apart; the lines start every next places. */
  const pass = (lines: number, next: number, n: number, step: number): void => {
    for (let line = 0; line < lines; line++) {
      const o = line * next;
      let sum = 0;
      for (let i = 0; i < Math.min(r, n); i++) sum += from[o + i * step]!;
      for (let i = 0; i < n; i++) {
        if (i + r < n) sum += from[o + (i + r) * step]!;
        if (i - r > 0) sum -= from[o + (i - r - 1) * step]!;
        to[o + i * step] = Math.max(0, sum / (2 * r + 1));
      }
    }
    [from, to] = [to, from];
  };
  for (let k = 0; k < 3; k++) {
    pass(h, w, w, 1);
    pass(w, 1, h, w);
  }
  return from;
}

/**
 * Where a word's ink lies from its origin, in ems, read off the word drawn: Safari's measureText
 * gives another box than Chrome's, and the letter stood smaller and off its middle.
 */
function inkOf(word: string): { left: number; top: number; wide: number; tall: number } {
  const em = 400;
  const c = document.createElement('canvas');
  const x = c.getContext('2d', { willReadFrequently: true });
  const whole = { left: 0, top: -1, wide: Math.max(1, word.length), tall: 1 };
  if (!x) return whole;
  const w = (c.width = em * (word.length + 2));
  const h = (c.height = em * 3);
  x.font = `400 ${em}px "${FAMILY}"`;
  x.fillText(word, em, em * 2);
  const { data } = x.getImageData(0, 0, w, h);
  let [l, t, r, b] = [w, h, -1, -1];
  for (let i = 0; i < w * h; i++) {
    if ((data[i * 4 + 3] ?? 0) < 128) continue;
    const at = i % w;
    const down = (i - at) / w;
    l = Math.min(l, at);
    r = Math.max(r, at);
    t = Math.min(t, down);
    b = down;
  }
  if (r < 0) return whole;
  return { left: l / em - 1, top: t / em - 2, wide: (r + 1 - l) / em, tall: (b + 1 - t) / em };
}

function fill(canvas: HTMLCanvasElement): () => void {
  const x = canvas.getContext('2d');
  const word = canvas.dataset.fill ?? '';
  if (!x) return () => {};
  const solid = document.createElement('canvas');
  const y = solid.getContext('2d', { willReadFrequently: true });
  const still = reducedMotion();
  let W = 0;
  let H = 0;
  let size = 0;
  let data: Float32Array | undefined; // the letter, softened: how much ink there is at a place, 0 to 1

  const lay = (): void => {
    if (!y) return;
    const box = canvas.getBoundingClientRect();
    const density = Math.min(devicePixelRatio, 2);
    W = canvas.width = solid.width = Math.max(1, Math.round(box.width * density));
    H = canvas.height = solid.height = Math.max(1, Math.round(box.height * density));
    const is = inkOf(word);
    size = Math.min((W * 0.5) / is.wide, (H * 0.5) / is.tall);
    y.font = `400 ${size}px "${FAMILY}"`;
    y.fillStyle = INK;
    y.fillText(word, (W - is.wide * size) / 2 - is.left * size, (H - is.tall * size) / 2 - is.top * size);
    data = soften(y.getImageData(0, 0, W, H).data, W, H, size * 0.014);
  };
  const at = (a: number, b: number): number =>
    a < 0 || b < 0 || a >= W || b >= H ? 0 : (data?.[(b | 0) * W + (a | 0)] ?? 0);

  /** 0 halftone, 1 lines, 2 dots; k, how far it has grown. */
  const draw = (mode: number, k: number): void => {
    x.clearRect(0, 0, W, H);
    x.fillStyle = INK;
    if (mode === 1) {
      const step = size * 0.024;
      for (let b = step / 2; b < H; b += step) {
        for (let a = 0; a < W; a += 3) {
          const q = at(a, b);
          if (q <= 0.04) continue;
          const tall = step * 0.86 * q * k;
          x.fillRect(a, b - tall / 2, 3.5, tall);
        }
      }
      return;
    }
    const step = size * (mode === 0 ? 0.017 : 0.022);
    const reach = Math.hypot(W, H) / 2;
    x.beginPath();
    for (let u = -reach; u < reach; u += step) {
      for (let v = -reach; v < reach; v += step) {
        const a = W / 2 + (u - v) * Math.SQRT1_2;
        const b = H / 2 + (u + v) * Math.SQRT1_2;
        const q = at(a, b);
        if (q < 0.06) continue;
        const r = step * (mode === 0 ? 0.72 * q : q > 0.36 ? 0.4 : 0) * k;
        x.moveTo(a + r, b);
        x.arc(a, b, r, 0, 7);
      }
    }
    x.fill();
  };

  let time = 0;
  let last = 0;
  let frame = 0;
  let shown = '';
  const show = (): void => {
    const s = time / STAY;
    const turn = Math.floor(s);
    const k = still ? 1 : 0.15 + 0.85 * (1 - (1 - Math.min(1, (s - turn) / GROW)) ** 3);
    const mode = turn % 3;
    const key = `${mode} ${k.toFixed(3)}`;
    if (key === shown) return;
    shown = key;
    draw(mode, k);
  };
  const step = (now: number): void => {
    time += last ? Math.min(now - last, 60) / 1000 : 0;
    last = now;
    show();
    frame = requestAnimationFrame(step);
  };
  const resized = new ResizeObserver(() => {
    lay();
    shown = '';
    show();
  });
  const seen = new IntersectionObserver(
    (entries) => {
      cancelAnimationFrame(frame);
      last = 0;
      if (entries.at(-1)?.isIntersecting) frame = requestAnimationFrame(step);
    },
    { threshold: 0.1 },
  );
  let gone = false;
  face ??= (() => {
    const font = new FontFace(FAMILY, `url(${FILE}) format("woff2")`);
    document.fonts.add(font);
    return font.load().catch(() => {});
  })();
  void face.then(() => {
    if (gone) return;
    resized.observe(canvas);
    if (!still) seen.observe(canvas);
  });
  return () => {
    gone = true;
    cancelAnimationFrame(frame);
    resized.disconnect();
    seen.disconnect();
  };
}

onPage(() => {
  const stops = [...document.querySelectorAll<HTMLCanvasElement>('canvas[data-fill]')].map(fill);
  return () => {
    for (const stop of stops) stop();
  };
});
