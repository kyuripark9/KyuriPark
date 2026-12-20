// A sprite: one figure of dots with its own place, look, lifetime and draw order. Every dot rides
// a spring (position, size, colour) toward a goal. The goal comes from two poses, A and B, and a
// mix between them, so a morph is "pair the dots, then move the mix"; frames, bursts, homing, the
// pointer and colour ramps all act on the same few arrays (util.ts: Store).

import { color, colorOf } from './color';
import { unpack } from './maps';
import type {
  BurstOptions,
  ColorInput,
  DotMap,
  HomeTarget,
  Look,
  MapInput,
  MorphOptions,
  Order,
  Pairing,
  Place,
  PlayOptions,
  Point,
  PointerOptions,
  RampOptions,
  RGBA,
  SpriteOptions,
} from './types';
import { byAngle, byNearest, DS, easing, giveStore, nearestTo, P, Store, takeStore, TS, Tween } from './util';

/** The fixed timestep, in seconds: the same motion at 60 Hz and at 120 Hz. */
export const STEP = 1 / 120;

/** What the field asks of anything it draws. */
export interface Item {
  z: number;
  persist: boolean;
  /** Advance by dt seconds (steps fixed steps of it). Bit 1: wants another frame. Bit 2: the picture changed. */
  update(dt: number, steps: number): number;
  /** Write instances at float offset o; rem is the time left over after the last fixed step. Returns the new offset. */
  write(data: Float32Array, colors: Uint32Array, o: number, rem: number): number;
  release(): void;
  resize?(): void;
  /** True when the item wants to know that the pointer moved. */
  readonly hears?: boolean;
}

/** What a sprite asks of the field. */
export interface Host {
  readonly w: number;
  readonly h: number;
  readonly pitch: number;
  readonly reduced: boolean;
  readonly time: number;
  /** Floats the instance buffer holds. */
  readonly limit: number;
  readonly pointer: { x: number; y: number; active: boolean; seen: boolean; moved: boolean };
  claim(n: number): number;
  unclaim(n: number): void;
  wake(): void;
  /** Run after this frame is drawn. */
  after(fn: () => void): void;
  drop(item: Item): void;
  sort(): void;
}

// a dot's mode
const FOLLOW = 0; // rides its spring toward the pose
const SPAWN = 1; // new this change: starts where pose A says, at no size
const FREE = 2; // burst: falling
const HOME = 3; // burst: flying to a DOM target
const LANDED = 4; // exactly on its target, until the DOM has taken over
const GONE = 5;

// when a channel counts as settled: x, y, radius, r, g, b, a
const EPS = [0.02, 0.02, 0.01, 0.003, 0.003, 0.003, 0.003];
const VEPS = [0.6, 0.6, 0.3, 0.05, 0.05, 0.05, 0.05];
const ARC = /M\s*(-?[\d.]+)[ ,](-?[\d.]+)a([\d.]+)/g;
const linear = (t: number): number => t;
const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

interface Group {
  el: Element;
  svg: SVGGraphicsElement | null;
  cols: number;
  rows: number;
  /** x, y, r of each target in the target's own units, and r, g, b, a. */
  pts: Float32Array;
  col: Float32Array;
  n: number;
  // the live transform from those units to px
  a: number;
  b: number;
  c: number;
  d: number;
  e: number;
  f: number;
  s: number;
  landed: number;
  /** 0 flying, 1 landed and holding, 2 handed over. */
  state: number;
  hold: number;
  onLanded: (() => void) | undefined;
}

interface Anim {
  fps: number;
  from: number;
  to: number;
  yoyo: boolean;
  times: number;
  t: number;
  at: number;
  dir: number;
  passes: number;
  done: () => void;
}

interface Ramp {
  stops: Float32Array;
  count: number;
  only: number;
  spread: number;
  t: Tween;
}

type ScrubStep = MapInput | { map: MapInput; frame?: number; scale?: number; colors?: (ColorInput | null)[] };

export class Sprite implements Item {
  z: number;
  persist: boolean;
  released = false;
  /** Resolves when the dots have arrived (see SpriteOptions.enter). */
  entered: Promise<void> = Promise.resolve();
  /** The centre, in px of the window, as last measured. */
  cx = 0;
  cy = 0;
  /** The pitch in px, as last measured. */
  pitch = 3;

  private readonly f: Host;
  private s: Store;
  private cap = 0;
  private n = 0;

  private place: Place;
  private align: [number, number];
  private offset: [number, number];
  private fit: 'pitch' | 'box';
  private fitCols = 0;
  private glue: boolean;
  private placed = false;
  private pitchOwn: number | undefined;

  /** The figure's size, as a multiple of the pitch. Poses hold it already: x, y and size are in pitches. */
  private scale = 1;
  private rotation = 0;
  private alpha = 1;
  private drift = 0;
  private readonly blur = [0, 0, 0]; // value, velocity, target
  private readonly glow = [0, 0, 0];
  private k = 170;
  private zeta = 1;
  private rigid = false;
  private own: ColorInput | undefined;
  private readonly overrides = new Map<DotMap, (ColorInput | null)[]>();
  private ptr: Required<PointerOptions> | null = null;
  private near = false;

  private map: DotMap | null = null;
  private frameIndex = 0;
  private readonly mix = new Tween(1);
  private readonly fade = new Tween(1);
  private sigma = 0;
  private ease: (t: number) => number = linear;
  private anim: Anim | null = null;
  private pace = 0;
  private grid: Int32Array | null = null;
  private gridMap: DotMap | null = null;
  private stampNow = 0;
  private ramp: Ramp | null = null;
  private groups: Group[] = [];
  private flying = 0;
  private flight: { g: number; drag: number; k: number; landed: () => void; finished: () => void } | null = null;
  private scrubReset: (() => void) | null = null;

  private dirty = true;
  private moving = false;
  private snapNext = false;
  private ext = 0;

  constructor(host: Host, input: MapInput | null, o: SpriteOptions = {}) {
    this.f = host;
    this.z = o.z ?? 10;
    this.persist = o.persist ?? false;
    this.place = o.at ?? 'center';
    this.align = o.align ?? [0.5, 0.5];
    this.offset = o.offset ?? [0, 0];
    this.fit = o.fit ?? 'pitch';
    this.glue = o.glue ?? (this.place instanceof Element || (typeof this.place === 'object' && 'pageX' in this.place));
    this.s = takeStore(0);
    this.scale = o.scale ?? 1;
    this.look(o);
    this.blur[0] = this.blur[2];
    this.glow[0] = this.glow[2];
    const map = input ? unpack(input) : null;
    if (map) this.fitCols = map.cols;
    if (map && o.colors) this.overrides.set(map, o.colors);
    this.measure();
    if (!map) return;
    this.assign(map, o.frame ?? 0, this.scale, 'angle');
    const enter = o.enter ?? 'place';
    if (enter === 'place' || host.reduced) {
      this.snapNext = true;
      return;
    }
    // every dot is a SPAWN at no size on its own cell: move pose A to where it should come from
    const A = this.s.A;
    const unit = this.pitch || 1;
    const reach = Math.hypot(host.w, host.h) * 0.5;
    for (let i = 0; i < this.n; i += 1) {
      const a = i * P;
      if (enter === 'scatter') {
        const turn = Math.random() * 6.2832;
        const far = (reach * (0.35 + 0.65 * Math.random())) / unit;
        A[a] = A[a] + Math.cos(turn) * far;
        A[a + 1] = A[a + 1] + Math.sin(turn) * far;
      } else if (enter !== 'grow') {
        A[a] = (enter.x - this.cx) / unit;
        A[a + 1] = (enter.y - this.cy) / unit;
      }
    }
    this.order(o.order ?? (enter === 'grow' ? 'out' : 'random'), this.s.stag);
    this.sigma = Math.min(0.9, Math.max(0, o.stagger ?? 0.3));
    this.ease = easing(o.ease);
    this.mix.set(0);
    this.entered = new Promise((resolve) => this.mix.to(1, o.duration ?? 600, linear, resolve));
  }

