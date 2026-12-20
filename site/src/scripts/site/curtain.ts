// The dot curtain, shared by the page transitions (transitions.ts) and the phone's menu (menu.ts).
//
// Something opens from a point as a widening circle (a clip-path animation on the arriving page's
// snapshot, or on the menu), and the Dot Field draws a band of dots on its edge: persimmon dots
// growing into a ring that hides the edge, then the ground's ink shrinking away behind it. It
// never covers the window, and nothing waits behind it: what opens is readable the moment the
// band has passed.
//
// The animation is the clock: the band reads the animation's time every frame, so a reversed or
// cancelled animation takes the band with it. The engine is never waited for: sweep() answers
// undefined when it is not in memory (or motion is reduced), and the caller does its plain fade.
import type { Curtain, Field } from '@/dotfield';
import { reducedMotion, saveData } from '../lifecycle';

export interface Point {
  x: number;
  y: number;
}

const shared = window as Window & { __dotfield?: Field };
/** Where the ring sits in the band (dotfield/curtain.ts RING): the clip edge goes under it. */
const RING = 0.32;
const SAMPLES = 24;
let curtain: Curtain | undefined;
let asked = false;
let running: Animation | undefined;

/** The front's ease: quick off the mark, so what opens near the press is there at once. */
const ease = (t: number): number => 1 - (1 - t) ** 3;

/**
 * Fetch the engine and start it, for the next time a curtain is wanted. Not under reduced motion
 * (there is no curtain then) and not under Save-Data (22 KB nobody asked for): there the curtain
 * plays only where another part of the page has brought the engine in.
 */
export function warm(): void {
  if (asked || shared.__dotfield || reducedMotion() || saveData()) return;
  asked = true;
  import('@/dotfield').then(
    ({ dotfield }) => dotfield(),
    () => (asked = false),
  );
}

/** The engine is here and motion is allowed: sweep() will run. */
export const curtainReady = (): boolean => !!shared.__dotfield && !reducedMotion();

/** A sweep is running. */
export const curtainUp = (): boolean => running?.playState === 'running';

interface SweepOptions {
  duration: number;
  /** For a view transition: '::view-transition-new(root)'. */
  pseudoElement?: string;
  /** The top-left of `el`'s box in the window, when it is not at 0, 0. */
  offset?: Point;
}

/**
 * Open `el` from `from` (a point of the window) as a widening circle with the dot band on its
 * edge. Returns the animation (reverse() it to close), or undefined when there is no curtain:
 * then do it plainly.
 */
export function sweep(el: Element, from: Point, o: SweepOptions): Animation | undefined {
  const field = shared.__dotfield;
  if (!field || reducedMotion()) {
    warm();
    return undefined;
  }
  if (!curtain || curtain.released) curtain = field.curtain({ persist: true });
  const band = curtain;
  const depth = band.depth();
  const reach = Math.hypot(Math.max(from.x, innerWidth - from.x), Math.max(from.y, innerHeight - from.y));
  const total = reach + depth; // the band's tail clears the farthest corner
  const x = from.x - (o.offset?.x ?? 0);
  const y = from.y - (o.offset?.y ?? 0);
  const frames: Keyframe[] = [];
  for (let i = 0; i <= SAMPLES; i += 1) {
    const r = Math.max(0, ease(i / SAMPLES) * total - RING * depth);
    frames.push({ offset: i / SAMPLES, clipPath: `circle(${r.toFixed(1)}px at ${x.toFixed(1)}px ${y.toFixed(1)}px)` });
  }
  const run = el.animate(frames, { duration: o.duration, easing: 'linear', fill: 'both', pseudoElement: o.pseudoElement });
  running = run;
  band.follow(from, () => {
    const t = run.currentTime;
    if (t === null || run.playState === 'idle' || run.playState === 'finished') return null;
    const p = Math.min(1, Math.max(0, Number(t) / o.duration));
    return ease(p) * total;
  });
  return run;
}

/** Drop the band at once. */
export function clearCurtain(): void {
  curtain?.clear();
}
