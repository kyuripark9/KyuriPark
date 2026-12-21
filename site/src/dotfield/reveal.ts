// A picture as halftone dots that resolve into the real <img>. The <img> stays the real,
// accessible element throughout: the field only hides it (opacity) while its dots stand in for
// it, and lets it fade back as they shrink. Cheap enough for a grid of thumbnails: the picture is
// read once at a few dozen pixels across, and the dots come out of the field's shared budget.

import type { Field } from './field';
import { frameOf } from './maps';
import { Sprite } from './sprite';
import type { DotMap, RevealOptions } from './types';

let pad: CanvasRenderingContext2D | null | undefined; // one small canvas reads every picture
const seen = new WeakMap<Element, () => void>();
let watcher: IntersectionObserver | undefined;

function watch(el: Element, then: () => void): void {
  watcher ??= new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const run = seen.get(entry.target);
        seen.delete(entry.target);
        watcher?.unobserve(entry.target);
        run?.();
      }
    },
    { threshold: 0.2 },
  );
  seen.set(el, then);
  watcher.observe(el);
}

/** The part of the picture's own pixels that its box shows (object-fit: cover crops it). */
function shownPart(img: HTMLImageElement, width: number, height: number): [number, number, number, number] {
  const nw = img.naturalWidth;
  const nh = img.naturalHeight;
  const style = getComputedStyle(img);
  if (style.objectFit !== 'cover') return [0, 0, nw, nh];
  const scale = Math.max(width / nw, height / nh);
  const sw = width / scale;
  const sh = height / scale;
  const [px, py] = style.objectPosition.split(' ').map((part) => (part.endsWith('%') ? parseFloat(part) / 100 : 0.5));
  return [(nw - sw) * (px ?? 0.5), (nh - sh) * (py ?? 0.5), sw, sh];
}

export class Reveal {
  persist = false;
  released = false;
  /** True once the picture is showing as itself. */
  resolved = false;

  private readonly field: Field;
  private readonly img: HTMLImageElement;
  private readonly o: RevealOptions;
  private sprite: Sprite | null = null;
  private sample: Promise<{ map: DotMap; tones: Float32Array | null; pitch: number } | null> | null = null;
  private sampledAt = '';
  private run = 0;

  constructor(field: Field, img: HTMLImageElement, options: RevealOptions = {}) {
    this.field = field;
    this.img = img;
    this.o = options;
    field.own(this);
    const when = options.when ?? 'visible';
    if (field.reduced) {
      this.resolved = true; // still frames: the picture is simply there
      return;
    }
    if (when === 'now') {
      void this.play();
    } else if (when === 'visible') {
      const box = img.getBoundingClientRect();
      const inView = box.bottom > 0 && box.top < field.h && box.right > 0 && box.left < field.w;
      if (inView && img.complete) {
        this.resolved = true; // already seen as it is: taking it away now would be a flash
        return;
      }
      this.hide();
      watch(img, () => void this.play());
    }
  }

  /** Dots in, then the picture. */
  async play(): Promise<void> {
    await this.halftone();
    await this.resolve();
  }

  /** The picture gives way to its dots. */
  async halftone(): Promise<void> {
    if (this.released || this.field.reduced) return;
    const run = (this.run += 1);
    const img = this.img;
    if (!img.complete) {
      this.hide();
      await new Promise<void>((done) => {
        img.addEventListener('load', () => done(), { once: true });
        img.addEventListener('error', () => done(), { once: true });
      });
    }
    const got = await this.read();
    if (this.released || run !== this.run) return;
    if (!got) {
      this.show(0);
      return;
    }
    const [msIn] = this.o.duration ?? [360, 520];
    this.resolved = false;
    this.sprite?.release();
    const tone = this.o.color === 'own' || this.o.color === 'ink' ? undefined : this.o.color;
    const sprite = new Sprite(this.field, got.map, {
      at: img,
      pitch: got.pitch,
      z: this.o.z ?? 0,
      persist: true, // this handle answers for it
      enter: 'grow',
      duration: msIn,
      stagger: 0.55,
      order: this.o.order ?? 'random',
      stiffness: 380,
      ...(tone !== undefined ? { color: tone } : {}),
    });
    if (got.tones) sprite.paint(got.tones);
    this.sprite = sprite;
    this.field.add(sprite);
    // the picture leaves as its dots arrive
    img.style.transition = `opacity ${Math.round(msIn * 0.6)}ms linear`;
    img.style.opacity = '0';
    await sprite.entered;
  }

  /** The dots shrink away as the picture shows. */
  async resolve(): Promise<void> {
    if (this.released) return;
    const run = (this.run += 1);
    const sprite = this.sprite;
    const [, msOut] = this.o.duration ?? [360, 520];
    this.show(sprite ? msOut : 0);
    if (!sprite) return;
    await sprite.morph(null, { duration: msOut, stagger: 0.55, order: this.o.order ?? 'random' });
    if (run !== this.run) return;
    sprite.release();
    if (this.sprite === sprite) this.sprite = null;
    this.tidy();
  }