  // ───────────────────────────── the public surface ─────────────────────────────

  get hears(): boolean {
    return this.ptr !== null || this.place === 'pointer';
  }

  /**
   * Give the dots colours of their own: r, g, b, a for each cell of the map, in the map's order.
   * For a sprite that has just been made from that map (the halftone of a picture).
   */
  paint(tones: Float32Array): this {
    const { A, B } = this.s;
    for (let i = 0; i < this.n && i * 4 + 3 < tones.length; i += 1) {
      for (let ch = 0; ch < 4; ch += 1) A[i * P + 3 + ch] = B[i * P + 3 + ch] = tones[i * 4 + ch];
    }
    this.dirty = true;
    return this;
  }

  /** For tests and the lab: x, y and radius in px of every dot that is drawn right now. */
  dots(): Float32Array {
    const { D, mode } = this.s;
    const out: number[] = [];
    for (let i = 0; i < this.n; i += 1) {
      if (mode[i] !== GONE && D[i * DS + 2] >= 0.05) out.push(D[i * DS], D[i * DS + 1], D[i * DS + 2]);
    }
    return Float32Array.from(out);
  }

  /** How many dots are part of the figure now. */
  get count(): number {
    let count = 0;
    const B = this.s.B;
    for (let i = 0; i < this.n; i += 1) if (B[i * P + 2] > 0) count += 1;
    return count;
  }

  /** Change how the sprite looks. Dots spring to the new look; nothing jumps. */
  set(o: Look): this {
    this.look(o);
    this.dirty = true;
    this.f.wake();
    return this;
  }

  /** Move the sprite to another place. With snap the dots are there at once; without, they spring (unless the sprite is glued). */
  moveTo(place: Place, o: { snap?: boolean; align?: [number, number]; offset?: [number, number]; fit?: 'pitch' | 'box'; glue?: boolean } = {}): this {
    this.place = place;
    if (o.align) this.align = o.align;
    if (o.offset) this.offset = o.offset;
    if (o.fit) this.fit = o.fit;
    this.glue = false; // this move is a journey, not a scroll: the dots spring to the new place
    this.measure();
    this.glue = o.glue ?? (place instanceof Element || (typeof place === 'object' && 'pageX' in place));
    if (o.snap) this.snapNext = true;
    this.dirty = true;
    this.f.wake();
    return this;
  }

  /** Put every dot exactly where it is going, now. */
  snap(): this {
    this.snapNext = true;
    this.dirty = true;
    this.f.wake();
    return this;
  }

  /**
   * Turn into another figure (or, with null, into nothing). Dots are paired between the two, the
   * extras split off or fold in. Resolves when the change has run its time.
   */
  morph(input: MapInput | null, o: MorphOptions = {}): Promise<void> {
    this.stopAnim();
    this.scrubReset?.();
    const map = input ? unpack(input) : null;
    if (map && o.colors) this.overrides.set(map, o.colors);
    this.pace = 0;
    const change = (): void => {
      this.freeze();
      this.assign(map, o.frame ?? 0, o.scale ?? this.scale, o.pair ?? 'angle');
      this.dirty = true;
    };
    const duration = o.duration ?? 600;
    if (this.f.reduced || duration <= 0) {
      // no travel: out, swap, in, within 200 ms
      const half = duration <= 0 ? 0 : 90;
      this.f.wake();
      return new Promise((resolve) => {
        this.fade.to(0, half, linear, () => {
          change();
          this.mix.set(1);
          this.snapNext = true;
          this.fade.to(1, half, linear, resolve);
          this.f.wake();
        });
      });
    }
    change();
    this.order(o.order ?? 'angle', this.s.stag);
    this.sigma = Math.min(0.9, Math.max(0, o.stagger ?? 0.3));
    this.ease = easing(o.ease);
    this.mix.set(0);
    this.f.wake();
    return new Promise((resolve) => this.mix.to(1, duration, linear, resolve));
  }

  /**
   * A morph driven by progress, for scroll: seek(0) is the first figure, seek(1) the second,
   * seek(1.5) half way from the second to the third. Any order, any speed, both directions.
   */
  scrub(inputs: ScrubStep[], o: MorphOptions = {}): { seek(progress: number): void } {
    this.stopAnim();
    this.scrubReset?.();
    const steps = inputs.map((step) => {
      const wrapped = typeof step === 'object' && 'map' in step ? step : { map: step as MapInput };
      const map = unpack(wrapped.map);
      if (wrapped.colors) this.overrides.set(map, wrapped.colors);
      return { map, frame: wrapped.frame ?? 0, scale: wrapped.scale ?? this.scale };
    });
    const first = steps[0];
    if (!first || steps.length < 2) return { seek: () => undefined };
    type Pose = { B: Float32Array; tag: Uint8Array; cell: Int32Array; n: number };
    type Seg = Pose & { A: Float32Array; stag: Float32Array };
    const segs: Seg[] = [];
    const sigma = Math.min(0.9, Math.max(0, o.stagger ?? 0.3));
    const ease = easing(o.ease, 'inout');
    let current = -2; // the stretch loaded now: -1 is "parked on the first figure"
    let shown = -1;
    let at = -1;
    let alive = true;
    const reset = (): void => {
      alive = false;
      this.scrubReset = null;
    };
    this.scrubReset = reset;

    if (this.map !== first.map || this.frameIndex !== first.frame || this.scale !== first.scale || this.mix.v < 1) {
      this.freeze();
      this.assign(first.map, first.frame, first.scale, o.pair ?? 'angle');
      this.mix.set(1);
    }
    const snapshot = (): Pose => {
      const { B, tag, cell } = this.s;
      const n = this.n;
      return { B: B.slice(0, n * P), tag: tag.slice(0, n), cell: cell.slice(0, n), n };
    };
    /** The first figure, as the dots hold it before any stretch is built. */
    const rest = snapshot();

    const load = (pose: Pose, step: (typeof steps)[number]): void => {
      const s = this.s;
      for (let i = pose.n; i < this.n; i += 1) s.A[i * P + 2] = s.B[i * P + 2] = 0;
      s.B.set(pose.B);
      s.tag.set(pose.tag);
      s.cell.fill(-1);
      s.cell.set(pose.cell);
      if (pose.n > this.n) this.n = pose.n;
      // pose B is this figure now: its frames can play, its colours can change
      this.map = step.map;
      this.frameIndex = step.frame;
      this.scale = step.scale;
      this.gridMap = null;
    };
    const build = (k: number): void => {
      while (segs.length <= k) {
        const i = segs.length;
        const from = steps[i];
        const next = steps[i + 1];
        if (!from || !next) return;
        load(segs[i - 1] ?? rest, from);
        const s0 = this.s;
        s0.A.set(s0.B); // the pose reached is the pose left
        this.assign(next.map, next.frame, next.scale, o.pair ?? 'angle');
        this.order(o.order ?? 'angle', this.s.stag);
        const n = this.n;
        segs.push({ ...snapshot(), A: this.s.A.slice(0, n * P), stag: this.s.stag.slice(0, n) });
        current = -2;
      }
    };

    return {
      seek: (progress: number): void => {
        if (!alive || this.released) return;
        const p = Math.min(steps.length - 1, Math.max(0, progress));
        if (p === at) return;
        at = p;
        this.stopAnim();
        if (this.f.reduced) {
          // still frames: the nearest figure, crossfaded
          const k = Math.round(p);
          const step = steps[k];
          if (k !== shown && step) {
            shown = k;
            current = -2;
            void this.morph(step.map, { frame: step.frame, scale: step.scale });
            this.scrubReset = reset; // morph() ended the scrub: this one goes on
            alive = true;
          }
          return;
        }
        let k = Math.min(steps.length - 2, Math.floor(p));
        let t = p - k;
        build(k);
        const before = current;
        if (p <= 0) {
          // parked on the first figure: it is pose B, whole, so play() works on it
          if (current !== -1) load(rest, first);
          current = -1;
          t = 1;
        } else {
          if (t === 0) {
            // parked on a later figure: the end of the stretch before it
            k -= 1;
            t = 1;
          }
          const seg = segs[k];
          const step = steps[k + 1];
          if (!seg || !step) return;
          if (k !== current) {
            load(seg, step);
            this.s.A.set(seg.A);
            this.s.stag.set(seg.stag);
            current = k;
          }
        }
        if (current !== before) {
          // a dot that is nothing right now may start anywhere: where this stretch wants it
          const s = this.s;
          for (let i = 0; i < this.n; i += 1) {
            if (s.mode[i] === FOLLOW && s.D[i * DS + 2] < 0.05) s.mode[i] = SPAWN;
          }
        }
        this.sigma = sigma;
        this.ease = ease;
        this.mix.set(t);
        this.dirty = true;
        this.f.wake();
      },
    };
  }

