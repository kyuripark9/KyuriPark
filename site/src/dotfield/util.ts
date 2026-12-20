// Small parts shared by the engine: easings, a tween, pairing, and the pooled per-dot storage.

import type { Ease } from './types';

// ───────────────────────────── easing ─────────────────────────────

const out = (t: number): number => (t >= 1 ? 1 : 1 - 2 ** (-10 * t)); // the site's expo-out
const inout = (t: number): number => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const linear = (t: number): number => t;
const back = (t: number): number => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2; // a little past, then home

export function easing(ease: Ease | undefined, fallback: Ease = 'out'): (t: number) => number {
  const e = ease ?? fallback;
  if (typeof e === 'function') return e;
  return e === 'inout' ? inout : e === 'linear' ? linear : e === 'back' ? back : out;
}

// ───────────────────────────── a tween ─────────────────────────────

/** One number moved over time. Replacing or setting a running tween finishes it (its promise resolves). */
export class Tween {
  v: number;
  active = false;
  private a = 0;
  private b = 0;
  private t = 0;
  private d = 1;
  private e: (t: number) => number = linear;
  private done: (() => void) | null = null;

  constructor(value: number) {
    this.v = value;
  }

  set(value: number): void {
    this.v = value;
    this.finish();
  }

  to(value: number, ms: number, ease: (t: number) => number, done?: () => void): void {
    this.finish();
    if (ms <= 0) {
      this.v = value;
      done?.();
      return;
    }
    this.a = this.v;
    this.b = value;
    this.t = 0;
    this.d = ms / 1000;
    this.e = ease;
    this.done = done ?? null;
    this.active = true;
  }

  /** Advance by dt seconds. True when the value changed. */
  step(dt: number): boolean {
    if (!this.active) return false;
    this.t += dt;
    if (this.t >= this.d) {
      this.v = this.b;
      this.finish();
    } else {
      this.v = this.a + (this.b - this.a) * this.e(this.t / this.d);
    }
    return true;
  }

  private finish(): void {
    this.active = false;
    const done = this.done;
    this.done = null;
    done?.();
  }
}

// ───────────────────────────── pairing ─────────────────────────────

/**
 * The numbers 0 to n-1 ordered round the centroid: by sector of angle, then by distance from the
 * middle within a sector. Two figures ordered this way and matched rank for rank turn into each
 * other with a sweep, near dots staying near.
 */
export function byAngle(n: number, x: Float32Array, y: Float32Array): Int32Array {
  let cx = 0;
  let cy = 0;
  for (let i = 0; i < n; i += 1) {
    cx += x[i];
    cy += y[i];
  }
  cx /= n || 1;
  cy /= n || 1;
  let far = 1e-6;
  for (let i = 0; i < n; i += 1) {
    const d = Math.hypot(x[i] - cx, y[i] - cy);
    if (d > far) far = d;
  }
  const sectors = Math.max(8, Math.round(Math.sqrt(n) / 1.5));
  const key = new Float32Array(n);
  for (let i = 0; i < n; i += 1) {
    const dx = x[i] - cx;
    const dy = y[i] - cy;
    const turn = (Math.atan2(dy, dx) + Math.PI) / (2 * Math.PI); // 0 to 1
    key[i] = Math.min(sectors - 1, Math.floor(turn * sectors)) + (Math.hypot(dx, dy) / far) * 0.999;
  }
  const order = new Int32Array(n);
  for (let i = 0; i < n; i += 1) order[i] = i;
  return order.sort((p, q) => key[p] - key[q]);
}

/**
 * Greedy nearest: for each of b's points in turn, the nearest of a's not yet taken (-1 when a has
 * run out). a's points are kept in a grid of buckets and looked for ring by ring round each of
 * b's, so four thousand dots pair in a few milliseconds, not fifty.
 */
