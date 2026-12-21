// The curtain: a band of dots on the edge of something that opens from a point (a page arriving,
// the phone's menu). It never covers the window. The leading dots are persimmon and grow to a
// solid ring, which hides the hard edge of what is opening under it; behind the ring they turn to
// the ground's ink and shrink away. The band is at most a third of the window wide.
//
// It has no clock of its own: the caller owns the animation (a clip-path on the page or the menu)
// and gives the band its front, in px from the origin, every frame. So the two can never drift
// apart, and a reversed or cut-short animation takes the band with it.

import { color } from './color';
import { STRIDE } from './render';
import type { Field } from './field';
import type { Item } from './sprite';
import type { ColorInput, CurtainOptions, Point, RGBA } from './types';

/** Where the solid ring sits in the band, from its leading edge (0) to its tail (1). */
export const RING = 0.32;
const GROW = 0.22; // persimmon, growing, up to here
const HOLD = 0.42; // the solid ring, from GROW to here; then ink, smaller, shrinking to the tail
const INK = 0.55; // the ink dots' largest size, of the ring's
/** About this many dots on the grid: one band is a fraction of them. */
const DOTS = 700;

const smooth = (t: number): number => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
const pack = ([r, g, b]: RGBA): number =>
  (((r * 255 + 0.5) | 0) | (((g * 255 + 0.5) | 0) << 8) | (((b * 255 + 0.5) | 0) << 16) | (255 << 24)) >>> 0;

export class Curtain implements Item {
  z: number;
  persist: boolean;
  released = false;

  private readonly field: Field;
  private readonly lead: ColorInput;
  private front: (() => number | null) | null = null;
  private at: Point = { x: 0, y: 0 };
  private band = 200;
  private pitch = 30;
  private cols = 0;
  private rows = 0;
  private f = -1;
  private c0 = 0;
  private c1 = 0;

  constructor(field: Field, o: CurtainOptions = {}) {
    this.field = field;
    this.lead = o.color ?? '--persimmon';
    this.z = o.z ?? 100;
    this.persist = o.persist ?? false;
    field.add(this);
    field.own(this);
  }

  /** The band's depth in px for the window as it is: the caller's clip follows it. */
  depth(): number {
    const { w, h } = this.field;
    return Math.round(Math.min(0.3 * w, Math.max(120, 0.18 * Math.max(w, h))));
  }

  /**
   * Run a band from `from`. `front` is read every frame: the distance in px from `from` to the
   * band's leading edge, or null when it is over (the band then goes at once).
   */
  follow(from: Point, front: () => number | null): void {
    if (this.released) return;
    const { w, h, pitch } = this.field;
    // a whole multiple of the site's pitch, so that about DOTS dots fill the window
    this.pitch = Math.max(6, Math.round(Math.sqrt((w * h) / DOTS) / pitch)) * pitch;
    this.cols = Math.ceil(w / this.pitch) + 1;
    this.rows = Math.ceil(h / this.pitch) + 1;
    this.band = this.depth();
    this.at = from;
    this.front = front;
    this.f = -1;
    this.c0 = pack(color(this.lead));
    this.c1 = pack(color('--fg')); // the ground's ink, read now: after a swap, the arriving page's
    this.field.wake();
  }

  /** Take the band away at once. */
  clear(): void {
    if (this.f < 0 && !this.front) return;
    this.front = () => null; // the next frame is drawn without it
    this.field.wake();
  }

  update(): number {
    if (!this.front) return 0;
    const f = this.front();
    if (f === null) {
      this.front = null;
      this.f = -1;
      return 2; // drawn once more, without the band
    }
    this.f = f;
    return 3;
  }

  write(data: Float32Array, colors: Uint32Array, start: number): number {
    if (this.f < 0) return start;
    const { pitch, band, f, cols, rows, c0, c1 } = this;
    const { x: ox, y: oy } = this.at;
    const most = pitch * 0.75; // overlapping its neighbours: the ring is solid
    const limit = this.field.limit;
    let o = start;
    for (let r = 0; r < rows && o < limit; r += 1) {
      const y = r * pitch;
      const dy = y - oy;
      for (let c = 0; c < cols && o < limit; c += 1) {
        const x = c * pitch;
        const t = (f - Math.hypot(x - ox, dy)) / band; // 0 at the leading edge, 1 at the tail
        if (t <= 0 || t >= 1) continue;
        const size = t < GROW ? smooth(t / GROW) : t < HOLD ? 1 : INK * smooth((1 - t) / (1 - HOLD));
        if (size < 0.03) continue;
        data[o] = x;
        data[o + 1] = y;
        data[o + 2] = most * size;
        data[o + 3] = 0;
        data[o + 4] = 0;
        colors[o + 5] = t < HOLD ? c0 : c1;
        o += STRIDE;
      }
    }
    return o;
  }

  release(): void {
    if (this.released) return;
    this.released = true;
    this.front = null;
    this.field.drop(this);
    this.field.disown(this);
  }
}