  /** Play the map's frames (a wingbeat). Resolves when a counted run ends, back on its first frame. */
  play(o: PlayOptions = {}): Promise<void> {
    this.stopAnim();
    const map = this.map;
    if (!map || map.frames.length < 2 || this.f.reduced) return Promise.resolve();
    const last = map.frames.length - 1;
    const from = Math.min(last, Math.max(0, o.from ?? 0));
    const to = Math.min(last, Math.max(0, o.to ?? last));
    this.f.wake();
    return new Promise((resolve) => {
      this.anim = { fps: o.fps ?? map.fps, from, to, yoyo: o.yoyo ?? false, times: o.times ?? Infinity, t: 0, at: this.frameIndex, dir: to >= from ? 1 : -1, passes: 0, done: resolve };
    });
  }

  /** Stop a running play() where it is. */
  stop(): this {
    this.stopAnim();
    return this;
  }

  /** Show one frame of the map. */
  frame(index: number): this {
    this.showFrame(index);
    this.f.wake();
    return this;
  }

  /**
   * Colour over time, dot by dot: every dot (or only those of one palette index) runs through the
   * stops as t goes from 0 to 1, each a little after the last. clear() gives the map its colours back.
   */
  tint(stops: ColorInput[], o: RampOptions = {}): { set(t: number): void; to(t: number, ms?: number): Promise<void>; clear(): void } {
    const data = new Float32Array(stops.length * 3);
    stops.forEach((stop, i) => {
      const c = color(stop);
      data.set([c[0], c[1], c[2]], i * 3);
    });
    const ramp: Ramp = { stops: data, count: stops.length, only: o.only ?? -1, spread: clamp01(o.spread ?? 0.6), t: new Tween(0) };
    this.order(o.order ?? 'random', this.s.phase);
    this.ramp = ramp;
    this.dirty = true;
    this.f.wake();
    return {
      set: (t) => {
        ramp.t.set(clamp01(t));
        this.dirty = true;
        this.f.wake();
      },
      to: (t, ms = 900) => {
        this.f.wake();
        return new Promise((resolve) => ramp.t.to(clamp01(t), this.f.reduced ? Math.min(ms, 200) : ms, linear, resolve));
      },
      clear: () => {
        if (this.ramp === ramp) this.ramp = null;
        this.dirty = true;
        this.f.wake();
      },
    };
  }

  /**
   * Burst: every dot is thrown from the origin, then falls under gravity and drag and fades. The
   * dots chosen for a `home` target fly to it instead, land exactly on it (it is measured every
   * frame), and its onLanded is called so the DOM can take over.
   * `landed` resolves when every target has its dots; `finished` when no dot of the burst is left.
   */
  burst(o: BurstOptions = {}): { landed: Promise<void>; finished: Promise<void> } {
    this.stopAnim();
    this.scrubReset?.();
    if (this.flight) {
      // a burst on top of a burst: the first one's dots are let go
      const { mode, D } = this.s;
      for (let i = 0; i < this.n; i += 1) {
        if (mode[i] >= FREE && mode[i] <= LANDED) {
          mode[i] = GONE;
          D[i * DS + 2] = 0;
        }
      }
      this.endFlight();
    }
    const f = this.f;
    const origin = o.origin ?? { x: this.cx, y: this.cy };
    const power = o.power ?? 1400;
    const fade = o.fade ?? [350, 500];
    const flightMs = o.flight ?? 900;
    const pace = flightMs / 900; // the homing dots' waits stretch with the flight
    const groups = (o.home ?? []).map((target) => this.target(target)).filter((g): g is Group => g !== null);
    let targets = 0;
    for (const g of groups) targets += g.n;

    // the dots that are there to be thrown
    let s = this.s;
    const pool: number[] = [];
    for (let i = 0; i < this.n; i += 1) {
      if (s.mode[i] <= SPAWN && s.D[i * DS + 2] > 0.05) pool.push(i);
    }
    // more targets than dots: the extra dots are born at the origin
    if (!f.reduced && pool.length < targets) {
      const extra = targets - pool.length;
      const room = this.need(this.n + extra) - this.n;
      s = this.s;
      for (let j = 0; j < Math.min(extra, room); j += 1) {
        const i = this.n;
        this.n += 1;
        const d = i * DS;
        s.D.fill(0, d, d + DS);
        s.D[d] = origin.x + (Math.random() - 0.5) * 8;
        s.D[d + 1] = origin.y + (Math.random() - 0.5) * 8;
        s.D[d + 2] = 0.06;
        s.D[d + 6] = 1;
        pool.push(i);
      }
    }
    for (let i = pool.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      const swap = pool[i] as number;
      pool[i] = pool[j] as number;
      pool[j] = swap;
    }
    let far = 1;
    for (const i of pool) far = Math.max(far, Math.hypot(s.D[i * DS] - origin.x, s.D[i * DS + 1] - origin.y));

    const D = s.D;
    const T = s.T;
    let cursor = 0;
    const throwDot = (i: number, share: number): void => {
      const d = i * DS;
      const dx = D[d] - origin.x;
      const dy = D[d + 1] - origin.y;
      const dist = Math.hypot(dx, dy);
      const turn = (dist > 0.5 ? Math.atan2(dy, dx) : Math.random() * 6.2832) + (Math.random() - 0.5) * 0.5;
      const speed = f.reduced ? 0 : power * share * (0.3 + (0.7 * dist) / far) * (0.55 + 0.45 * Math.random());
      D[d + 7] = Math.cos(turn) * speed;
      D[d + 8] = Math.sin(turn) * speed - (f.reduced ? 0 : power * share * 0.22);
      const t = i * TS;
      T[t] = 0;
      T[t + 3] = D[d + 2];
      T[t + 4] = D[d + 6];
      // the dot has left the figure
      s.A[i * P + 2] = 0;
      s.B[i * P + 2] = 0;
      s.cell[i] = -1;
    };

    groups.forEach((g, gi) => {
      if (f.reduced) return;
      const mine = pool.slice(cursor, cursor + g.n);
      cursor += mine.length;
      g.n = mine.length; // fewer dots than targets: the first ones only
      this.measureGroup(g);
      // left to right on both sides, so paths do not cross more than they must
      mine.sort((p, q) => D[p * DS] - D[q * DS]);
      const order = Array.from({ length: g.pts.length / 3 }, (_, j) => j)
        .sort((p, q) => g.a * g.pts[p * 3] + g.c * g.pts[p * 3 + 1] - (g.a * g.pts[q * 3] + g.c * g.pts[q * 3 + 1]));
      const stride = order.length / Math.max(1, mine.length);
      mine.forEach((i, j) => {
        throwDot(i, 0.55);
        s.mode[i] = HOME;
        s.group[i] = gi;
        s.point[i] = order[Math.floor(j * stride)] ?? 0;
        T[i * TS + 1] = (0.03 + 0.15 * Math.random()) * pace; // each sets off for home a little after the last
        T[i * TS + 2] = 0.22 * pace; // and the pull of home comes on over this long
      });
    });
    for (let j = cursor; j < pool.length; j += 1) {
      const i = pool[j] as number;
      throwDot(i, 1);
      s.mode[i] = FREE;
      T[i * TS + 1] = f.reduced ? 0 : (fade[0] / 1000) * (0.6 + 0.8 * Math.random());
      T[i * TS + 2] = f.reduced ? 0.15 : fade[1] / 1000;
    }
    if (groups.length) {
      // a dot must land looking exactly like the DOM's own: in focus, with no halo
      this.blur[2] = 0;
      this.glow[2] = 0;
    }
    this.groups = groups;
    this.flying = pool.length;
    // a critically damped spring is within a third of a pixel of home, from across the window, after 9.6 / omega
    const omega = 9.6 / Math.max(0.15, (flightMs / 1000) * 0.6);
    this.dirty = true;
    this.moving = true;
    f.wake();

    let landed!: () => void;
    let finished!: () => void;
    const result = {
      landed: new Promise<void>((resolve) => (landed = resolve)),
      finished: new Promise<void>((resolve) => (finished = resolve)),
    };
    this.flight = { g: o.gravity ?? 2400, drag: o.drag ?? 2.6, k: omega * omega, landed, finished };
    if (f.reduced) {
      // no flight: the targets take over at once
      for (const g of groups) {
        g.state = 2;
        if (g.onLanded) f.after(g.onLanded);
      }
      f.after(landed);
    } else if (!groups.length) {
      landed();
    }
    return result;
  }