  /** Scrub it: 0 is all dots, 1 is the picture. The dots must be in already (halftone()). */
  progress(t: number): void {
    const p = Math.min(1, Math.max(0, t));
    this.img.style.transition = 'none';
    this.img.style.opacity = String(p);
    this.sprite?.set({ alpha: 1 - p });
  }

  release(): void {
    if (this.released) return;
    this.released = true;
    this.run += 1;
    seen.delete(this.img);
    watcher?.unobserve(this.img);
    this.sprite?.release();
    this.sprite = null;
    this.tidy();
    this.field.disown(this);
  }

  private hide(): void {
    this.img.style.transition = 'none';
    this.img.style.opacity = '0';
  }

  private show(ms: number): void {
    const img = this.img;
    this.resolved = true;
    if (ms <= 0) {
      this.tidy();
      return;
    }
    img.style.transition = `opacity ${ms}ms var(--ease, ease-out)`;
    img.style.opacity = '1';
  }

  /** Leave the <img> as the page's stylesheet has it. */
  private tidy(): void {
    this.img.style.removeProperty('opacity');
    this.img.style.removeProperty('transition');
  }

  /** The picture read as a grid of dots, at the coarsest whole multiple of the pitch that the budget allows. */
  private read(): Promise<{ map: DotMap; tones: Float32Array | null; pitch: number } | null> {
    const field = this.field;
    const img = this.img;
    const box = img.getBoundingClientRect();
    const key = `${Math.round(box.width)}x${Math.round(box.height)}:${img.currentSrc}`;
    if (this.sample && key === this.sampledAt) return this.sample;
    this.sampledAt = key;
    this.sample = (async () => {
      const budget = Math.min(this.o.max ?? 480, field.max - field.held);
      if (budget < 80 || box.width < 8 || box.height < 8 || !img.naturalWidth) return null;
      const times = Math.max(2, Math.ceil(Math.sqrt((box.width * box.height) / budget) / field.pitch));
      const pitch = times * field.pitch;
      const cols = Math.max(1, Math.floor(box.width / pitch));
      const rows = Math.max(1, Math.floor(box.height / pitch));
      // the grid sits in the middle of the box: read the part of the picture under it
      const [sx, sy, sw, sh] = shownPart(img, box.width, box.height);
      const fx = (cols * pitch) / box.width;
      const fy = (rows * pitch) / box.height;
      const part = [sx + (sw * (1 - fx)) / 2, sy + (sh * (1 - fy)) / 2, sw * fx, sh * fy] as const;
      if (pad === undefined) {
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 96;
        pad = canvas.getContext('2d', { willReadFrequently: true });
      }
      if (!pad || cols > 96 || rows > 96) return null;
      let pixels: Uint8ClampedArray;
      try {
        // decoded and scaled off the main thread where the browser can
        const bitmap = await createImageBitmap(img, ...part, { resizeWidth: cols, resizeHeight: rows, resizeQuality: 'medium' }).catch(() => null);
        pad.clearRect(0, 0, cols, rows);
        if (bitmap) {
          pad.drawImage(bitmap, 0, 0);
          bitmap.close();
        } else {
          pad.drawImage(img, ...part, 0, 0, cols, rows);
        }
        pixels = pad.getImageData(0, 0, cols, rows).data;
      } catch {
        return null; // a picture from another origin cannot be read: it will simply show
      }
      const dark = (this.o.ground ?? 'paper') === 'dark';
      const own = this.o.color === 'own';
      const frame = frameOf(cols * rows);
      const tones = own ? new Float32Array(cols * rows * 4) : null;
      let n = 0;
      for (let i = 0; i < cols * rows; i += 1) {
        const r = pixels[i * 4] / 255;
        const g = pixels[i * 4 + 1] / 255;
        const b = pixels[i * 4 + 2] / 255;
        const light = 0.2126 * r + 0.7152 * g + 0.0722 * b;
        // in the picture's own colours every cell has a dot; in ink, a dot's size is its darkness
        const cover = (pixels[i * 4 + 3] / 255) * (own ? 0.55 + 0.45 * (dark ? light : 1 - light) : dark ? light : 1 - light);
        const size = Math.sqrt(cover);
        if (size < 0.16) continue;
        frame.col[n] = i % cols;
        frame.row[n] = Math.floor(i / cols);
        frame.size[n] = size;
        frame.at[n] = i;
        tones?.set([r, g, b, 1], n * 4);
        n += 1;
      }
      frame.n = n;
      if (!n) return null;
      const map: DotMap = { cols, rows, dot: 0.94, fps: 12, pal: [null], frames: [frame], w: cols, h: rows };
      return { map, tones, pitch };
    })();
    return this.sample;
  }
}
