// The magpie lands: it comes out of the opening's pop, flies up and turns, dot by dot, into the header's
// own magpie, home before the page is seen. The dots keep the logo's one size all the way; it is the bird
// that gets smaller, so there are fewer and fewer of them, until they are the logo's.
// Its picture and its measures are tools/opening/machine/land.py's and land_pack.py's.
import flapUrl from '../../../../assets/logo/magpie-dots-small-flap.json?url&no-inline';
import sheetUrl from '../../../../assets/images/opening/magpie.webp?url&no-inline';
import bird from '../../data/magpie.json';

/** When in the film it leaves, s: the light is white in the middle. */
export const LEAVES = 5.5;
const FLY = 780; // ms in the air, one beat of its wings
const LAND = [5, 0]; // then the logo's own frames, to its rest
const STEP = 75; // ms for each
const TURN = [0.2, 0.6] as const; // where in the flight its tail and its beak turn to dots
const INK = 'rgb(22 22 22)';
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);

const smooth = (v: number): number => {
  const x = Math.min(1, Math.max(0, v));
  return x * x * (3 - 2 * x);
};
const noise = (x: number, y: number): number => {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
};

interface Magpie {
  sheet: ImageBitmap;
  /** The logo's frames, each the places of its dots. */
  logo: [x: number, y: number][][];
}

/** Its picture and the logo's frames, or null if either does not come: then nothing flies. */
export async function hatch(signal: AbortSignal): Promise<Magpie | null> {
  try {
    const get = async (url: string): Promise<Response> => {
      const r = await fetch(url, { signal });
      if (!r.ok) throw new Error(url);
      return r;
    };
    const [picture, flap] = await Promise.all([
      get(sheetUrl).then((r) => r.blob()),
      get(flapUrl).then((r) => r.json() as Promise<{ frames: (string | string[])[] }>),
    ]);
    const logo = flap.frames.map((frame) =>
      [...[frame].flat().join('').matchAll(/M(-?[\d.]+) (-?[\d.]+)/g)].map(([, x, y]): [number, number] => [
        Math.floor(Number(x)),
        Math.floor(Number(y)),
      ]),
    );
    return { sheet: await createImageBitmap(picture), logo };
  } catch {
    return null;
  }
}

/** One landing, over everything; `pace` is the film's own, quicker when it is cut short. */
export function land({ sheet, logo }: Magpie, pace: number, signal: AbortSignal): void {
  const root = document.documentElement;
  const mark = document.querySelector<SVGElement>('.site-header .site-logo');
  const canvas = document.createElement('canvas');
  const g = canvas.getContext('2d');
  const cells = document.createElement('canvas');
  const s = cells.getContext('2d', { willReadFrequently: true });
  if (!mark || !g || !s) return;

  const W = innerWidth;
  const H = innerHeight;
  const sharp = Math.min(2, devicePixelRatio || 1);
  canvas.className = 'magpie-lands';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.width = W * sharp;
  canvas.height = H * sharp;
  document.body.append(canvas);
  mark.style.visibility = 'hidden'; // this one stands in for it

  const started = performance.now();
  let raf = 0;
  const over = new AbortController();
  const done = (): void => {
    over.abort();
    cancelAnimationFrame(raf);
    mark.style.visibility = '';
    canvas.remove();
  };
  addEventListener('resize', done, { signal: over.signal });
  signal.addEventListener('abort', done, { signal: over.signal });

  const dot = (x: number, y: number, d: number): void => {
    g.beginPath();
    g.arc(x, y, d * 0.44, 0, 7);
    g.fill();
  };

  const draw = (now: number): void => {
    raf = requestAnimationFrame(draw);
    const t = Math.max(0, now - started) * pace;
    const box = mark.getBoundingClientRect();
    const d = box.width / 20; // the logo's own grid
    const left = box.left;
    const top = box.top - d;
    g.setTransform(sharp, 0, 0, sharp, 0, 0);
    g.clearRect(0, 0, W, H);
    g.fillStyle = INK;

    if (t >= FLY) {
      // Down: at rest it stands in for the logo until the page is there.
      if (t >= FLY + STEP * LAND.length && !root.classList.contains('opening-on')) return done();
      g.globalAlpha = 0.88; // the logo's ink (--ink)
      for (const [x, y] of logo[LAND[Math.floor((t - FLY) / STEP)] ?? 0] ?? []) dot(left + (x + 0.5) * d, top + (y + 0.5) * d, d);
      g.globalAlpha = 1;
      return;
    }

    const u = t / FLY;
    const e = 1 - (1 - u) ** 1.7;
    const [sx = 0, sy = 0, cut = 1] = bird.frames[Math.min(bird.frames.length - 1, Math.floor(u * bird.frames.length))] ?? [];
    const end = (20 * d) / bird.length; // as long as the logo
    const first = Math.min(400, W * 0.72, H * 0.6);
    const size = first * (end / first) ** smooth(u * (0.97 + 0.03 * u));
    // From the pop's middle nearly straight up.
    const on = (from: number, by: number, to: number): number => (1 - e) ** 2 * from + 2 * e * (1 - e) * by + e * e * to;
    const x = on(W * 0.47, W * 0.515, left + 10 * d - (bird.x - 0.5) * end);
    const y = on(H * 0.44, H * 0.24, top + 7.5 * d - (bird.y - 0.5) * end);
    const tilt = -0.2 * Math.sin(Math.PI * Math.min(1, u * 1.08));
    const put = (to: CanvasRenderingContext2D, k: number, dx: number, dy: number): void => {
      to.save();
      to.translate((x - dx) * k, (y - dy) * k);
      to.rotate(tilt);
      to.drawImage(sheet, sx, sy, cut, cut, (-size / 2) * k, (-size / 2) * k, size * k, size * k);
      to.restore();
    };

    const turn = (u - TURN[0]) / (TURN[1] - TURN[0]);
    if (turn < 1) {
      g.globalAlpha = smooth(t / 130);
      put(g, 1, 0, 0);
      g.globalAlpha = 1;
    }
    if (turn <= 0) return;

    // Each cell of the grid it has reached: the picture goes, a dot stands where the bird is.
    const reach = size * 0.56;
    const x0 = Math.floor((x - reach - left) / d);
    const y0 = Math.floor((y - reach - top) / d);
    const n = Math.ceil((2 * reach) / d) + 1;
    cells.width = cells.height = n;
    s.imageSmoothingQuality = 'high';
    put(s, 1 / d, left + x0 * d, top + y0 * d);
    const { data } = s.getImageData(0, 0, n, n);
    const whole = smooth((u - 0.42) / 0.3); // its light parts lose dots at first, then it is all ink
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < n; i++) {
        if (turn < 1 && (i / n) * 0.7 + noise(x0 + i, y0 + j) * 0.3 > turn * 1.05) continue; // from the tail, its edge loose
        const cx = left + (x0 + i) * d;
        const cy = top + (y0 + j) * d;
        if (turn < 1) g.clearRect(cx, cy, d + 0.05, d + 0.05);
        const [red = 0, green = 0, blue = 0, alpha = 0] = data.subarray((j * n + i) * 4, (j * n + i) * 4 + 4);
        if (alpha / 255 < 0.36 - 0.2 * whole) continue;
        const light = (red * 0.3 + green * 0.59 + blue * 0.11) / 255;
        if (light * (1 - whole) > 0.25 + 0.75 * (BAYER[((y0 + j) & 3) * 4 + ((x0 + i) & 3)] ?? 0)) continue;
        dot(cx + d / 2, cy + d / 2, d);
      }
    }
  };
  raf = requestAnimationFrame(draw);
}
