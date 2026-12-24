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

function fill(canvas: HTMLCanvasElement): () => void {
  const x = canvas.getContext('2d');
  const word = canvas.dataset.fill ?? '';
  if (!x) return () => {};
  const solid = document.createElement('canvas');
  const y = solid.getContext('2d');
  const still = reducedMotion();
  let W = 0;
  let H = 0;
  let size = 0;
  let data: Uint8ClampedArray | undefined; // the letter, softened: how much ink there is at a place

  const lay = (): void => {
    if (!y) return;
    const box = canvas.getBoundingClientRect();
    const density = Math.min(devicePixelRatio, 2);
    W = canvas.width = solid.width = Math.max(1, Math.round(box.width * density));
    H = canvas.height = solid.height = Math.max(1, Math.round(box.height * density));
    y.font = `400 100px "${FAMILY}"`;
    const is = y.measureText(word);
    const wide = is.actualBoundingBoxRight + is.actualBoundingBoxLeft;
    const tall = is.actualBoundingBoxAscent + is.actualBoundingBoxDescent;
    size = 100 * Math.min((W * 0.5) / wide, (H * 0.5) / tall);
    const em = size / 100;
    y.font = `400 ${size}px "${FAMILY}"`;
    y.fillStyle = INK;
    y.fillText(word, (W - wide * em) / 2 + is.actualBoundingBoxLeft * em, (H - tall * em) / 2 + is.actualBoundingBoxAscent * em);

    const soft = document.createElement('canvas');
    soft.width = W;
    soft.height = H;
    const z = soft.getContext('2d', { willReadFrequently: true });
    if (!z) return;
    if ('filter' in z) {
      z.filter = `blur(${size * 0.014}px)`;
      z.drawImage(solid, 0, 0);
    } else {
      // Safari's canvas has no filter: shrunk and grown again, it is as soft.
      const small = document.createElement('canvas');
      const step = Math.max(1, size * 0.02);
      small.width = Math.max(1, Math.round(W / step));
      small.height = Math.max(1, Math.round(H / step));
      const s = small.getContext('2d');
      if (s) s.imageSmoothingQuality = 'high';
      s?.drawImage(solid, 0, 0, small.width, small.height);
      (z as CanvasRenderingContext2D).imageSmoothingQuality = 'high';
      (z as CanvasRenderingContext2D).drawImage(small, 0, 0, W, H);
    }
    data = (z as CanvasRenderingContext2D).getImageData(0, 0, W, H).data;
  };
  const at = (a: number, b: number): number =>
    a < 0 || b < 0 || a >= W || b >= H ? 0 : (data?.[((b | 0) * W + (a | 0)) * 4 + 3] ?? 0) / 255;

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
    { threshold: 0.2 },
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
