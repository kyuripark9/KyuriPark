// A fill of the whole window in one colour: night over the page, the flood of light that clears
// it, and the solid colour under a curtain.

import { color } from './color';
import { STRIDE } from './render';
import { STEP, type Host, type Item } from './sprite';
import type { ColorInput, FloodOptions, Point, RGBA } from './types';
import { easing, Tween } from './util';

/**
 * A fill of the whole window in one colour, with its own spring for how solid it is and, for
 * the flood of light, a hole that opens from a point. The field's `flood` is one, under every dot.
 */
export class Flood implements Item {
  z = -1e9;
  /** Outlive astro:before-swap. Without it the fill is cleared when its page leaves. */
  persist = false;
  private rgb: RGBA = [0, 0, 0, 1];
  private a = 0; // how solid: value, velocity, target
  private v = 0;
  private target = 0;
  private omega = 9;
  private readonly hole = new Tween(0);
  private hx = 0;
  private hy = 0;
  private settled: (() => void) | null = null;
  private readonly host: Host;

  constructor(host: Host, tone?: ColorInput) {
    this.host = host;
    if (tone) this.rgb = color(tone);
  }

  /** How solid the fill is now, 0 to 1. */
  get alpha(): number {
    return this.a;
  }

  /** Set it at once: a colour, how solid, or both. */
  set(o: { color?: ColorInput; alpha?: number }): this {
    if (o.color !== undefined) this.rgb = color(o.color);
    if (o.alpha !== undefined) {
      this.a = this.target = o.alpha;
      this.v = 0;
      this.hole.set(0);
      this.done();
    }
    this.host.wake();
    return this;
  }

  /** Spring to `alpha` (0 clear, 1 solid), settling in about `duration` ms. Resolves when it has. */
  to(alpha: number, o: FloodOptions = {}): Promise<void> {
    this.done();
    if (o.color !== undefined) this.rgb = color(o.color);
    this.hole.set(0);
    this.target = alpha;
    const ms = this.host.reduced ? Math.min(o.duration ?? 700, 150) : (o.duration ?? 700);
    this.omega = 7.7 / Math.max(0.05, ms / 1000); // a critically damped spring is within half a percent after 7.7 / omega
    this.host.wake();
    return new Promise((resolve) => (this.settled = resolve));
  }

  /** The light floods in: a soft hole opens from `origin` until the whole window is clear. */
  open(o: FloodOptions = {}): Promise<void> {
    const host = this.host;
    if (host.reduced || this.a <= 0) return this.to(0, o);
    this.done();
    const origin = o.origin ?? { x: host.w / 2, y: host.h / 2 };
    this.hx = origin.x;
    this.hy = origin.y;
    host.wake();
    return new Promise((resolve) => {
      this.hole.set(1);
      this.hole.to(this.reach(origin) * 1.6 + 80, o.duration ?? 900, easing('inout'), () => {
        this.a = this.target = 0;
        this.v = 0;
        this.hole.set(0);
        resolve();
      });
    });
  }

  /** The other way: the colour closes in on `origin` until the window is covered. */
  close(o: FloodOptions = {}): Promise<void> {
    const host = this.host;
    if (o.color !== undefined) this.rgb = color(o.color);
    if (host.reduced) return this.to(1, o);
    this.done();
    const origin = o.origin ?? { x: host.w / 2, y: host.h / 2 };
    this.hx = origin.x;
    this.hy = origin.y;
    this.a = this.target = 1;
    this.v = 0;
    host.wake();
    return new Promise((resolve) => {
      this.hole.set(this.reach(origin) * 1.6 + 80);
      this.hole.to(0, o.duration ?? 900, easing('inout'), resolve);
    });
  }

  private reach(p: Point): number {
    const { w, h } = this.host;
    return Math.hypot(Math.max(p.x, w - p.x), Math.max(p.y, h - p.y));
  }

  private done(): void {
    const settled = this.settled;
    this.settled = null;
    settled?.();
  }

  update(dt: number, steps: number): number {
    const moved = this.hole.step(dt);
    const gap = this.target - this.a;
    if (gap === 0 && this.v === 0) return moved ? 3 : 0;
    if (Math.abs(gap) < 0.004 && Math.abs(this.v) < 0.5) {
      this.a = this.target;
      this.v = 0;
      this.done();
      return 2;
    }
    const k = this.omega * this.omega;
    const c = 2 * this.omega;
    for (let q = 0; q < steps; q += 1) {
      this.v += (k * (this.target - this.a) - c * this.v) * STEP;
      this.a += this.v * STEP;
    }
    return 3;
  }

  write(data: Float32Array, colors: Uint32Array, o: number): number {
    if (this.a < 0.004) return o;
    const hole = this.hole.v;
    data[o] = this.hx;
    data[o + 1] = this.hy;
    data[o + 2] = -1;
    data[o + 3] = 40 + hole * 0.4; // the light's soft edge
    data[o + 4] = hole;
    const [r, g, b] = this.rgb;
    colors[o + 5] = (((r * 255) | 0) | (((g * 255) | 0) << 8) | (((b * 255) | 0) << 16) | ((Math.min(255, this.a * 255) | 0) << 24)) >>> 0;
    return o + STRIDE;
  }

  release(): void {
    this.set({ alpha: 0 });
  }
}