  /** Give the dots back. Safe to call twice. */
  release(): void {
    if (this.released) return;
    this.released = true;
    this.stopAnim();
    this.mix.set(this.mix.v);
    this.fade.set(this.fade.v);
    this.ramp?.t.set(0);
    this.flight?.landed();
    this.flight?.finished();
    this.flight = null;
    this.f.unclaim(this.cap);
    this.cap = 0;
    this.n = 0;
    giveStore(this.s);
    this.f.drop(this);
    this.f.wake();
  }

  // ───────────────────────────── the frame ─────────────────────────────

  update(dt: number, steps: number): number {
    if (this.released) return 0;
    const f = this.f;
    this.measure();
    let live = false;

    if (this.mix.step(dt)) this.dirty = true;
    if (this.fade.step(dt)) this.dirty = true;
    if (this.ramp?.t.step(dt)) this.dirty = true;
    live = this.mix.active || this.fade.active || (this.ramp?.t.active ?? false);

    // focus and glow have one spring a sprite, not one a dot
    if (this.springLook(this.blur, steps)) live = true;
    if (this.springLook(this.glow, steps)) live = true;

    const anim = this.anim;
    if (anim) {
      live = true;
      anim.t += dt;
      const period = 1 / anim.fps;
      if (anim.t >= period) {
        anim.t = Math.min(anim.t - period, period);
        this.advance(anim);
      }
    }

    const ptr = this.ptr;
    if (ptr && !f.reduced) {
      const p = f.pointer;
      const reach = this.ext + ptr.radius;
      const near = p.active && Math.abs(p.x - this.cx) < reach && Math.abs(p.y - this.cy) < reach;
      if ((p.moved && (near || this.near)) || near !== this.near) this.dirty = true;
      this.near = near;
    }
    if (this.place === 'pointer' && f.pointer.moved) this.dirty = true;
    if (this.drift > 0 && !f.reduced) {
      this.dirty = true;
      live = true;
    }

    if (this.flying > 0) {
      live = true;
      this.moving = true;
      this.aimHome(dt);
    }
    if (this.flight && this.flying <= 0) this.endFlight();

    let changed = this.dirty || this.moving;
    if (this.dirty) {
      this.aim();
      this.dirty = false;
      this.moving = true;
    }
    if (this.rigid || f.reduced || this.snapNext) {
      this.settle();
      this.snapNext = false;
      if (this.flying > 0 && steps > 0) this.step(steps);
      this.moving = this.flying > 0;
      changed = true;
    } else if (this.moving && steps > 0) {
      this.moving = this.step(steps);
      if (!this.moving) {
        this.settle();
        this.pace = 0;
      }
    }
    return (live || this.moving ? 1 : 0) | (changed ? 2 : 0);
  }

  write(data: Float32Array, colors: Uint32Array, start: number, rem: number): number {
    const f = this.f;
    const reach = this.ext + 40;
    if (this.place === 'pointer' && !f.pointer.seen) return start;
    if (this.flying === 0 && (this.cx + reach < 0 || this.cy + reach < 0 || this.cx - reach > f.w || this.cy - reach > f.h)) return start;
    const D = this.s.D;
    const mode = this.s.mode;
    const blur = this.blur[0];
    const glow = this.glow[0];
    const limit = f.limit;
    let o = start;
    for (let i = 0; i < this.n && o < limit; i += 1) {
      if (mode[i] === GONE) continue;
      const d = i * DS;
      const radius = D[d + 2];
      const a = D[d + 6];
      if (radius < 0.05 || a < 0.004) continue;
      data[o] = D[d] + D[d + 7] * rem;
      data[o + 1] = D[d + 1] + D[d + 8] * rem;
      data[o + 2] = radius;
      data[o + 3] = blur;
      data[o + 4] = glow;
      const r = (D[d + 3] * 255 + 0.5) | 0;
      const g = (D[d + 4] * 255 + 0.5) | 0;
      const b = (D[d + 5] * 255 + 0.5) | 0;
      const al = (a * 255 + 0.5) | 0;
      colors[o + 5] =
        ((r < 0 ? 0 : r > 255 ? 255 : r) | ((g < 0 ? 0 : g > 255 ? 255 : g) << 8) | ((b < 0 ? 0 : b > 255 ? 255 : b) << 16) | ((al > 255 ? 255 : al) << 24)) >>> 0;
      o += 6;
    }
    return o;
  }

  // ───────────────────────────── place and look ─────────────────────────────

  /** One of the sprite-wide springs (value, velocity, target). True while it still moves. */
  private springLook(look: number[], steps: number): boolean {
    const gap = look[2] - look[0];
    if (gap === 0 && look[1] === 0) return false;
    this.moving = true;
    if (this.f.reduced || (Math.abs(gap) < 0.002 && Math.abs(look[1]) < 0.01)) {
      look[0] = look[2];
      look[1] = 0;
      return false;
    }
    for (let q = 0; q < steps; q += 1) {
      look[1] = look[1] + (90 * (look[2] - look[0]) - 19 * look[1]) * STEP;
      look[0] = look[0] + look[1] * STEP;
    }
    return true;
  }

