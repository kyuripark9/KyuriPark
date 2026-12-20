// The curtain: a field of large dots that grows until the window is covered, and shrinks away
// again. For page transitions and the mobile menu. Each way runs on the clock (no springs), so it
// is over within its duration: from the call to covered is inside 450 ms. With reduced motion it is
// a short fade of one colour.

import type { Field } from './field';
import { Flood } from './flood';
import { gridMap } from './maps';
import { Sprite } from './sprite';
import type { ColorInput, CurtainOptions, Order, Point } from './types';

type From = NonNullable<CurtainOptions['from']>;

/** The longest a sweep may run, in ms: with the frame or two before it starts, the whole is inside 450. */
const MOST = 415;

export class Curtain {
  persist: boolean;
  released = false;
  /** True from the moment cover() has finished until uncover() begins. */
  covered = false;

  private readonly field: Field;
  private readonly tone: ColorInput;
  private readonly ms: number;
  private readonly from: From;
  private readonly z: number;
  private sprite: Sprite | null = null;
  /** One colour over the whole window, under the dots: the certainty that nothing shows through, and the reduced-motion curtain. */
  private readonly fill: Flood;
  private run = 0;

  constructor(field: Field, o: CurtainOptions = {}) {
    this.field = field;
    this.tone = o.color ?? '--persimmon';
    this.ms = Math.min(MOST, o.duration ?? 380);
    this.from = o.from ?? 'bottom';
    this.z = o.z ?? 100;
    this.persist = o.persist ?? false;
    this.fill = new Flood(field, this.tone);
    this.fill.z = this.z - 0.5;
    field.add(this.fill);
    field.own(this);
  }

  /** Cover the window. Resolves when not a pixel of the page shows. */
  async cover(o: { from?: From; duration?: number } = {}): Promise<void> {
    if (this.released) return;
    const field = this.field;
    const run = (this.run += 1);
    const ms = Math.min(MOST, o.duration ?? this.ms);
    this.fill.set({ color: this.tone });
    if (field.reduced) {
      await this.fill.to(1, { duration: 130 });
    } else {
      // dots about 45 px apart, a whole multiple of the pitch, wide enough to close over each other
      const times = Math.max(6, Math.ceil(Math.sqrt((field.w * field.h) / 700) / field.pitch));
      const pitch = times * field.pitch;
      const map = gridMap(Math.ceil(field.w / pitch) + 1, Math.ceil(field.h / pitch) + 1, 1.5);
      this.sprite?.release();
      const sprite = new Sprite(field, null, { at: 'center', pitch, rigid: true, z: this.z, color: this.tone, persist: true });
      this.sprite = sprite;
      field.add(sprite);
      await sprite.morph(map, { duration: ms, stagger: 0.5, order: this.order(o.from ?? this.from), ease: 'out' });
      if (run !== this.run) return;
      this.fill.set({ alpha: 1 });
    }
    if (run === this.run) this.covered = true;
  }

  /** Uncover it. Resolves when the last dot has gone. */
  async uncover(o: { from?: From; duration?: number } = {}): Promise<void> {
    if (this.released) return;
    const field = this.field;
    const run = (this.run += 1);
    const ms = Math.min(MOST, o.duration ?? this.ms);
    this.covered = false;
    const sprite = this.sprite;
    if (field.reduced || !sprite) {
      sprite?.release();
      this.sprite = null;
      await this.fill.to(0, { duration: field.reduced ? 130 : Math.min(ms, 180) });
      return;
    }
    this.fill.set({ alpha: 0 });
    await sprite.morph(null, { duration: ms, stagger: 0.5, order: this.order(o.from ?? this.from), ease: 'inout' });
    if (run !== this.run) return;
    sprite.release();
    if (this.sprite === sprite) this.sprite = null;
  }

  /** Take it away at once (the page under it is the same colour by now). */
  clear(): void {
    this.run += 1;
    this.covered = false;
    this.sprite?.release();
    this.sprite = null;
    this.fill.set({ alpha: 0 });
  }

  release(): void {
    if (this.released) return;
    this.clear();
    this.released = true;
    this.field.drop(this.fill);
    this.field.disown(this);
  }

  /** The sweep: from a point, or from far beyond an edge, which reads as a line crossing the window. */
  private order(from: From): Order {
    const { w, h } = this.field;
    const far: Record<string, Point> = {
      top: { x: w / 2, y: -2 * h },
      bottom: { x: w / 2, y: 3 * h },
      left: { x: -2 * w, y: h / 2 },
      right: { x: 3 * w, y: h / 2 },
    };
    return typeof from === 'string' ? (far[from] ?? { x: w / 2, y: 3 * h }) : from;
  }
}
