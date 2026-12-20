// The footer's Rive scene, kkachibap (site/rive/kkachibap), wired:
//
//   import { mountKkachibap } from '@/scripts/rive/kkachibap';
//
//   onPage(() => {
//     const box = document.querySelector<HTMLElement>('.ft-scene');
//     if (box) mountKkachibap(box);
//   });
//
// host is the box that holds the still: site/rive/kkachibap/still.svg inline (viewBox
// "0 11 40 26", 240 x 156 CSS px at 6 px a dot), standing at the box's bottom right. The canvas
// is the whole artboard, 336 x 246 CSS px: it reaches 84 px to the left of the still, 84 px
// above it, 12 px to its right and 6 px below, so no ancestor may clip (overflow: hidden).
//
//   hover     the magpie comes and sits while a mouse or pen is over `area` (the <footer>), or
//             the keyboard's focus is inside it; on a device that cannot hover, while the scene
//             is on screen, so the bird is already there when the email is tapped. It leaves
//             0.7 s after.
//   press     pointer down on the box: the bird hops and the persimmon is tugged.
//   copied    the page's 'email-copied' event (src/scripts/site/footer.ts): the magpie pecks and
//             the persimmon pops. With no bird there, it flies in first (the strike is 1.2 s
//             after the copy); a copy during a peck is dropped.
//   ink       the ink dots' colour is the host's text colour, as in mark.ts.
//   ripeness  not set here: 0.5, the persimmon's own orange, which is the still's.
//             handle.setNumber('ripeness', 0 to 1) goes from green-gold to ripe red.
//
// The runtime is held back as in mark.ts: 4 s after the window's load event or the visitor's
// first sign of intent (the pointer over the footer counts), and then only once the box is
// within 200 px of the viewport.

import { mountRive, type RiveHandle, type RiveOptions } from './index';

/**
 * The scene's file; the still's rectangle on its artboard (560 x 410 units, 10 units a dot); and
 * the diameter of its dots, in artboard units (for the loader's sampling).
 */
export const KKACHIBAP = { src: '/rive/kkachibap.riv', box: [140, 140, 400, 260], dot: 8.8 } as const;

export interface KkachibapOptions {
  /** The element whose hover and focus bring the magpie. Default: the host's <footer>, or the host. */
  area?: Element | null;
  /** Another file (the lab's). Default KKACHIBAP.src. */
  src?: string;
  /** See RiveOptions.wait. Default 4000. */
  wait?: RiveOptions['wait'];
}

export interface KkachibapHandle extends RiveHandle {
  /** Read the host's text colour again and give it to the scene. */
  ink(): void;
}

const mountedScenes = new WeakMap<HTMLElement, KkachibapHandle>();

export function mountKkachibap(host: HTMLElement, options: KkachibapOptions = {}): KkachibapHandle {
  const known = mountedScenes.get(host);
  if (known && known.state !== 'destroyed' && known.state !== 'failed') {
    known.ink();
    return known;
  }
  known?.destroy(); // a failed one: unwire it, and try again
  const area = options.area ?? host.closest('footer') ?? host;
  const scene = mountRive(host, { src: options.src ?? KKACHIBAP.src, box: KKACHIBAP.box, dot: KKACHIBAP.dot, wait: options.wait ?? 4000, intent: area });
  const ink = (): void => scene.setColor('ink', getComputedStyle(host).color);
  if (scene.state === 'off') return Object.assign(Object.create(scene) as RiveHandle, { ink });

  const stop = new AbortController();
  const on = { signal: stop.signal };
  let over = false;
  let focused = false;
  let shown = false; // on screen, on a device that cannot hover
  const hover = (): void => scene.setBoolean('hover', over || focused || shown);
  area.addEventListener('pointerenter', (event) => (((over = (event as PointerEvent).pointerType !== 'touch'), hover())), on);
  area.addEventListener('pointerleave', () => ((over = false), hover()), on);
  // The keyboard's focus is its hover. A click also focuses what it clicks (the address): that
  // is not counted, or the magpie would stay for as long as the address kept the focus.
  area.addEventListener('focusin', (event) => ((focused = (event.target as Element).matches(':focus-visible')), hover()), on);
  area.addEventListener('focusout', (event) => ((focused = focused && area.contains((event as FocusEvent).relatedTarget as Node | null)), hover()), on);
  host.addEventListener('pointerdown', (event) => event.button === 0 && scene.fire('press'), on);
  document.addEventListener('email-copied', () => scene.fire('copied'), on);
  host.addEventListener('transitionend', (event) => event.propertyName === 'color' && ink(), on);
  // A host kept across pages may stand on another ground on the next one: as soon as the new
  // page is in place, and again when it has settled.
  document.addEventListener('astro:after-swap', ink, on);
  document.addEventListener('astro:page-load', ink, on);
  document.addEventListener('astro:before-swap', () => !host.closest('[data-astro-transition-persist]') && stop.abort(), on);

  // No hover (a phone): the magpie is there while half of the box is on screen.
  if (matchMedia('(hover: none)').matches) {
    const watcher = new IntersectionObserver((entries) => ((shown = entries.some((entry) => entry.isIntersecting)), hover()), { threshold: 0.5 });
    watcher.observe(host);
    stop.signal.addEventListener('abort', () => watcher.disconnect());
  }
  ink();

  const handle: KkachibapHandle = {
    setBoolean: (name, value) => scene.setBoolean(name, value),
    setNumber: (name, value) => scene.setNumber(name, value),
    setColor: (name, value) => scene.setColor(name, value),
    fire: (name) => scene.fire(name),
    destroy() {
      stop.abort();
      scene.destroy();
      if (mountedScenes.get(host) === handle) mountedScenes.delete(host);
    },
    ink,
    ready: scene.ready,
    get state() {
      return scene.state;
    },
  };
  mountedScenes.set(host, handle);
  return handle;
}