  private look(o: Look): void {
    if (o.pitch !== undefined) this.pitchOwn = o.pitch;
    if (o.scale !== undefined && o.scale !== this.scale) {
      // the figure grows or shrinks where it stands: its poses are rescaled, and the dots spring to them
      const by = o.scale / (this.scale || 1);
      const { A, B } = this.s;
      for (let i = 0; i < this.n; i += 1) {
        for (let a = i * P; a < i * P + 3; a += 1) {
          A[a] *= by;
          B[a] *= by;
        }
      }
      this.scale = o.scale;
    }
    if (o.rotation !== undefined) this.rotation = o.rotation;
    if (o.alpha !== undefined) this.alpha = o.alpha;
    if (o.blur !== undefined) this.blur[2] = o.blur;
    if (o.glow !== undefined) this.glow[2] = o.glow;
    if (o.stiffness !== undefined) this.k = o.stiffness;
    if (o.damping !== undefined) this.zeta = o.damping;
    if (o.rigid !== undefined) this.rigid = o.rigid;
    if (o.pointer !== undefined) {
      const p = o.pointer === true ? {} : o.pointer;
      this.ptr = p ? { radius: p.radius ?? 90, push: p.push ?? 16, light: p.light ?? 0.25 } : null;
    }
    if (o.z !== undefined && o.z !== this.z) {
      this.z = o.z;
      this.f.sort();
    }
    if (o.color !== undefined || o.colors !== undefined) {
      if (o.color !== undefined) this.own = o.color;
      if (o.colors !== undefined && this.map) this.overrides.set(this.map, o.colors);
      // the figure takes its new colours where it stands
      const map = this.map;
      if (map) {
        const pal = this.palette(map);
        const s = this.s;
        for (let i = 0; i < this.n; i += 1) {
          const c = pal[s.tag[i] ?? 0] ?? pal[0];
          if (c && s.B[i * P + 2] > 0) s.B.set(c, i * P + 3);
        }
      }
    }
  }

  /** Ambient movement: each dot wanders this many px round its place. It keeps the field awake: turn it off when unseen. */
  wander(px: number): this {
    this.drift = px;
    this.dirty = true;
    this.f.wake();
    return this;
  }

  private palette(map: DotMap): RGBA[] {
    const own = color(this.own ?? '--fg');
    return map.pal.map((hex, i) => {
      const over = this.overrides.get(map)?.[i];
      return over != null ? color(over) : hex ? color(hex) : own;
    });
  }

  private measure(): void {
    const f = this.f;
    const place = this.place;
    let x = this.cx;
    let y = this.cy;
    let pitch = this.pitchOwn ?? f.pitch;
    if (place === 'center') {
      x = f.w / 2;
      y = f.h / 2;
    } else if (place === 'pointer') {
      if (f.pointer.seen) {
        x = f.pointer.x;
        y = f.pointer.y;
      }
    } else if (place instanceof Element) {
      if (!place.isConnected) return; // its page has gone: stay where it was
      const r = place.getBoundingClientRect();
      x = r.left + r.width * this.align[0];
      y = r.top + r.height * this.align[1];
      if (this.fit === 'box' && this.fitCols && r.width > 0) pitch = r.width / this.fitCols;
    } else if ('pageX' in place) {
      x = place.pageX - window.scrollX;
      y = place.pageY - window.scrollY;
    } else {
      x = place.x;
      y = place.y;
    }
    x += this.offset[0];
    y += this.offset[1];
    if (!this.placed) {
      this.placed = true;
      this.cx = x;
      this.cy = y;
      this.pitch = pitch;
      this.dirty = true;
      return;
    }
    if (pitch !== this.pitch) {
      this.pitch = pitch;
      this.dirty = true;
      this.snapNext = true;
    }
    const dx = x - this.cx;
    const dy = y - this.cy;
    if (dx === 0 && dy === 0) return;
    this.cx = x;
    this.cy = y;
    this.dirty = true;
    if (!this.glue) return;
    // ride with the page: no spring lags behind a scroll
    const s = this.s;
    for (let i = 0; i < this.n; i += 1) {
      if (s.mode[i] > SPAWN) continue;
      s.D[i * DS] = s.D[i * DS] + dx;
      s.D[i * DS + 1] = s.D[i * DS + 1] + dy;
    }
  }

  // ───────────────────────────── poses ─────────────────────────────

  /** Make sure there is room for `count` dots, as far as the field's budget allows. Returns the room there is. */
  private need(count: number): number {
    if (count <= this.cap) return this.cap;
    this.cap += this.f.claim(count - this.cap);
    if (this.cap > this.s.len) {
      const next = takeStore(this.cap);
      next.copyFrom(this.s);
      giveStore(this.s);
      this.s = next;
    }
    return this.cap;
  }

  /** Pose A becomes what the dots are being asked for right now, so a change can start from the middle of another. */
  private freeze(): void {
    const { A, B, stag } = this.s;
    const mix = this.mix.v;
    if (mix >= 1) {
      A.set(B);
      return;
    }
    const sig = this.sigma;
    const inv = 1 / (1 - sig);
    for (let i = 0; i < this.n; i += 1) {
      const p = (mix - stag[i] * sig) * inv;
      const e = p <= 0 ? 0 : p >= 1 ? 1 : this.ease(p);
      for (let a = i * P; a < i * P + P; a += 1) A[a] = A[a] + (B[a] - A[a]) * e;
    }
  }

  /** Pose B becomes `map`'s frame, its cells paired with the dots of pose A. */
  private assign(map: DotMap | null, index: number, scale: number, pairing: Pairing): void {
    const frame = map ? (map.frames[Math.min(index, map.frames.length - 1)] ?? null) : null;
    let s = this.s;
    const live: number[] = [];
    const free: number[] = [];
    for (let i = 0; i < this.n; i += 1) {
      const m = s.mode[i];
      if (m >= FREE && m <= LANDED) continue; // in flight: not this figure's any more
      if (s.A[i * P + 2] > 0) live.push(i);
      else free.push(i);
    }
    const nA = live.length;
    let nB = frame ? frame.n : 0;
    const extra = Math.max(0, nB - nA - free.length);
    const room = this.need(this.n + extra) - this.n;
    if (room < extra) nB -= extra - room; // over budget: a thinner figure
    s = this.s;
    const { A, B } = s;
    const pal = map ? this.palette(map) : [];
    const pick = frame && nB < frame.n ? frame.n / nB : 1;

    const bx = new Float32Array(nB);
    const by = new Float32Array(nB);
    if (map && frame) {
      for (let j = 0; j < nB; j += 1) {
        const c = Math.floor(j * pick);
        bx[j] = (frame.col[c] + 0.5 - map.cols / 2) * scale;
        by[j] = (frame.row[c] + 0.5 - map.rows / 2) * scale;
      }
    }
    const setB = (slot: number, j: number, shown: boolean): void => {
      const c = Math.floor(j * pick);
      const b = slot * P;
      const tone = pal[frame?.pal[c] ?? 0] ?? pal[0];
      B[b] = bx[j];
      B[b + 1] = by[j];
      B[b + 2] = shown && map && frame ? frame.size[c] * map.dot * scale : 0;
      if (tone) B.set(tone, b + 3);
      s.tag[slot] = frame?.pal[c] ?? 0;
      s.cell[slot] = shown && frame ? frame.at[c] : -1;
      s.mode[slot] = s.mode[slot] === SPAWN ? SPAWN : FOLLOW;
    };
    /** A new dot, born from `parent` (or, with none, on its own cell). */
    const born = (j: number, parent: number): number => {
      const slot = free.pop() ?? this.n++;
      const a = slot * P;
      if (parent >= 0) {
        A.copyWithin(a, parent * P, parent * P + P);
      } else {
        A[a] = bx[j];
        A[a + 1] = by[j];
        const tone = pal[frame?.pal[Math.floor(j * pick)] ?? 0] ?? pal[0];
        if (tone) A.set(tone, a + 3);
      }
      A[a + 2] = 0;
      s.mode[slot] = SPAWN;
      return slot;
    };

    if (nA === 0) {
      for (let j = 0; j < nB; j += 1) setB(born(j, -1), j, true);
    } else if (nB === 0) {
      for (const slot of live) {
        B.set(A.subarray(slot * P, slot * P + P), slot * P); // shrinks where it stands
        B[slot * P + 2] = 0;
        s.cell[slot] = -1;
      }
    } else {
      const ax = new Float32Array(nA);
      const ay = new Float32Array(nA);
      live.forEach((slot, k) => {
        ax[k] = A[slot * P];
        ay[k] = A[slot * P + 1];
      });
      if (pairing === 'nearest') {
        const match = byNearest(nA, ax, ay, nB, bx, by);
        const used = new Uint8Array(nA);
        for (let j = 0; j < nB; j += 1) {
          const k = match[j];
          if (k >= 0) {
            used[k] = 1;
            setB(live[k] as number, j, true);
          } else {
            setB(born(j, live[nearestTo(nA, ax, ay, bx[j], by[j])] as number), j, true);
          }
        }
        for (let k = 0; k < nA; k += 1) {
          if (!used[k]) setB(live[k] as number, nearestTo(nB, bx, by, ax[k], ay[k]), false);
        }
      } else {
        const oa = byAngle(nA, ax, ay);
        const ob = byAngle(nB, bx, by);
        if (nA >= nB) {
          let last = -1;
          for (let k = 0; k < nA; k += 1) {
            const j = Math.floor((k * nB) / nA);
            setB(live[oa[k] as number] as number, ob[j] as number, j !== last);
            last = j;
          }
        } else {
          let last = -1;
          for (let j = 0; j < nB; j += 1) {
            const k = Math.floor((j * nA) / nB);
            const parent = live[oa[k] as number] as number;
            setB(k !== last ? parent : born(ob[j] as number, parent), ob[j] as number, true);
            last = k;
          }
        }
      }
    }
    for (const slot of free) {
      B.set(A.subarray(slot * P, slot * P + P), slot * P);
      B[slot * P + 2] = 0;
      s.cell[slot] = -1;
    }
    this.map = map;
    this.frameIndex = index;
    this.scale = scale;
    this.gridMap = null;
    this.trim();
  }

