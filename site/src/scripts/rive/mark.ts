// The header logo as its Rive scene, magpie-mark (site/rive/magpie-mark), wired:
//
//   import { mountMark } from '@/scripts/rive/mark';
//
//   onPage(() => {
//     const link = document.querySelector<HTMLElement>('.hd-logo');
//     if (link) mountMark(link);
//   });
//
// The site does not import this file in a page's first load: Header.astro's script asks for it
// when the window has loaded (./later.ts), and the loader then keeps the runtime back as below.
//
// link is the logo's <a>. The scene's host is the element inside it that holds the still, the
// logo's inline <svg> (viewBox "0 1 20 9", overflow visible): by default the svg's parent.
//
//   hover   a mouse or pen over the link, or keyboard focus on it: a wingbeat, and another every
//           2.1 s while it lasts. A finger does not hover.
//   press   pointer down on the link, or Enter: a hop. Pressed again in the air, it hops again.
//   ink     the dots' colour is the host's text colour: read at mount, after every swap of pages
//           (a kept logo may stand on another ground on the next page: the dots then go over to
//           the new colour in 300 ms, as the header round them cross-fades), and when a
//           transition of the colour ends. handle.ink() reads it again, at once, whenever the
//           page knows it changed.
//   by itself, every 7 to 9.5 s: a tilt of the head or a flick of the tail.
//
// The runtime (about 405 KB gzipped) is not part of the page's first load: nothing is fetched
// until the visitor shows intent (the pointer over the header, a press on it, the focus inside
// it), and never while the intro plays (the loader waits for it). On later pages of the visit it
// is in memory. The header (Header.astro) mounts it only where there is a pointer that hovers:
// on a phone the logo stays the still, and the Dot Field's nod is its motion.
//
// Calling mountMark again for the same link (the site keeps the link across pages with
// transition:persist, and sets it up on every page) returns the same handle and reads the ink
// again: a hop begun by the press that navigates plays on through the navigation. A link that
// is not kept gets a new scene on each page: the loader takes the old one away on
// astro:before-swap.

import { mountRive, type RiveHandle, type RiveOptions } from './index';

/**
 * The scene's file; the still's rectangle on its artboard (220 x 140 units, 10 units a dot); and
 * the diameter of its dots, in artboard units (for the loader's sampling).
 */
export const MARK = { src: '/rive/magpie-mark.riv', box: [10, 30, 200, 90], dot: 8.8 } as const;
/**
 * ms the dots take to go over to another ground's colour when the page under a kept logo is
 * swapped: a page transition's cross-fade (src/scripts/site/transitions.ts, 300 ms on "ease").
 */
const FADE = 300;

/** CSS's "ease", cubic-bezier(0.25, 0.1, 0.25, 1): the curve that cross-fade runs on. */
function ease(x: number): number {
  let t = x;
  for (let i = 0; i < 4; i += 1) t -= (0.75 * t - 0.75 * t * t + t * t * t - x) / (0.75 - 1.5 * t + 3 * t * t);
  return 0.3 * t * (1 - t) * (1 - t) + 3 * t * t * (1 - t) + t * t * t;
}

export interface MarkOptions {
  /** The element that holds the still. Default: the parent of the link's svg. */
  host?: HTMLElement;
  /** Another file (the lab's). Default MARK.src. */
  src?: string;
  /** See RiveOptions.wait. Default 'intent'. */
  wait?: RiveOptions['wait'];
  /** See RiveOptions.intent. Default: the link's <header>, or the link. */
  intent?: Element | null;
}

export interface MarkHandle extends RiveHandle {
  /** Read the host's text colour again and give it to the scene. */
  ink(): void;
}

const marks = new WeakMap<HTMLElement, MarkHandle>();

export function mountMark(link: HTMLElement, options: MarkOptions = {}): MarkHandle {
  const known = marks.get(link);
  if (known && known.state !== 'destroyed' && known.state !== 'failed') {
    known.ink();
    return known;
  }
  known?.destroy(); // a failed one: unwire it, and try again
  const host = options.host ?? link.querySelector('svg')?.parentElement ?? link;
  const scene = mountRive(host, {
    src: options.src ?? MARK.src,
    box: MARK.box,
    dot: MARK.dot,
    wait: options.wait ?? 'intent',
    intent: options.intent === undefined ? (link.closest('header') ?? link) : options.intent,
  });
  let inked = ''; // the colour the dots have, or are on their way to
  let fading = 0; // the animation frame of a fade that is on its way
  const ink = (fade = 0): void => {
    const to = getComputedStyle(host).color;
    if (to === inked && fading) return; // already on its way there
    cancelAnimationFrame(fading);
    fading = 0;
    const from = inked;
    inked = to;
    if (!fade || !from || from === to) return scene.setColor('ink', to);
    const start = performance.now();
    const step = (now: number): void => {
      const done = Math.min(1, Math.max(0, now - start) / fade);
      scene.setColor('ink', done < 1 ? `color-mix(in srgb, ${to} ${(ease(done) * 100).toFixed(1)}%, ${from})` : to);
      fading = done < 1 ? requestAnimationFrame(step) : 0;
    };
    step(start);
  };
  if (scene.state === 'off') return Object.assign(Object.create(scene) as RiveHandle, { ink: () => ink() });

  const stop = new AbortController();
  const on = { signal: stop.signal };
  // The wiring arrives after the page has loaded: the pointer may be on the logo already.
  let over = matchMedia('(hover: hover)').matches && link.matches(':hover');
  let focused = false;
  const hover = (): void => scene.setBoolean('hover', over || focused);
  link.addEventListener('pointerenter', (event) => ((over = event.pointerType !== 'touch'), hover()), on);
  link.addEventListener('pointerleave', () => ((over = false), hover()), on);
  link.addEventListener('focus', () => ((focused = link.matches(':focus-visible')), hover()), on);
  link.addEventListener('blur', () => ((focused = false), hover()), on);
  link.addEventListener('pointerdown', (event) => event.button === 0 && scene.fire('press'), on);
  link.addEventListener('keydown', (event) => event.key === 'Enter' && !event.repeat && scene.fire('press'), on);
  host.addEventListener('transitionend', (event) => event.propertyName === 'color' && ink(), on);
  // A host kept across pages may stand on another ground on the next one: as soon as the new
  // page is in place (the dots go over as the header round them cross-fades), and again when it
  // has settled.
  document.addEventListener('astro:after-swap', () => ink(FADE), on);
  document.addEventListener('astro:page-load', () => ink(FADE), on);
  // The page leaves and the link with it (a link kept across pages stays wired).
  document.addEventListener('astro:before-swap', () => !link.closest('[data-astro-transition-persist]') && stop.abort(), on);
  stop.signal.addEventListener('abort', () => cancelAnimationFrame(fading));
  ink();
  hover();

  const handle: MarkHandle = {
    setBoolean: (name, value) => scene.setBoolean(name, value),
    setNumber: (name, value) => scene.setNumber(name, value),
    setColor: (name, value) => scene.setColor(name, value),
    fire: (name) => scene.fire(name),
    destroy() {
      stop.abort();
      scene.destroy();
      if (marks.get(link) === handle) marks.delete(link);
    },
    ink: () => ink(),
    ready: scene.ready,
    get state() {
      return scene.state;
    },
  };
  marks.set(link, handle);
  return handle;
}