export function byNearest(
  na: number,
  ax: Float32Array,
  ay: Float32Array,
  nb: number,
  bx: Float32Array,
  by: Float32Array,
): Int32Array {
  const match = new Int32Array(nb).fill(-1);
  if (!na || !nb) return match;
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (let i = 0; i < na; i += 1) {
    if (ax[i] < x0) x0 = ax[i];
    if (ax[i] > x1) x1 = ax[i];
    if (ay[i] < y0) y0 = ay[i];
    if (ay[i] > y1) y1 = ay[i];
  }
  // about two points a bucket
  const size = Math.sqrt(((x1 - x0 || 1) * (y1 - y0 || 1) * 2) / na) || 1;
  const gw = Math.floor((x1 - x0) / size) + 1;
  const gh = Math.floor((y1 - y0) / size) + 1;
  const head = new Int32Array(gw * gh).fill(-1); // the first point of each bucket,
  const next = new Int32Array(na); // and the one after each point
  for (let i = 0; i < na; i += 1) {
    const c = Math.floor((ay[i] - y0) / size) * gw + Math.floor((ax[i] - x0) / size);
    next[i] = head[c];
    head[c] = i;
  }
  const rings = Math.max(gw, gh);
  for (let j = 0; j < nb && j < na; j += 1) {
    const x = bx[j];
    const y = by[j];
    const cx = Math.min(gw - 1, Math.max(0, Math.floor((x - x0) / size)));
    const cy = Math.min(gh - 1, Math.max(0, Math.floor((y - y0) / size)));
    let best = -1;
    let bestD = Infinity;
    for (let ring = 0; ring <= rings; ring += 1) {
      // nothing in this ring or beyond can be nearer than the best so far
      const clear = (ring - 1) * size;
      if (best >= 0 && clear > 0 && clear * clear > bestD) break;
      const top = cy - ring;
      const bottom = cy + ring;
      for (let gy = Math.max(0, top); gy <= Math.min(gh - 1, bottom); gy += 1) {
        const edge = gy === top || gy === bottom;
        // a ring's top and bottom rows whole, and the two ends of the rows between
        const step = edge || ring === 0 ? 1 : 2 * ring;
        for (let gx = cx - ring; gx <= cx + ring; gx += step) {
          if (gx < 0 || gx >= gw) continue;
          for (let i = head[gy * gw + gx]; i >= 0; i = next[i]) {
            const dx = ax[i] - x;
            const dy = ay[i] - y;
            const d = dx * dx + dy * dy;
            if (d < bestD) {
              bestD = d;
              best = i;
            }
          }
        }
      }
    }
    if (best < 0) break;
    match[j] = best;
    // take it out of its bucket
    const c = Math.floor((ay[best] - y0) / size) * gw + Math.floor((ax[best] - x0) / size);
    if (head[c] === best) {
      head[c] = next[best];
    } else {
      let i = head[c];
      while (next[i] !== best) i = next[i];
      next[i] = next[best];
    }
  }
  return match;
}

/** The index of the point of (x, y, n) nearest to (px, py). */
export function nearestTo(n: number, x: Float32Array, y: Float32Array, px: number, py: number): number {
  let best = 0;
  let bestD = Infinity;
  for (let i = 0; i < n; i += 1) {
    const dx = x[i] - px;
    const dy = y[i] - py;
    const d = dx * dx + dy * dy;
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  }
  return best;
}

// ───────────────────────────── per-dot storage ─────────────────────────────

/** Floats a dot in a pose (and in the goal): x, y, size, r, g, b, a. */
export const P = 7;
/** Floats a dot in motion: the same seven, then their velocities. */
export const DS = 14;
/** Floats a dot of flight data: age, start, length, radius and alpha at take-off. */
export const TS = 5;

/** Everything a sprite keeps per dot, in typed arrays allocated once and handed back to a pool. */
export class Store {
  readonly len: number;
  /** The pose the dots come from and the pose they go to, in pitch units about the centre. */
  readonly A: Float32Array;
  readonly B: Float32Array;
  /** Where each dot is asked to be this frame, in px. */
  readonly G: Float32Array;
  /** Where each dot is, and how fast it moves. */
  readonly D: Float32Array;
  /** 0 to 1: when a dot sets off in a staggered change, and when it turns in a colour ramp. */
  readonly stag: Float32Array;
  readonly phase: Float32Array;
  readonly T: Float32Array;
  readonly mode: Uint8Array;
  /** The palette index of the dot's cell. */
  readonly tag: Uint8Array;
  readonly group: Uint8Array;
  readonly point: Uint16Array;
  /** The cell of the map's grid the dot sits on (-1: none). */
  readonly cell: Int32Array;
  readonly stamp: Int32Array;

  constructor(len: number) {
    this.len = len;
    this.A = new Float32Array(len * P);
    this.B = new Float32Array(len * P);
    this.G = new Float32Array(len * P);
    this.D = new Float32Array(len * DS);
    this.stag = new Float32Array(len);
    this.phase = new Float32Array(len);
    this.T = new Float32Array(len * TS);
    this.mode = new Uint8Array(len);
    this.tag = new Uint8Array(len);
    this.group = new Uint8Array(len);
    this.point = new Uint16Array(len);
    this.cell = new Int32Array(len).fill(-1);
    this.stamp = new Int32Array(len);
  }

  private arrays(): (Float32Array | Uint8Array | Uint16Array | Int32Array)[] {
    return [this.A, this.B, this.G, this.D, this.stag, this.phase, this.T, this.mode, this.tag, this.group, this.point, this.cell, this.stamp];
  }

  copyFrom(other: Store): void {
    const mine = this.arrays();
    other.arrays().forEach((from, i) => (mine[i] as Float32Array).set(from as Float32Array));
  }

  clear(): void {
    for (const array of this.arrays()) array.fill(0);
    this.cell.fill(-1);
  }
}

const SLAB = 256; // stores come in whole slabs, so the pool's sizes repeat
const pool: Store[] = [];

/** A cleared store with room for at least n dots. */
export function takeStore(n: number): Store {
  const len = Math.max(SLAB, Math.ceil(n / SLAB) * SLAB);
  const at = pool.findIndex((s) => s.len === len);
  if (at >= 0) {
    const store = pool.splice(at, 1)[0] as Store;
    store.clear();
    return store;
  }
  return new Store(len);
}

export function giveStore(store: Store): void {
  if (pool.length < 12) pool.push(store);
}
