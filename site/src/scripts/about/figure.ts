// About's figure: one sprite of the Dot Field that is the magpie, the persimmon and POP!, and
// everything between them, wherever the story's playhead says. story.ts loads this file, and the
// engine with it, once the stage is near the window; nothing here runs before that.
//
// Nothing is on a clock but the idling: the figure is a function of the playhead (sprite.scrub),
// and so is the persimmon's colour (sprite.tint). The dots ride their springs to it, which is
// what makes a coarse wheel look smooth; left alone they settle on the same picture whichever
// way the visitor came.
//
// The figures, in the scrub's own numbers:
//   0  the magpie, on the still's frame
//   1  the persimmon, unripe: what the magpie's dots turn into
//   2  the same persimmon, cell for cell, as a map whose fruit is its third colour. Only this
//      one ripens: tint() colours the dots of one palette index, and index 0 or 1 would also
//      take the magpie's ink or its white. Between 1 and 2 nothing moves, so the playhead
//      steps over that stretch.
//   3  the burst: every dot thrown out from the middle, small, as far as the stage has room
//   4  POP!
//
// Idling, while the magpie is parked and in view: one unhurried wingbeat through its twelve
// flight frames about every nine seconds, the first a moment after it has parked. Between the
// beats the field sleeps: nothing is drawn at all. The persimmon, parked, simply hangs there.
import { dotfield, unpack } from '@/dotfield';
import type { Cell, ColorInput, DotMap, Sprite, StillMap } from '@/dotfield';
import magpie from '@/dotfield/maps/magpie.json';
import persimmon from '@/dotfield/maps/persimmon.json';
import pop from '@/dotfield/maps/pop.json';

/** The playhead's marks, as shares of the story's scroll (story.ts: MARKS). */
export interface Marks {
  rest: number;
  formed: number;
  ripe: number;
  popped: number;
}

export interface Figure {
  /**
   * The dots are paired and can be drawn. Not at once: the pairing is done a stretch a task, so
   * no task is long, and again after refit() finds new sizes. `change` is called when this changes.
   */
  readonly ready: boolean;
  /** Be what the story is at this point of its scroll, 0 to 1. */
  at(p: number): void;
  /** Draw the dots, or leave the stage to the still figures (at once, both ways). Not drawn until asked. */
  show(on: boolean): void;
  /** Idle motion while the magpie is parked: a wingbeat now and then. */
  idle(on: boolean): void;
  /** The window changed: take the figures' sizes from the stills again. */
  refit(): void;
  /** For the lab and for tests: x, y and radius, in px, of every dot drawn now. */
  dots(): Float32Array;
  release(): void;
}

/** The fruit's palette index in the two maps made here. */
const FRUIT = 2;
/** The share of the burst spent flying out; the rest gathers into the letters. */
const OUT = 0.4;
/** The parked magpie's wingbeat: ms after it parks, ms between beats, and frames a second (the map's own is 15). */
const BEAT_FIRST = 2500;
const BEAT_EVERY = 9000;
const BEAT_FPS = 10;

const inout = (t: number): number => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const out = (t: number): number => 1 - (1 - t) ** 3;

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
 * Figures 2 and 3. The persimmon's calyx is written under two names for its one colour, so the
 * fruit comes third (FRUIT); the burst is the same cells thrown out from their middle, each as
 * far as its own luck says and none further than `reach` cells, in the fruit's ripe colour.
 */
