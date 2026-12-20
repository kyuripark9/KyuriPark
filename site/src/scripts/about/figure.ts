// The story's figure (Home's opening): one sprite of the Dot Field that is the magpie, the
// persimmon and its burst, and everything between them. story.ts loads this file, and the engine
// with it, once the stage is near the window; nothing here runs before that.
//
// Two clocks, never both at once:
//   the playhead   at(p): the scroll. The magpie, its turn into the persimmon, the ripening and
//                  the swell are functions of it (sprite.scrub and sprite.tint), so they run
//                  backwards when the visitor scrolls back. The dots ride their springs to it,
//                  which makes a coarse wheel look smooth.
//   the burst      burst(ms): the POP's own time since it went off, kept by story.ts with the
//                  reveal's animations. 0 is the whole fruit; the dots fly out over BURST_MS,
//                  fade and drift out of focus. story.ts runs that clock backwards too, and the
//                  fruit re-forms from its dots.
//
// The figures, in the scrub's own numbers:
//   0  the magpie, on the still's frame
//   1  the persimmon, unripe: what the magpie's dots turn into
//   2  the same persimmon, cell for cell, as a map whose fruit is its third colour. Only this one
//      ripens: tint() colours the dots of one palette index, and index 0 or 1 would also take
//      the magpie's ink or its white. Between 1 and 2 nothing moves, so the playhead steps over it.
//   3  the same again, swollen (SWOLLEN times as large): the scroll takes it most of the way
//      there, its throbs the rest
//   4  the burst: each of the fruit's dots and a second one born from it, thrown out from the
//      middle, smaller, in the fruit's own oranges and its calyx green, as far as the window's
//      farthest corner (the original film's burst: tools/opening/video.py, burst())
//
// Idling, while the figure is parked and in view: the magpie beats its wings once about every
// nine seconds; the swollen persimmon throbs and trembles about every 1.6 s. Between them the
// field sleeps: nothing is drawn at all.
import { dotfield, unpack } from '@/dotfield';
import type { Cell, ColorInput, DotMap, Sprite, StillMap } from '@/dotfield';
import magpie from '@/dotfield/maps/magpie.json';
import persimmon from '@/dotfield/maps/persimmon.json';

/** The playhead's marks, as shares of the story's scroll (story.ts: MARKS). */
export interface Marks {
  /** The magpie is parked until here. */
  rest: number;
  /** It has turned into the persimmon. */
  formed: number;
  /** The persimmon is ripe. */
  ripe: number;
  /** It begins to swell. */
  swell: number;
  /** It has swollen as far as the scroll takes it. */
  swollen: number;
}

export interface Figure {
  /**
   * The dots are paired and can be drawn. Not at once: the pairing is done a stretch a task, so
   * no task is long, and again after refit() finds new sizes. `change` is called when this changes.
   */
  readonly ready: boolean;
  /** Be what the story is at this point of its scroll, 0 to 1. */
  at(p: number): void;
  /** The burst, this many ms after it went off (0: not burst). */
  burst(ms: number): void;
  /** Draw the dots, or leave the stage to the still figures (at once, both ways). Not drawn until asked. */
  show(on: boolean): void;
  /** Idle motion while parked: the magpie's wingbeat, the swollen fruit's throb. */
  idle(on: boolean): void;
  /** The window changed: take the figures' sizes from the stills again. */
  refit(): void;
  /** Give the dots back while the stage is far away (wake() pairs them again). */
  sleep(): void;
  wake(): void;
  /** For the lab and for tests: x, y and radius, in px, of every dot drawn now. */
  dots(): Float32Array;
  release(): void;
}