  /** Forget trailing dots that are nothing and going nowhere. */
  private trim(): void {
    const s = this.s;
    while (this.n > 0) {
      const i = this.n - 1;
      const m = s.mode[i];
      if (m >= FREE && m <= LANDED) break;
      if (s.B[i * P + 2] > 0 || (s.D[i * DS + 2] > 0.05 && m !== GONE)) break;
      s.mode[i] = FOLLOW;
      this.n -= 1;
    }
  }

  /** When each dot sets off (or turns), 0 to 1, into `into`. */
  private order(order: Order, into: Float32Array): void {
    const B = this.s.B;
    const unit = this.pitch || 1;
    const px = typeof order === 'object' ? (order.x - this.cx) / unit : 0;
    const py = typeof order === 'object' ? (order.y - this.cy) / unit : 0;
    let lo = Infinity;
    let hi = -Infinity;
    for (let i = 0; i < this.n; i += 1) {
      const x = B[i * P];
      const y = B[i * P + 1];
      const key =
        typeof order === 'object'
          ? Math.hypot(x - px, y - py)
          : order === 'angle'
            ? Math.atan2(y, x)
            : order === 'out'
              ? Math.hypot(x, y)
              : order === 'in'
                ? -Math.hypot(x, y)
                : order === 'x'
                  ? x
                  : order === 'y'
                    ? y
                    : Math.random();
      into[i] = key;
      if (key < lo) lo = key;
      if (key > hi) hi = key;
    }
    const span = hi - lo || 1;
    for (let i = 0; i < this.n; i += 1) into[i] = (into[i] - lo) / span;
  }

  // ───────────────────────────── frames ─────────────────────────────

  private stopAnim(): void {
    const anim = this.anim;
    this.anim = null;
    anim?.done();
  }

  private advance(anim: Anim): void {
    let next = anim.at + anim.dir;
    const lo = Math.min(anim.from, anim.to);
    const hi = Math.max(anim.from, anim.to);
    if (next > hi || next < lo) {
      if (anim.yoyo && anim.at !== anim.from) {
        anim.dir = -anim.dir;
        next = anim.at + anim.dir;
      } else {
        anim.passes += 1;
        anim.dir = anim.to >= anim.from ? 1 : -1;
        next = anim.from;
        if (anim.passes >= anim.times) {
          this.showFrame(anim.from);
          this.stopAnim();
          return;
        }
      }
    }
    if (anim.yoyo && next === anim.from && anim.dir !== (anim.to >= anim.from ? 1 : -1)) {
      anim.passes += 1;
      anim.dir = -anim.dir;
      if (anim.passes >= anim.times) {
        this.showFrame(anim.from);
        this.stopAnim();
        return;
      }
    }
    anim.at = next;
    this.showFrame(next);
  }

  /**
   * The next frame of the same map, paired cheaply: a dot whose cell is still lit stays, a dot
   * whose cell went dark moves to the nearest newly lit one, the rest grow or shrink where they are.
   */
  private showFrame(index: number): void {
    const map = this.map;
    const frame = map?.frames[index];
    if (!map || !frame) return;
    this.freeze();
    this.mix.set(1);
    let s = this.s;
    // the grid: which dot sits on which cell
    if (this.gridMap !== map || !this.grid) {
      this.grid = new Int32Array(map.w * map.h);
      this.gridMap = map;
      this.grid.fill(-1);
      for (let i = 0; i < this.n; i += 1) {
        const c = s.cell[i];
        if (c >= 0 && s.mode[i] <= SPAWN) this.grid[c] = i;
      }
    }
    const grid = this.grid;
    const pal = this.palette(map);
    const scale = this.scale;
    const stamp = (this.stampNow += 1);
    const needs: number[] = [];
    for (let j = 0; j < frame.n; j += 1) {
      const slot = grid[frame.at[j] ?? 0];
      if (slot < 0) {
        needs.push(j);
        continue;
      }
      const b = slot * P;
      s.B[b + 2] = frame.size[j] * map.dot * scale;
      const tone = pal[frame.pal[j] ?? 0];
      if (tone) s.B.set(tone, b + 3);
      s.tag[slot] = frame.pal[j];
      s.stamp[slot] = stamp;
    }
    const spare: number[] = [];
    for (let i = 0; i < this.n; i += 1) {
      if (s.cell[i] >= 0 && s.stamp[i] !== stamp && s.mode[i] <= SPAWN) spare.push(i);
    }
    this.need(this.n + Math.max(0, needs.length - spare.length));
    s = this.s;
    const { A, B } = s;
    for (const j of needs) {
      const x = (frame.col[j] + 0.5 - map.cols / 2) * scale;
      const y = (frame.row[j] + 0.5 - map.rows / 2) * scale;
      // the nearest dot that lost its cell, if one is within four cells
      let best = -1;
      let bestD = 16 * scale * scale;
      for (let q = 0; q < spare.length; q += 1) {
        const slot = spare[q] as number;
        const d = (B[slot * P] - x) ** 2 + (B[slot * P + 1] - y) ** 2;
        if (d < bestD) {
          bestD = d;
          best = q;
        }
      }
      let slot: number;
      if (best >= 0) {
        slot = spare[best] as number;
        spare[best] = spare[spare.length - 1] as number;
        spare.pop();
        grid[s.cell[slot] ?? 0] = -1;
      } else {
        // a new dot on the cell itself
        slot = -1;
        for (let i = 0; i < this.n; i += 1) {
          if (s.cell[i] < 0 && s.mode[i] <= SPAWN && B[i * P + 2] === 0 && s.D[i * DS + 2] < 0.05) {
            slot = i;
            break;
          }
        }
        if (slot < 0) {
          if (this.n >= this.cap) continue;
          slot = this.n;
          this.n += 1;
        }
        A[slot * P] = x;
        A[slot * P + 1] = y;
        A[slot * P + 2] = 0;
        s.mode[slot] = SPAWN;
      }
      const b = slot * P;
      B[b] = x;
      B[b + 1] = y;
      B[b + 2] = frame.size[j] * map.dot * scale;
      const tone = pal[frame.pal[j] ?? 0];
      if (tone) {
        B.set(tone, b + 3);
        if (s.mode[slot] === SPAWN) A.set(tone, slot * P + 3);
      }
      s.tag[slot] = frame.pal[j];
      s.cell[slot] = frame.at[j];
      grid[frame.at[j] ?? 0] = slot;
    }
    for (const slot of spare) {
      grid[s.cell[slot] ?? 0] = -1;
      s.cell[slot] = -1;
      B[slot * P + 2] = 0;
    }
    this.frameIndex = index;
    this.dirty = true;
  }

