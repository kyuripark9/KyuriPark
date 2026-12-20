// The header logo as its Rive scene, magpie-mark (site/rive/magpie-mark), wired:
//
//   import { mountMark } from '@/scripts/rive/mark';
//
//   onPage(() => {
//     const link = document.querySelector<HTMLElement>('.hd-logo');
//     if (link) mountMark(link);
//   });
//
// link is the logo's <a>. The scene's host is the element inside it that holds the still, the
// logo's inline <svg> (viewBox "0 1 20 9", overflow visible): by default the svg's parent.
//
//   hover   a mouse or pen over the link, or keyboard focus on it: a wingbeat, and another every
//           2.1 s while it lasts. A finger does not hover.
//   press   pointer down on the link, or Enter: a hop. Pressed again in the air, it hops again.
//   ink     the dots' colour is the host's text colour: read at mount, after every swap of pages
//           (a kept header may stand on another ground on the next page), and when a transition
//           of the colour ends. handle.ink() reads it again whenever the page knows it changed.
//   by itself, every 7 to 9.5 s: a tilt of the head or a flick of the tail.
//
// The runtime (411 KB gzipped) is not part of the page's first load: nothing is fetched until
// 4 s after the window's load event, or until the pointer comes over the header, focus enters
// it, or the visitor presses or types anywhere. On later pages of the visit it is in memory.
//
// Calling mountMark again for the same link (a header kept with transition:persist, set up on
// every page) returns the same handle and reads the ink again. A header that is not kept gets a
// new scene on each page: the loader takes the old one away on astro:before-swap.

import { mountRive, type RiveHandle, type RiveOptions } from './index';

/**
 * The scene's file; the still's rectangle on its artboard (220 x 140 units, 10 units a dot); and
 * the diameter of its dots, in artboard units (for the loader's sampling).
 */
export const MARK = { src: '/rive/magpie-mark.riv', box: [10, 30, 200, 90], dot: 8.8 } as const;

export interface MarkOptions {
  /** The element that holds the still. Default: the parent of the link's svg. */
  host?: HTMLElement;
  /** Another file (the lab's). Default MARK.src. */
  src?: string;
  /** See RiveOptions.wait. Default 4000. */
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
    wait: options.wait ?? 4000,
    intent: options.intent === undefined ? (link.closest('header') ?? link) : options.intent,
  });
  const ink = (): void => scene.setColor('ink', getComputedStyle(host).color);
  if (scene.state === 'off') return Object.assign(Object.create(scene) as RiveHandle, { ink });

  const stop = new AbortController();
  const on = { signal: stop.signal };
  let over = false;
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
  // page is in place, and again when it has settled.
  document.addEventListener('astro:after-swap', ink, on);
  document.addEventListener('astro:page-load', ink, on);
  // The page leaves and the link with it (a link kept across pages stays wired).
  document.addEventListener('astro:before-swap', () => !link.closest('[data-astro-transition-persist]') && stop.abort(), on);
  ink();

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
    ink,
    ready: scene.ready,
    get state() {
      return scene.state;
    },
  };
  marks.set(link, handle);
  return handle;
}
