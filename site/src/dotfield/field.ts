// The field: the one canvas, the loop that sleeps, the pointer, the page's comings and goings,
// and the list of things drawn (sprites, the flood, curtains), in draw order.

import { color } from './color';
import { Curtain } from './curtain';
import { Flood } from './flood';
import { canvas2d, STRIDE, webgl, type Renderer } from './render';
import { Reveal } from './reveal';
import { Sprite, STEP, type Host, type Item } from './sprite';
import type { ColorInput, CurtainOptions, MapInput, RevealOptions, RGBA, SpriteOptions, Stats } from './types';

const MAX_GL = 4000;
const MAX_2D = 1500;
const SAMPLES = 240;

/** Anything a consumer holds: it has a lifetime of its own, and leaves with its page unless it is persistent. */
export interface Handle {
  persist: boolean;
  release(): void;
}

export class Field implements Host {
  /** 'webgl2' or 'canvas2d'. */
  readonly renderer: 'webgl2' | 'canvas2d';
  /** The most dots the field will hold: 4,000 with WebGL2, 1,500 with Canvas2D. */
  readonly max: number;
  readonly limit: number;
  /** The fill under every dot: night over the page, and the flood of light that clears it. */
  readonly flood: Flood;
  readonly pointer = { x: 0, y: 0, active: false, seen: false, moved: false };
  w = 1;
  h = 1;
  /** The site's dot pitch in px: --dot on :root. */
  pitch = 3;
  /** Seconds the field has been awake, for ambient movement. */
  time = 0;
  /** Dots held by sprites. */
  held = 0;

  private canvas: HTMLCanvasElement;
  private readonly r: Renderer;
  private readonly data: Float32Array;
  private readonly colors: Uint32Array;
  private readonly items: Item[] = [];
  private readonly handles = new Set<Handle>();
  private readonly motion = matchMedia('(prefers-reduced-motion: reduce)');
  private readonly afters: (() => void)[] = [];
  private raf = 0;
  private woke = 0;
  private last = 0;
  private acc = 0;
  private resized = true;
  private redraw = true;
  private drawn = 0;
  private shown = true;
  private frames = 0;
  private readonly gaps = new Float32Array(SAMPLES);
  private readonly works = new Float32Array(SAMPLES);