  // ───────────────────────────── goals and springs ─────────────────────────────

  /** Where every dot of the figure is asked to be, in px: the poses mixed, then placed, tinted, pushed. */
  private aim(): void {
    const f = this.f;
    const s = this.s;
    const { A, B, G, D, mode, stag, phase, tag } = s;
    const mix = this.mix.v;
    const sig = this.sigma;
    const inv = 1 / (1 - sig);
    const ease = this.ease;
    const unit = this.pitch;
    const cos = Math.cos(this.rotation);
    const sin = Math.sin(this.rotation);
    const cx = this.cx;
    const cy = this.cy;
    const alpha = this.alpha * this.fade.v;
    const ramp = this.ramp;
    const rampT = ramp ? ramp.t.v * (1 + ramp.spread) : 0;
    const ptr = this.near && !f.reduced ? this.ptr : null;
    const px = f.pointer.x;
    const py = f.pointer.y;
    const reach = ptr ? ptr.radius : 0;
    const drift = f.reduced ? 0 : this.drift;
    const time = f.time;
    let ext = 0;

    for (let i = 0; i < this.n; i += 1) {
      const m = mode[i];
      if (m > SPAWN) continue;
      const a = i * P;
      let e = 1;
      if (mix < 1) {
        const p = (mix - stag[i] * sig) * inv;
        e = p <= 0 ? 0 : p >= 1 ? 1 : ease(p);
      }
      const ax = A[a];
      const ay = A[a + 1];
      const lx = ax + (B[a] - ax) * e;
      const ly = ay + (B[a + 1] - ay) * e;
      const ls = A[a + 2] + (B[a + 2] - A[a + 2]) * e;
      let r = A[a + 3] + (B[a + 3] - A[a + 3]) * e;
      let g = A[a + 4] + (B[a + 4] - A[a + 4]) * e;
      let b = A[a + 5] + (B[a + 5] - A[a + 5]) * e;
      const al = (A[a + 6] + (B[a + 6] - A[a + 6]) * e) * alpha;

      if (ramp && (ramp.only < 0 || tag[i] === ramp.only)) {
        const u = clamp01(rampT - phase[i] * ramp.spread) * (ramp.count - 1);
        const k = Math.min(ramp.count - 2, Math.floor(u));
        const t = u - k;
        const q = k * 3;
        const st = ramp.stops;
        r = st[q] + (st[q + 3] - st[q]) * t;
        g = st[q + 1] + (st[q + 4] - st[q + 1]) * t;
        b = st[q + 2] + (st[q + 5] - st[q + 2]) * t;
      }

      if (ls > 0) {
        const far = lx * lx + ly * ly;
        if (far > ext) ext = far;
      }
      let wx = cx + (lx * cos - ly * sin) * unit;
      let wy = cy + (lx * sin + ly * cos) * unit;
      let wr = ls * unit * 0.5;
      if (drift) {
        const ph = phase[i] * 40 + i * 0.37;
        wx += Math.sin(time * 0.9 + ph) * drift;
        wy += Math.cos(time * 0.7 + ph * 1.3) * drift;
      }
      if (ptr) {
        const dx = wx - px;
        const dy = wy - py;
        const d2 = dx * dx + dy * dy;
        if (d2 < reach * reach) {
          const d = Math.sqrt(d2);
          let fall = 1 - d / reach;
          fall *= fall;
          if (d > 0.001) {
            wx += (dx / d) * ptr.push * fall;
            wy += (dy / d) * ptr.push * fall;
          }
          const light = ptr.light * fall;
          r += (1 - r) * light;
          g += (1 - g) * light;
          b += (1 - b) * light;
          wr *= 1 + 0.12 * fall;
        }
      }
      G[a] = wx;
      G[a + 1] = wy;
      G[a + 2] = wr;
      G[a + 3] = r;
      G[a + 4] = g;
      G[a + 5] = b;
      G[a + 6] = al;

      if (m === SPAWN) {
        // born where pose A says, at no size, in its own colour
        const d = i * DS;
        D.fill(0, d, d + DS);
        D[d] = cx + (ax * cos - ay * sin) * unit;
        D[d + 1] = cy + (ax * sin + ay * cos) * unit;
        D[d + 3] = A[a + 3] ?? r;
        D[d + 4] = A[a + 4] ?? g;
        D[d + 5] = A[a + 5] ?? b;
        D[d + 6] = al;
        mode[i] = FOLLOW;
      }
    }
    this.ext = Math.sqrt(ext) * unit + this.pitch;
  }

  /** The live targets of the dots that are flying home, and what becomes of each target's group. */
  private aimHome(dt: number): void {
    const s = this.s;
    const { G, mode } = s;
    const flight = this.flight;
    let waiting = 0;
    for (let q = 0; q < this.groups.length; q += 1) {
      const g = this.groups[q] as Group;
      if (g.state === 2) continue;
      this.measureGroup(g);
      if (g.state === 0) {
        waiting += 1;
        if (g.landed >= g.n) {
          g.state = 1;
          waiting -= 1;
          if (g.onLanded) this.f.after(g.onLanded);
        }
      } else {
        g.hold -= dt;
        if (g.hold <= 0) g.state = 2;
      }
    }
    for (let i = 0; i < this.n; i += 1) {
      const m = mode[i];
      if (m !== HOME && m !== LANDED) continue;
      const g = this.groups[s.group[i] ?? 0];
      if (!g || g.state === 2) {
        mode[i] = GONE; // the DOM has it now
        this.flying -= 1;
        continue;
      }
      const p = s.point[i] * 3;
      const x = g.pts[p];
      const y = g.pts[p + 1];
      const a = i * P;
      G[a] = g.a * x + g.c * y + g.e;
      G[a + 1] = g.b * x + g.d * y + g.f;
      G[a + 2] = g.pts[p + 2] * g.s;
      const c = s.point[i] * 4;
      G[a + 3] = g.col[c];
      G[a + 4] = g.col[c + 1];
      G[a + 5] = g.col[c + 2];
      G[a + 6] = g.col[c + 3];
    }
    if (flight && waiting === 0) flight.landed();
  }

  /** The last dot of a burst has gone or been handed over. */
  private endFlight(): void {
    const flight = this.flight;
    this.flying = 0;
    this.groups = [];
    this.flight = null;
    flight?.landed();
    flight?.finished();
    this.trim();
  }

