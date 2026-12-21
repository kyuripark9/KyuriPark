// The bird on lock.js's waiting screen.
//
// While a sealed page opens, /legacy/lock.js puts up its own screen: a <canvas class="flight">
// for the magpie flying in place and, under it, a row of dots lit as far as the opening has come
// (its tracker: the keys 15%, the page 25%, the first pictures 60%). It asks window.siteFlight to
// draw the bird. On the old site that was flight.js, with its lamp glow. Here it is this module:
// the same twelve flight frames, as the Dot Field's own map (dotfield/maps/magpie.json), in the
// site's flat dots at the site's pitch. lock.js is untouched: it finds what it asks for.
//
// What lock.js uses:
//   siteFlight.load(src)   → a promise of { cols }: how wide the bird's grid is
//   siteFlight.MARGIN      dots of room each side of it (the row of dots is laid on that grid)
//   siteFlight(canvas)     → { stop(), beatEnd() }: beatEnd() is kept at the end of the wingbeat
//                            under way, once a whole one has been shown, so the screen lifts
//                            between beats
//
// The map and its decoder are not fetched with the page: the gate asks for them (warm) when the
// password field is first used, and the screen asks again if that has not happened.
import { reducedMotion } from '@/scripts/lifecycle';
import type { DotMap } from '@/dotfield/types';

export interface Flight {
  stop(): void;
  beatEnd(): Promise<void>;
}
export interface SiteFlight {
  (canvas: HTMLCanvasElement): Flight;
  load(src: string): Promise<{ cols: number }>;
  MARGIN: number;
}

/** The magpie map's grid: 58 dots by 53. Known here so the row of dots can be laid out before the map arrives. */
const COLS = 58;
const ROWS = 53;
/** The frame shown still, under reduced motion: wings up, as flight.js chose. */
const STILL = 1;

let bird: Promise<DotMap> | undefined;
/** Fetch the bird ahead of the screen (the gate asks when the field is first used). Safe to call again. */
export function warm(): Promise<DotMap> {
  bird ??= Promise.all([import('@/dotfield/maps'), import('@/dotfield/maps/magpie.json')]).then(([{ unpack }, magpie]) =>
    unpack(magpie.default),
  );
  bird.catch(() => (bird = undefined)); // not kept: the next screen asks again
  return bird;
}

function fly(canvas: HTMLCanvasElement): Flight {
  const root = getComputedStyle(document.documentElement);
  const pitch = parseFloat(root.getPropertyValue('--dot')) || 3;
  const still = reducedMotion();
  // The screen is lock.js's own element, made as this is called: it is laid out here. Night, the
  // whole window under the header; the bird in its middle; four dots under it the row, on the
  // bird's grid, each dot the site's. Its states (.is-in, .is-lit) are in LockSlot's stylesheet.
  const screen = canvas.closest<HTMLElement>('.flight-screen');
  if (screen) {
    screen.dataset.ground = 'dark';
    screen.style.cssText = 'position:fixed;inset:0;z-index:calc(var(--z-header) - 1);display:grid;place-content:center';
    const bar = screen.querySelector<HTMLElement>('.flight-progress');
    bar?.parentElement?.setAttribute('style', 'display:grid;justify-items:center;gap:calc(var(--dot) * 4)');
    if (bar) bar.style.display = 'flex';
    for (const dot of bar?.children ?? []) {
      (dot as HTMLElement).style.cssText =
        'width:var(--dot);height:var(--dot);border-radius:50%;scale:.88;background:var(--c,var(--fg-mute));opacity:var(--o,.4);transition:opacity 120ms';
    }
  }
  canvas.style.width = `${COLS * pitch}px`;
  canvas.style.height = `${ROWS * pitch}px`;

  let map: DotMap | undefined;
  let stopped = false;
  let raf = 0;
  let start = 0;
  let shown = -1;
  let waiting: { at: number; keep: () => void }[] = [];
  const beat = (): number => (map ? (map.frames.length / map.fps) * 1000 : 0);

  function draw(index: number): void {
    const frame = map?.frames[index];
    const ctx = canvas.getContext('2d');
    if (!map || !frame || !ctx) return;
    const scale = pitch * Math.min(window.devicePixelRatio || 1, 3);
    const width = Math.round(COLS * scale);
    const height = Math.round(ROWS * scale);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.clearRect(0, 0, COLS, ROWS);
    ctx.fillStyle = getComputedStyle(canvas).color; // the ground's text colour: the all-white bird, on night
    ctx.beginPath();
    for (let i = 0; i < frame.n; i += 1) {
      const x = (frame.col[i] ?? 0) + 0.5;
      const y = (frame.row[i] ?? 0) + 0.5;
      const r = ((frame.size[i] ?? 0) * map.dot) / 2;
      ctx.moveTo(x + r, y);
      ctx.arc(x, y, r, 0, Math.PI * 2);
    }
    ctx.fill();
    shown = index;
  }

  function tick(now: number): void {
    raf = 0;
    if (stopped || !map) return;
    const t = now - start;
    const index = Math.floor((t / 1000) * map.fps) % map.frames.length;
    if (index !== shown) draw(index);
    waiting = waiting.filter((w) => (t >= w.at ? (w.keep(), false) : true));
    raf = requestAnimationFrame(tick);
  }

  const ready = warm()
    .then((unpacked) => {
      if (stopped) return;
      map = unpacked;
      if (still) {
        draw(STILL);
        return;
      }
      start = performance.now();
      raf = requestAnimationFrame(tick);
    })
    .catch(() => {
      // no bird: the row of dots still says how far it has come
    });

  return {
    stop() {
      stopped = true;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      for (const w of waiting.splice(0)) w.keep();
    },
    async beatEnd() {
      await ready;
      const length = beat();
      if (!length || stopped || still) return;
      const t = performance.now() - start;
      await new Promise<void>((keep) => {
        waiting.push({ at: Math.max(1, Math.ceil(t / length)) * length, keep });
      });
    },
  };
}

/** What lock.js finds at window.siteFlight. */
export const siteFlight: SiteFlight = Object.assign(fly, {
  load: () => Promise.resolve({ cols: COLS }),
  MARGIN: 2,
});