function fruits(fruit: DotMap, ripe: string, reach: number): { whole: StillMap; burst: StillMap } {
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
  // the burst's first two cells are nothing, and carry the two names: its palette matches
  burst.push([mx, my, 0, names[0]], [mx, my, 0, names[1]]);
  const luck = seeded(11);
  const most = Math.max(1.2, reach / edge) - 1; // how much further out than it was the luckiest dot lands
  let leaves = 0;
  for (let i = 0; i < frame.n; i += 1) {
    const col = frame.col[i] ?? 0;
    const row = frame.row[i] ?? 0;
    const size = frame.size[i] ?? 0;
    whole.push([col, row, size, frame.pal[i] ? names[leaves++ & 1] : ripe]);
    const d = Math.hypot(col - mx, row - my);
    const turn = Math.atan2(row - my, col - mx) + (luck() - 0.5) * 0.5;
    const far = d * (1 + most * luck() ** 0.8) + 2.5 * luck();
    burst.push([mx + Math.cos(turn) * far, my + Math.sin(turn) * far, size * (0.35 + 0.5 * luck()), ripe]);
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
 * The stage's figure, over the three still figures (the inline SVGs of the magpie, the persimmon
 * and POP!, in that order): it takes its place, sizes and colours from them, so at a whole
 * figure the dots lie on the still's dots.
 */
export function stageFigure(stills: SVGElement[], marks: Marks, options: { pointer?: boolean; change?: () => void } = {}): Figure {
  const [bird, fruit, word] = stills;
  if (!bird || !fruit || !word) throw new Error('[story] a still figure is missing');
  const field = dotfield();
  const birdMap = unpack(magpie);
  const fruitMap = unpack(persimmon);
  const wordMap = unpack(pop);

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
  const hex = (token: string): string =>
    field
      .color(token)
      .slice(0, 3)
      .map((v) => Math.round(v * 255).toString(16).padStart(2, '0'))
      .join('');

  let sprite: Sprite | undefined;
  let scrub: { seek(progress: number): void } | undefined;
  let ripeness: { set(t: number): void } | undefined;
  let widths: number[] = [];
  let shape = inout;
  let playhead = 0;
  let figure = 0; // the scrub's number for the playhead
  let ready = false;
  let job = 0; // the pairing's next task
  let shown = false;
  let idling = false;
  let timer = 0;
  let beating = false; // a wingbeat has been played since the magpie parked

  /** The parked magpie beats its wings once (the field wakes for it, and sleeps again after), and again later. */
  const idle = (): void => {
    timer = 0;
    if (!sprite || !idling || figure !== 0) return;
    // not in a hidden tab (the engine draws nothing there anyway)
    if (!document.hidden) {
      beating = true;
      void sprite.play({ times: 1, fps: BEAT_FPS });
    }
    timer = window.setTimeout(idle, BEAT_EVERY);
  };
  /** No longer parked, or no longer idling: still, on the still's frame. */
  const rest = (): void => {
    clearTimeout(timer);
    timer = 0;
    if (!beating) return;
    beating = false;
    sprite?.stop();
    if (figure === 0) sprite?.frame(0);
  };

  const seek = (): void => {
    if (!sprite || !scrub || !ripeness) return;
    const { rest: hold, formed, ripe, popped } = marks;
    const p = playhead;
    let ripened = 0;
    figure = 0;
    if (p >= popped) {
      figure = 4;
      ripened = 1;
    } else if (p > ripe) {
      const u = (p - ripe) / (popped - ripe);
      figure = u < OUT ? 2 + u / OUT : 3 + (u - OUT) / (1 - OUT);
      ripened = 1;
    } else if (p >= formed) {
      figure = 2;
      ripened = Math.min(1, (p - formed) / ((ripe - formed) * 0.9)); // ripe a little before it bursts
    } else if (p > hold) {
      figure = (p - hold) / (formed - hold);
    }
    // thrown out fast and slowing; everything else eases both ways
    shape = figure > 2 && figure <= 3 ? out : inout;
    const parked = idling && figure === 0;
    if (!parked) rest();
    scrub.seek(figure);
    ripeness.set(ripened);
    if (parked && !timer) timer = window.setTimeout(idle, BEAT_FIRST);
  };

  const build = (): void => {
    clearTimeout(job);
    rest();
    sprite?.release();
    ripeness = undefined;
    if (ready) {
      ready = false;
      options.change?.();
    }
    const boxes = stills.map((el) => el.getBoundingClientRect());
    widths = boxes.map((box) => box.width);
    // The sprite's pitch is the magpie still's (fit: 'box'); the other figures' sizes are theirs over it.
    const unit = (widths[0] ?? 0) / birdMap.cols || 1;
    const fruitScale = (widths[1] ?? 0) / fruitMap.cols / unit || 1;
    const wordScale = (widths[2] ?? 0) / wordMap.cols / unit || 1;
    // A browser paints a box on whole device pixels, wherever the layout put it (a figure centred
    // in the stage is often half a pixel off one). The dots go where each still is painted: the
    // sprite by the magpie's remainder, the other two figures by theirs less the magpie's.
    const stage = bird.closest<HTMLElement>('.story-stage');
    const edge = stage?.getBoundingClientRect() ?? new DOMRect();
    const stuck = (stage && parseFloat(getComputedStyle(stage).top)) || 0; // where the stage stands while the story plays
    const ratio = devicePixelRatio || 1;
    const snap = (v: number): number => Math.round(v * ratio) / ratio - v;
    const nudge = boxes.map((box) => [snap(box.left), snap(box.top - edge.top + stuck)] as [number, number]);
    const [nx, ny] = nudge[0] ?? [0, 0];
    const fruitPlaced = moved(fruitMap, ((nudge[1]?.[0] ?? 0) - nx) / (unit * fruitScale), ((nudge[1]?.[1] ?? 0) - ny) / (unit * fruitScale));
    const wordPlaced = moved(wordMap, ((nudge[2]?.[0] ?? 0) - nx) / (unit * wordScale), ((nudge[2]?.[1] ?? 0) - ny) / (unit * wordScale));
    const made = field.sprite(flight, {
      at: bird,
      fit: 'box',
      offset: [nx, ny],
      z: 10,
      alpha: 0, // unseen until it is paired and asked for
      color: fill(bird, '--fg'),
      colors: [null, fill(bird.querySelector('.w'), '--dot-light')],
      pointer: options.pointer ? { radius: unit * 9, push: unit * 1.4, light: 0.12 } : false,
    });
    sprite = made;
    // The burst reaches as far as the stage has room round the figure's middle, and a little over.
    const room = Math.min(made.cx - edge.left, edge.right - made.cx, made.cy - edge.top, edge.bottom - made.cy);
    const { whole, burst } = fruits(fruitPlaced, hex('--ripe'), (room * 1.2) / (unit * fruitScale));
    const steps = made.scrub(
      [
        flight,
        { map: fruitPlaced, scale: fruitScale, colors: ['--unripe', null] },
        { map: whole, scale: fruitScale },
        { map: burst, scale: fruitScale },
        { map: wordPlaced, scale: wordScale, colors: [fill(word, '--accent')] },
      ],
      { ease: (t) => shape(t), stagger: 0.3, order: 'out' },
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
      made.set({ alpha: shown ? 1 : 0 }).snap();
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
      seek();
    },
    show(on) {
      shown = on;
      if (ready) sprite?.set({ alpha: on ? 1 : 0 }).snap();
    },
    idle(on) {
      if (on === idling) return;
      idling = on;
      seek(); // the idling starts, or the figure comes to rest
    },
    refit() {
      if (stills.some((el, i) => Math.abs(el.getBoundingClientRect().width - (widths[i] ?? 0)) > 0.5)) build();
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