  /** `steps` fixed steps of every dot. True while anything still moves. */
  private step(steps: number): boolean {
    const f = this.f;
    const s = this.s;
    const { G, D, T, mode } = s;
    // a wingbeat needs a spring that keeps up with its frames, until its last frame has settled
    if (this.anim) this.pace = this.anim.fps * 4;
    const omega = Math.max(Math.sqrt(this.k), this.pace);
    const k = omega * omega;
    const c = 2 * this.zeta * omega;
    const h = STEP;
    const flight = this.flight;
    const gravity = flight ? flight.g : 0;
    const air = flight ? Math.exp(-flight.drag * h) : 1;
    const floor = f.h + 60;
    let busy = false;

    for (let i = 0; i < this.n; i += 1) {
      const m = mode[i];
      const d = i * DS;
      const g = i * P;
      if (m === FOLLOW) {
        for (let ch = 0; ch < 7; ch += 1) {
          const goal = G[g + ch];
          let x = D[d + ch];
          let v = D[d + 7 + ch];
          for (let q = 0; q < steps; q += 1) {
            v += (k * (goal - x) - c * v) * h;
            x += v * h;
          }
          D[d + ch] = x;
          D[d + 7 + ch] = v;
          if (!busy) {
            const gap = goal - x;
            const eps = EPS[ch] as number;
            const veps = VEPS[ch] as number;
            if (gap > eps || gap < -eps || v > veps || v < -veps) busy = true;
          }
        }
      } else if (m === FREE) {
        busy = true;
        const t = i * TS;
        let x = D[d];
        let y = D[d + 1];
        let vx = D[d + 7];
        let vy = D[d + 8];
        for (let q = 0; q < steps; q += 1) {
          vy += gravity * h;
          vx *= air;
          vy *= air;
          x += vx * h;
          y += vy * h;
        }
        const age = T[t] + steps * h;
        T[t] = age;
        D[d] = x;
        D[d + 1] = y;
        D[d + 7] = vx;
        D[d + 8] = vy;
        const left = 1 - (age - T[t + 1]) / (T[t + 2] || 0.001);
        if (left <= 0 || y > floor) {
          mode[i] = GONE;
          D[d + 2] = 0;
          D[d + 7] = D[d + 8] = 0;
          this.flying -= 1;
        } else if (left < 1) {
          D[d + 6] = T[t + 4] * left;
          D[d + 2] = T[t + 3] * (0.45 + 0.55 * left);
        }
      } else if (m === HOME) {
        busy = true;
        const t = i * TS;
        const tx = G[g];
        const ty = G[g + 1];
        let x = D[d];
        let y = D[d + 1];
        let vx = D[d + 7];
        let vy = D[d + 8];
        let age = T[t];
        const wait = T[t + 1];
        const ramp = T[t + 2] || 0.22;
        const full = flight ? flight.k : 160;
        for (let q = 0; q < steps; q += 1) {
          age += h;
          // the pull of home comes on gradually, so the throw reads first
          let u = (age - wait) / ramp;
          u = u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u);
          const pull = full * u;
          const damp = 2 * Math.sqrt(pull) + 2.2 * (1 - u);
          vx += (pull * (tx - x) - damp * vx) * h;
          vy += (pull * (ty - y) - damp * vy) * h;
          x += vx * h;
          y += vy * h;
        }
        T[t] = age;
        // size and colour take the target's on the way
        for (let ch = 2; ch < 7; ch += 1) {
          const goal = G[g + ch];
          let val = D[d + ch];
          let v = D[d + 7 + ch];
          for (let q = 0; q < steps; q += 1) {
            v += (90 * (goal - val) - 19 * v) * h;
            val += v * h;
          }
          D[d + ch] = val;
          D[d + 7 + ch] = v;
        }
        const dx = tx - x;
        const dy = ty - y;
        const arrived = age > wait + ramp && dx * dx + dy * dy < 0.12 && vx * vx + vy * vy < 150;
        if (arrived || age > wait + 2.4) {
          mode[i] = LANDED;
          const group = this.groups[s.group[i] ?? 0];
          if (group) group.landed += 1;
        } else {
          D[d] = x;
          D[d + 1] = y;
          D[d + 7] = vx;
          D[d + 8] = vy;
        }
      }
      if (mode[i] === LANDED) {
        busy = true;
        for (let ch = 0; ch < 7; ch += 1) {
          D[d + ch] = G[g + ch];
          D[d + 7 + ch] = 0;
        }
      }
    }
    return busy;
  }

  /** Every dot of the figure exactly on its goal, at rest. */
  private settle(): void {
    const { G, D, mode } = this.s;
    for (let i = 0; i < this.n; i += 1) {
      if (mode[i] !== FOLLOW) continue;
      const d = i * DS;
      const g = i * P;
      for (let ch = 0; ch < 7; ch += 1) {
        D[d + ch] = G[g + ch];
        D[d + 7 + ch] = 0;
      }
    }
  }

  // ───────────────────────────── homing targets ─────────────────────────────

  private target(home: HomeTarget): Group | null {
    const el = home.to;
    if (!el.isConnected) return null;
    const svg =
      home.map !== undefined
        ? null
        : el instanceof SVGSVGElement
          ? el
          : el instanceof SVGElement
            ? el.ownerSVGElement
            : el.querySelector('svg');
    let pts: number[] = [];
    let col: number[] = [];
    let cols = 1;
    let rows = 1;
    const given = home.color ? color(home.color) : null;
    if (svg) {
      const circles = svg.querySelectorAll('circle');
      const tone = given ?? colorOf(circles[0] ?? svg.querySelector('path') ?? svg);
      if (circles.length) {
        for (const circle of circles) pts.push(circle.cx.baseVal.value, circle.cy.baseVal.value, circle.r.baseVal.value * (home.weight ?? 1));
      } else {
        for (const path of svg.querySelectorAll('path')) {
          for (const m of (path.getAttribute('d') ?? '').matchAll(ARC)) {
            const r = Number(m[3]);
            pts.push(Number(m[1]) + r, Number(m[2]), r * (home.weight ?? 1));
          }
        }
      }
      for (let i = 0; i < pts.length / 3; i += 1) col.push(...tone);
    } else if (home.map) {
      const map = unpack(home.map);
      const frame = map.frames[home.frame ?? 0];
      const own = given ?? colorOf(el);
      cols = map.cols;
      rows = map.rows;
      if (frame) {
        for (let j = 0; j < frame.n; j += 1) {
          pts.push(frame.col[j] + 0.5, frame.row[j] + 0.5, (frame.size[j] * map.dot) / 2);
          const hex = map.pal[frame.pal[j] ?? 0];
          col.push(...(given ?? (hex ? color(hex) : own)));
        }
      }
    } else {
      // a plain box: fill it at the sprite's pitch
      const r = el.getBoundingClientRect();
      const tone = given ?? colorOf(el);
      cols = Math.max(1, Math.round(r.width / this.pitch));
      rows = Math.max(1, Math.round(r.height / this.pitch));
      for (let j = 0; j < cols * rows; j += 1) {
        pts.push((j % cols) + 0.5, Math.floor(j / cols) + 0.5, 0.37);
        col.push(...tone);
      }
    }
    if (!pts.length) return null;
    // a group's index is a byte and a target's a short
    if (pts.length / 3 > 65535) {
      pts = pts.slice(0, 65535 * 3);
      col = col.slice(0, 65535 * 4);
    }
    return {
      el,
      svg: svg as SVGGraphicsElement | null,
      cols,
      rows,
      pts: Float32Array.from(pts),
      col: Float32Array.from(col),
      n: pts.length / 3,
      a: 1,
      b: 0,
      c: 0,
      d: 1,
      e: 0,
      f: 0,
      s: 1,
      landed: 0,
      state: 0,
      hold: (home.hold ?? 80) / 1000,
      onLanded: home.onLanded,
    };
  }

  private measureGroup(g: Group): void {
    if (!g.el.isConnected) return;
    if (g.svg) {
      const m = g.svg.getScreenCTM();
      if (!m) return;
      g.a = m.a;
      g.b = m.b;
      g.c = m.c;
      g.d = m.d;
      g.e = m.e;
      g.f = m.f;
      g.s = Math.hypot(m.a, m.b);
    } else {
      const r = g.el.getBoundingClientRect();
      const unit = r.width / g.cols;
      g.a = g.d = g.s = unit;
      g.e = r.left;
      g.f = r.top + (r.height - g.rows * unit) / 2;
    }
  }
}

export type { Point };