  constructor() {
    const found = document.getElementById('dotfield');
    this.canvas = found instanceof HTMLCanvasElement ? found : this.make();
    const force2d = new URLSearchParams(location.search).get('renderer') === '2d';
    let renderer = force2d ? null : webgl(this.canvas, MAX_GL);
    if (!renderer) {
      // a canvas that was asked for one kind of context will not give the other
      if (!force2d) {
        const fresh = this.make();
        this.canvas.replaceWith(fresh);
        for (const { name, value } of [...this.canvas.attributes]) if (name !== 'style') fresh.setAttribute(name, value);
        this.canvas = fresh;
      }
      renderer = canvas2d(this.canvas, MAX_2D);
    }
    if (!renderer) throw new Error('[dotfield] this browser gives a canvas no context at all');
    this.r = renderer;
    this.renderer = renderer.kind;
    this.max = renderer.max;
    this.limit = (this.max + 8) * STRIDE;
    this.data = new Float32Array((this.max + 16) * STRIDE);
    this.colors = new Uint32Array(this.data.buffer);
    renderer.onRestore = () => {
      this.redraw = true;
      this.wake();
    };
    this.flood = new Flood(this, '--night');
    this.items.push(this.flood);

    const wake = (): void => this.wake();
    const opts = { passive: true, capture: true } as const;
    addEventListener(
      'resize',
      () => {
        this.resized = true;
        this.wake();
      },
      opts,
    );
    addEventListener('scroll', wake, opts); // elements that sprites follow have moved
    const point = (event: PointerEvent): void => {
      const p = this.pointer;
      p.x = event.clientX;
      p.y = event.clientY;
      p.active = event.type !== 'pointerup' || event.pointerType === 'mouse';
      p.seen = p.moved = true;
      if (this.heard()) this.wake();
    };
    const leave = (): void => {
      const p = this.pointer;
      if (!p.active) return;
      p.active = false;
      p.moved = true;
      if (this.heard()) this.wake();
    };
    addEventListener('pointermove', point, opts);
    addEventListener('pointerdown', point, opts);
    addEventListener('pointerup', point, opts);
    addEventListener('pointercancel', leave, opts);
    addEventListener('blur', leave, opts);
    document.documentElement.addEventListener('pointerleave', leave, opts);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        cancelAnimationFrame(this.raf);
        this.raf = 0;
      } else {
        this.redraw = true;
        this.wake();
      }
    });
    this.motion.addEventListener('change', wake);

    // Pages come and go under the ClientRouter. What a page made leaves with it, unless it is
    // marked persistent; the canvas itself stays (the layout keeps it with transition:persist).
    document.addEventListener('astro:before-swap', () => {
      for (const handle of [...this.handles]) if (!handle.persist) handle.release();
      if (!this.flood.persist) this.flood.set({ alpha: 0 });
    });
    document.addEventListener('astro:after-swap', () => {
      const other = document.getElementById('dotfield');
      if (other && other !== this.canvas) other.replaceWith(this.canvas);
      else if (!this.canvas.isConnected) document.body.append(this.canvas);
      this.resized = this.redraw = true;
      this.wake();
    });

    if (/[?&]hud\b/.test(location.search)) void import('./hud').then((m) => m.hud(this));
    this.measure(); // the window's size and the pitch are known from the first call on
    this.wake();
  }

  /** The visitor asked for less motion: springs snap, nothing flies, changes are short crossfades. */
  get reduced(): boolean {
    return this.motion.matches;
  }

  // ───────────────────────────── what consumers make ─────────────────────────────

  /** A figure of dots. See SpriteOptions; the guide is at the top of index.ts. */
  sprite(map: MapInput | null, options?: SpriteOptions): Sprite {
    const sprite = new Sprite(this, map, options);
    this.add(sprite);
    this.own(sprite);
    return sprite;
  }

  /** A picture shown first as halftone dots, then resolved into the real <img>. */
  reveal(img: HTMLImageElement, options?: RevealOptions): Reveal {
    return new Reveal(this, img, options);
  }

  /** A field of dots that covers the window and uncovers it again, each way within 450 ms. */
  curtain(options?: CurtainOptions): Curtain {
    return new Curtain(this, options);
  }

  /** Any colour the field understands, as [r, g, b, a] from 0 to 1 ("--persimmon" reads the token). */
  color(input: ColorInput): RGBA {
    return color(input);
  }

  /** Measure again and draw: call it when something the field follows has moved without a scroll or a resize. */
  refresh(): void {
    this.resized = this.redraw = true;
    this.wake();
  }

  /** Frame times and dot counts (the ?hud shows them). */
  stats(): Stats {
    const n = Math.min(this.frames, SAMPLES);
    const pick = (from: Float32Array): { p50: number; p95: number; max: number } => {
      const sorted = from.slice(0, n).sort();
      const at = (q: number): number => Math.round((sorted[Math.min(n - 1, Math.floor(n * q))] ?? 0) * 100) / 100;
      return { p50: at(0.5), p95: at(0.95), max: at(1) };
    };
    return { renderer: this.renderer, drawn: this.drawn, held: this.held, max: this.max, frame: pick(this.gaps), work: pick(this.works), frames: this.frames, awake: this.raf !== 0 };
  }

  /** Forget the frame times gathered so far. */
  resetStats(): void {
    this.frames = 0;
  }

  /** For the lab: lose the WebGL context, and get a function that restores it (null with Canvas2D). */
  loseContext(): (() => void) | null {
    return this.r.lose?.() ?? null;
  }

  // ───────────────────────────── for the things it draws ─────────────────────────────

  add(item: Item): void {
    this.items.push(item);
    this.sort();
    this.wake();
  }

  drop(item: Item): void {
    const at = this.items.indexOf(item);
    if (at >= 0) this.items.splice(at, 1);
    this.handles.delete(item);
    this.redraw = true;
    this.wake();
  }

  own(handle: Handle): void {
    this.handles.add(handle);
  }

  disown(handle: Handle): void {
    this.handles.delete(handle);
  }

  /** Whether anything drawn cares where the pointer is: if not, a moving pointer costs nothing. */
  private heard(): boolean {
    for (let i = 0; i < this.items.length; i += 1) if (this.items[i]?.hears) return true;
    return false;
  }

  sort(): void {
    this.items.sort((a, b) => a.z - b.z); // stable: equal z keeps the order of making
    this.redraw = true;
  }

  claim(n: number): number {
    const got = Math.max(0, Math.min(n, this.max - this.held));
    this.held += got;
    return got;
  }

  unclaim(n: number): void {
    this.held = Math.max(0, this.held - n);
  }

  after(fn: () => void): void {
    this.afters.push(fn);
    this.wake();
  }

  /** Run the loop (it stops by itself when nothing moves). */
  wake(): void {
    if (this.raf || document.hidden) return;
    if (this.last === 0) this.woke = performance.now();
    this.raf = requestAnimationFrame(this.tick);
  }

  // ───────────────────────────── the loop ─────────────────────────────

  private make(): HTMLCanvasElement {
    // No layout canvas on this page: one of our own, laid out as the layout's is.
    const canvas = document.createElement('canvas');
    canvas.id = 'dotfield';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.cssText =
      'position:fixed;inset:0;width:100%;height:100%;max-width:none;pointer-events:none;z-index:var(--z-dots,100);view-transition-name:dotfield';
    document.body.append(canvas);
    return canvas;
  }

  private measure(): void {
    this.resized = false;
    this.w = this.canvas.clientWidth || innerWidth;
    this.h = this.canvas.clientHeight || innerHeight;
    this.r.resize(this.w, this.h, Math.min(devicePixelRatio || 1, 2));
    // --dot may be a calc() or a clamp(): let the browser work it out on a real element
    const probe = document.createElement('i');
    probe.style.cssText = 'position:absolute;visibility:hidden;width:var(--dot,3px)';
    document.body.append(probe);
    this.pitch = probe.getBoundingClientRect().width || 3;
    probe.remove();
    for (let i = 0; i < this.items.length; i += 1) this.items[i]?.resize?.();
    this.redraw = true;
  }

  private readonly tick = (now: number): void => {
    this.raf = 0;
    const began = performance.now();
    // asleep until now: the clock starts at the call that woke the field, a frame ago at most
    const fresh = this.last === 0 || now - this.last > 250;
    const dt = fresh ? Math.min(0.017, Math.max(0, (now - this.woke) / 1000)) : (now - this.last) / 1000;
    this.last = now;
    if (this.resized) this.measure();
    this.time += dt;
    this.acc += dt;
    let steps = Math.floor(this.acc / STEP);
    this.acc -= steps * STEP;
    if (steps > 6) steps = 6; // a long frame is not made up for: the motion slows instead of jumping

    let awake = fresh;
    let changed = this.redraw;
    for (let i = 0; i < this.items.length; i += 1) {
      const state = this.items[i]?.update(dt, steps) ?? 0;
      if (state & 1) awake = true;
      if (state & 2) changed = true;
    }
    if (changed && this.r.ready) {
      let o = 0;
      for (let i = 0; i < this.items.length; i += 1) o = this.items[i]?.write(this.data, this.colors, o, this.acc) ?? o;
      this.drawn = o / STRIDE;
      // an empty canvas is taken out of the page's compositing altogether
      const show = this.drawn > 0;
      if (show !== this.shown) {
        this.shown = show;
        this.canvas.style.visibility = show ? '' : 'hidden';
      }
      this.r.draw(this.data, this.drawn);
      this.redraw = false;
    }
    this.pointer.moved = false;
    if (this.afters.length) {
      const run = this.afters.splice(0);
      for (const fn of run) fn();
      awake = true;
    }
    if (!fresh) {
      const at = this.frames % SAMPLES;
      this.gaps[at] = dt * 1000;
      this.works[at] = performance.now() - began;
      this.frames += 1;
    }
    if (awake) this.wake();
    else this.last = 0;
  };
}