/** How long the dots fly; when they have faded (the film: 0.85 s, the burn from 0.28 s). */
export const BURST_MS = 900;
const FADE = [380, 1300] as const;
/** The fruit's palette index in the maps made here. */
const FRUIT = 2;
/** How much larger the swollen fruit is (the film's swell: 1 + 0.38), and how far the scroll takes it (the throbs do the rest). */
const SWOLLEN = 1.36;
const SWELLED = 0.78;
/** The parked magpie's wingbeat: ms after it parks, ms between beats, and frames a second (the map's own is 15). */
const BEAT_FIRST = 2500;
const BEAT_EVERY = 9000;
const BEAT_FPS = 10;
/** The swollen fruit: a throb every so often (ms), and how long one lasts. */
const THROB_EVERY = 1600;
const THROB_MS = 520;
/** The dots' glow on night, at rest and at the burst's flash. */
const GLOW = 0.35;
const FLASH = 0.55;
const SOFT = 170;
const STIFF = 1100;

const inout = (t: number): number => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const thrown = (t: number): number => 1 - (1 - t) ** 3.2; // the film's: fast, and slowing
const clamp = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (t: number): number => t * t * (3 - 2 * t);

/** The same numbers every time: the burst is one picture, not a new one at each visit. */
function seeded(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Figures 2 and 4. The persimmon's calyx is written under two names for its one colour, so the
 * fruit comes third (FRUIT). The burst is two dots for each of the fruit's, thrown out from its
 * middle: the outer ones furthest (the film's speed grows with the distance from the middle),
 * none nearer than a sixth of `reach` cells, so the middle is left dark; a little lower for the
 * fall. Its first three cells are nothing and carry the palette's first three names, so its
 * calyx and its ripe red have the same indices as the whole fruit's.
 */
function fruits(fruit: DotMap, tones: { ripe: string; calyx: string; orange: string; gold: string }, reach: number): { whole: StillMap; burst: StillMap } {
  const { cols, rows, dot } = fruit;
  const frame = fruit.frames[0];
  const calyx = fruit.pal[1] ?? '2e3a24';
  const names = [calyx.toLowerCase(), calyx.toUpperCase()];
  const whole: Cell[] = [];
  const burst: Cell[] = [];
  if (!frame) return { whole: { cols, rows, dot, cells: whole }, burst: { cols, rows, dot, cells: burst } };
  let mx = 0;
  let my = 0;
  let edge = 1;
  for (let i = 0; i < frame.n; i += 1) {
    mx += (frame.col[i] ?? 0) / frame.n;
    my += (frame.row[i] ?? 0) / frame.n;
  }
  for (let i = 0; i < frame.n; i += 1) edge = Math.max(edge, Math.hypot((frame.col[i] ?? 0) - mx, (frame.row[i] ?? 0) - my));
  burst.push([mx, my, 0, names[0]], [mx, my, 0, names[1]], [mx, my, 0, tones.ripe]);
  const luck = seeded(11);
  let leaves = 0;
  for (let i = 0; i < frame.n; i += 1) {
    const col = frame.col[i] ?? 0;
    const row = frame.row[i] ?? 0;
    const size = frame.size[i] ?? 0;
    const leaf = !!frame.pal[i];
    whole.push([col, row, size, leaf ? names[leaves++ & 1] : tones.ripe]);
    const d = Math.hypot(col - mx, row - my);
    const out = 0.25 + (0.75 * d) / edge;
    for (let k = 0; k < 2; k += 1) {
      const turn = Math.atan2(row - my, col - mx) + (luck() - 0.5) * 0.6;
      const far = reach * (0.16 + 0.84 * out * (0.3 + 0.7 * luck() ** 0.8)) * (k ? 0.55 + 0.35 * luck() : 1);
      const fall = reach * 0.05 * luck();
      const hue = luck();
      const tone = leaf ? tones.calyx : hue < 0.42 ? tones.orange : hue < 0.74 ? tones.ripe : tones.gold;
      burst.push([mx + Math.cos(turn) * far, my + Math.sin(turn) * far + fall, size * (k ? 0.3 + 0.3 * luck() : 0.45 + 0.45 * luck()), tone]);
    }
  }
  return { whole: { cols, rows, dot, cells: whole }, burst: { cols, rows, dot, cells: burst } };
}

/** A still map, moved by a part of a cell: its dots then lie where the browser has painted its still. */
function moved(map: DotMap, dx: number, dy: number): DotMap {
  const frame = map.frames[0];
  if (!frame || (!dx && !dy)) return map;
  return { ...map, frames: [{ ...frame, col: frame.col.map((col) => col + dx), row: frame.row.map((row) => row + dy) }] };
}

/**
 * The stage's figure, over the two still figures (the inline SVGs of the magpie and the
 * persimmon): it takes its place, sizes and colours from them, so at a whole figure the dots lie
 * on the still's dots.
 */
export function stageFigure(stills: SVGElement[], marks: Marks, options: { pointer?: boolean; change?: () => void } = {}): Figure {
  const [bird, fruit] = stills;
  if (!bird || !fruit) throw new Error('[story] a still figure is missing');
  const field = dotfield();
  const birdMap = unpack(magpie);
  const fruitMap = unpack(persimmon);

  // The wingbeat, begun on the still's frame: played once through, it ends where it began.
  const still = Number(bird.parentElement?.dataset.frame) || 0;
  const flight: DotMap = { ...birdMap, frames: birdMap.frames.map((_, i, all) => all[(still + i) % all.length] ?? all[0]!) };

  /**
   * A still's own colour, as numbers: its computed fill is "rgb(18, 18, 17)" or, from a
   * color-mix(), "color(srgb 0.74 0.74 0.73)". Read here, so the engine need not paint a pixel
   * of it to find out.
   */
  const fill = (el: Element | null | undefined, fallback: string): ColorInput => {
    const text = el ? getComputedStyle(el).fill : '';
    const parts = (text.match(/[\d.]+/g) ?? []).map(Number);
    const [r, g, b] = parts;
    if (r === undefined || g === undefined || b === undefined || !/^(rgb|color\(srgb )/.test(text)) return fallback;
    const most = text.startsWith('rgb') ? 255 : 1;
    return [r / most, g / most, b / most];
  };
  const hex = (input: ColorInput): string =>
    field
      .color(input)
      .slice(0, 3)
      .map((v) => Math.round(v * 255).toString(16).padStart(2, '0'))
      .join('');

  let sprite: Sprite | undefined;
  let scrub: { seek(progress: number): void } | undefined;
  let ripeness: { set(t: number): void } | undefined;
  let widths: number[] = [];
  let shape = inout;
  let playhead = 0;
  let blast = 0; // ms since the burst
  let figure = 0; // the scrub's number now
  let ready = false;
  let asleep = false;
  let job = 0; // the pairing's next task
  let shown = false;
  let idling = false;
  let timer = 0;
  let beating = false; // a wingbeat has been played since the magpie parked
  let throb = 0; // 0 to 1, the throb's share of the swell
  let throbFrame = 0;
  let stiff = false;
  const spin = { rotation: 0 };
  const look = { alpha: 1, blur: 0, glow: GLOW };

  /** The swell the scroll has given the fruit: 0 (whole) to 1. */
  const swelled = (): number => clamp((playhead - marks.swell) / (marks.swollen - marks.swell));

  /** The parked magpie beats its wings once, or the swollen fruit throbs; and again later. */
  const idle = (): void => {
    timer = 0;
    if (!sprite || !idling || document.hidden) {
      if (sprite && idling) timer = window.setTimeout(idle, 1000);
      return;
    }
    if (figure === 0) {
      beating = true;
      void sprite.play({ times: 1, fps: BEAT_FPS });
      timer = window.setTimeout(idle, BEAT_EVERY);
    } else if (figure >= 2 && !blast && swelled() > 0.3) {
      const began = performance.now();
      const v = swelled();
      // one throb: it fills out, shaking harder as it does, and draws back in
      const tick = (now: number): void => {
        const t = (now - began) / THROB_MS;
        if (t >= 1 || !sprite || blast || !idling) {
          throbFrame = 0;
          throb = 0;
          spin.rotation = 0;
          sprite?.set(spin);
          seek();
          return;
        }
        throb = Math.sin(Math.PI * t) ** 2;
        // a tremble: the turn changes sign every few frames, larger at the throb's height
        const flip = Math.floor(t * 11) % 2 ? 1 : -1;
        spin.rotation = flip * 0.045 * v * throb;
        sprite.set(spin);
        seek();
        throbFrame = requestAnimationFrame(tick);
      };
      throbFrame = requestAnimationFrame(tick);
      timer = window.setTimeout(idle, THROB_EVERY);
    }
  };
  /** No longer parked, or no longer idling: still. */
  const rest = (): void => {
    clearTimeout(timer);
    timer = 0;
    cancelAnimationFrame(throbFrame);
    throbFrame = 0;
    if (throb || spin.rotation) {
      throb = 0;
      spin.rotation = 0;
      sprite?.set(spin);
    }
    if (!beating) return;
    beating = false;
    sprite?.stop();
    if (figure === 0) sprite?.frame(0);
  };

  /** The burst's look at its time: in focus and lit as a lamp at first, then out of focus, and gone. */
  const dress = (): void => {
    if (!sprite) return;
    const t = blast;
    const wantStiff = t > 0;
    if (wantStiff !== stiff) {
      stiff = wantStiff;
      sprite.set({ stiffness: wantStiff ? STIFF : SOFT });
    }
    look.alpha = shown ? 1 - smooth(clamp((t - FADE[0]) / (FADE[1] - FADE[0]))) : 0;
    look.blur = t > 0 ? 0.95 * clamp(t / 520) ** 0.7 : 0;
    look.glow = t > 0 ? GLOW + FLASH * Math.exp(-t / 260) : GLOW;
    sprite.set(look);
  };

  const seek = (): void => {
    if (!sprite || !scrub || !ripeness) return;
    const { rest: hold, formed, ripe, swell } = marks;
    const p = playhead;
    let ripened = 0;
    figure = 0;
    if (blast > 0) {
      // the burst: the stretch's mix rises fast, so the outer dots are off within a tenth of a second
      const u = clamp(blast / BURST_MS);
      figure = 3 + (1 - (1 - u) ** 2);
      ripened = 1;
    } else if (p >= swell) {
      const v = inout(swelled());
      figure = 2 + (SWELLED + (1 - SWELLED) * throb) * v;
      ripened = 1;
    } else if (p >= formed) {
      figure = 2;
      ripened = clamp((p - formed) / (ripe - formed));
    } else if (p > hold) {
      figure = (p - hold) / (formed - hold);
    }
    // thrown out fast and slowing; everything else eases both ways
    shape = figure > 3 ? thrown : inout;
    if (!(idling && (figure === 0 || (figure >= 2 && figure <= 3)))) rest();
    scrub.seek(figure);
    ripeness.set(ripened);
    if (idling && !timer && !blast && (figure === 0 || figure >= 2)) timer = window.setTimeout(idle, figure === 0 ? BEAT_FIRST : 400);
  };

  const build = (): void => {
    clearTimeout(job);
    rest();
    sprite?.release();
    sprite = scrub = ripeness = undefined;
    stiff = false;
    if (ready) {
      ready = false;
      options.change?.();
    }
    const boxes = stills.map((el) => el.getBoundingClientRect());
    widths = boxes.map((box) => box.width);
    // The sprite's pitch is the magpie still's (fit: 'box'); the fruit's size is its own over it.
    const unit = (widths[0] ?? 0) / birdMap.cols || 1;
    const fruitScale = (widths[1] ?? 0) / fruitMap.cols / unit || 1;
    // A browser paints a box on whole device pixels, wherever the layout put it (a figure centred
    // in the stage is often half a pixel off one). The dots go where each still is painted: the
    // sprite by the magpie's remainder, the fruit by its own less the magpie's.
    const stage = bird.closest<HTMLElement>('.story-pin');
    const edge = stage?.getBoundingClientRect() ?? new DOMRect();
    const stuck = (stage && parseFloat(getComputedStyle(stage).top)) || 0; // where the stage stands while the story plays
    const ratio = devicePixelRatio || 1;
    const snap = (v: number): number => Math.round(v * ratio) / ratio - v;
    const nudge = boxes.map((box) => [snap(box.left), snap(box.top - edge.top + stuck)] as [number, number]);
    const [nx, ny] = nudge[0] ?? [0, 0];
    const fruitPlaced = moved(fruitMap, ((nudge[1]?.[0] ?? 0) - nx) / (unit * fruitScale), ((nudge[1]?.[1] ?? 0) - ny) / (unit * fruitScale));
    const made = field.sprite(flight, {
      at: bird,
      fit: 'box',
      offset: [nx, ny],
      z: 10,
      alpha: 0, // unseen until it is paired and asked for
      glow: GLOW,
      color: fill(bird, '--fg'),
      colors: [null, fill(bird.querySelector('.w'), '--dot-light')],
      pointer: options.pointer ? { radius: unit * 9, push: unit * 1.4, light: 0.12 } : false,
    });
    sprite = made;
    // The burst reaches the window's farthest corner from the fruit's middle (where it stands
    // while the stage is pinned), and a little past it.
    const fx = made.cx;
    const fy = made.cy - edge.top + stuck;
    const far = Math.max(Math.hypot(fx, fy), Math.hypot(innerWidth - fx, fy), Math.hypot(fx, innerHeight - fy), Math.hypot(innerWidth - fx, innerHeight - fy));
    const calyx = fill(fruit.querySelector('.c'), '--calyx');
    const { whole, burst } = fruits(
      fruitPlaced,
      { ripe: hex('--ripe'), orange: hex('--persimmon'), gold: hex('#ffb066'), calyx: hex(calyx) },
      (far * 1.05) / (unit * fruitScale),
    );
    const steps = made.scrub(
      [
        flight,
        { map: fruitPlaced, scale: fruitScale, colors: ['--unripe', null] },
        { map: whole, scale: fruitScale },
        { map: whole, scale: fruitScale * SWOLLEN },
        { map: burst, scale: fruitScale },
      ],
      { ease: (t) => shape(t), stagger: 0.2, order: 'out' },
    );
    scrub = steps;
    // Every stretch is paired now, not at the visitor's first scroll through it: one a task
    // (a stretch is paired the first time the scrub is sent into it).
    let stretch = 0;
    const next = (): void => {
      if (stretch < 4) {
        stretch += 1;
        steps.seek(stretch);
        job = window.setTimeout(next);
        return;
      }
      // the ripening is laid out on the whole persimmon: from under its right side, upward
      steps.seek(2);
      ripeness = made.tint(['--unripe', '--persimmon', '--ripe'], {
        only: FRUIT,
        spread: 0.75,
        order: { x: made.cx + unit * fruitScale * 14, y: made.cy + unit * fruitScale * 40 },
      });
      job = 0;
      ready = true;
      seek();
      dress();
      made.snap();
      options.change?.();
    };
    job = window.setTimeout(next);
  };

  // Not in the task that made the field (its canvas, WebGL and shaders are work enough for one).
  job = window.setTimeout(build);

  return {
    get ready() {
      return ready;
    },
    at(p) {
      if (p === playhead) return;
      playhead = p;
      if (!blast) seek();
    },
    burst(ms) {
      const t = Math.max(0, ms);
      if (t === blast) return;
      const was = blast;
      blast = t;
      if (!was && t) rest();
      seek();
      dress();
    },
    show(on) {
      shown = on;
      if (!ready || !sprite) return;
      dress();
      sprite.snap();
    },
    idle(on) {
      if (on === idling) return;
      idling = on;
      seek(); // the idling starts, or the figure comes to rest
    },
    refit() {
      if (!asleep && stills.some((el, i) => Math.abs(el.getBoundingClientRect().width - (widths[i] ?? 0)) > 0.5)) build();
    },
    sleep() {
      if (asleep) return;
      asleep = true;
      clearTimeout(job);
      rest();
      sprite?.release();
      sprite = scrub = ripeness = undefined;
      if (ready) {
        ready = false;
        options.change?.();
      }
    },
    wake() {
      if (!asleep) return;
      asleep = false;
      job = window.setTimeout(build);
    },
    dots: () => sprite?.dots() ?? new Float32Array(0),
    release() {
      clearTimeout(job);
      rest();
      sprite?.release();
      sprite = scrub = ripeness = undefined;
    },
  };
}
