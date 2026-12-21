// The footer's Rive scene, kkachibap (site/rive/kkachibap), wired:
//
//   import { mountKkachibap } from '@/scripts/rive/kkachibap';
//
//   onPage(() => {
//     const box = document.querySelector<HTMLElement>('.ft-scene');
//     if (box) mountKkachibap(box);
//   });
//
// The site does not import this file in a page's first load: footer.ts asks for it when the
// window has loaded (./later.ts), and the loader then keeps the runtime back as below.
//
// host is the box that holds the still: site/rive/kkachibap/still.svg inline (viewBox
// "0 11 40 26", 240 x 156 CSS px at 6 px a dot), standing at the box's bottom right. The canvas
// is the whole artboard, 336 x 246 CSS px: it reaches 84 px to the left of the still, 84 px
// above it, 12 px to its right and 6 px below, so no ancestor may clip (overflow: hidden).
// Where the scene ever puts ink in that room, measured over every state (the still's top left
// corner is 0, 0): left of the still only between y 0 and 45 (the magpie flies in level, along
// the branch); above it only between x 6 and 216, up to y -72 (it leaves upward, and the wing
// goes up in a peck); 3 px to the right and 2 px under it (the pop's bits).
//
//   hover     the magpie comes and sits while a mouse or pen is over `area` (the <footer>), or
//             the keyboard's focus is inside it; on a device that cannot hover, while the scene
//             is on screen, so the bird is already there when the email is tapped. It leaves
//             0.7 s after.
//   press     pointer down on the box: the bird hops and the persimmon is tugged.
//   copied    the page's 'email-copied' event (src/scripts/site/footer.ts): the magpie pecks and
//             the persimmon pops. With no bird there, it flies in first (the strike is 1.2 s
//             after the copy); a copy during a peck is dropped. A copy that comes while the
//             scene is still on its way (the press that copies is what sends for it) is
//             answered when it arrives, if that is within 4 s.
//   onPeck    called as the beak strikes the persimmon (the pop), 217 ms into every peck: the
//             footer's sound. (Heard through the scene's own trigger "pecked", which the loader
//             watches: a published file's states have no names to ask for.)
//   ink       the ink dots' colour is the host's text colour, as in mark.ts.
//   ripeness  not set here: 0.5, the persimmon's own orange, which is the still's.
//             handle.setNumber('ripeness', 0 to 1) goes from green-gold to ripe red.
//
// The runtime is held back as in mark.ts. With a pointer that hovers: until the visitor shows
// intent (the pointer over the footer, the focus inside it). On a phone, until the box is within
// 200 px of the viewport, which is where the magpie lands by itself.

import { mountRive, type RiveHandle, type RiveOptions } from './index';

/**
 * The scene's file; the still's rectangle on its artboard (560 x 410 units, 10 units a dot); and
 * the diameter of its dots, in artboard units (for the loader's sampling).
 */
export const KKACHIBAP = { src: '/rive/kkachibap.riv', box: [140, 140, 400, 260], dot: 8.8 } as const;
/** ms from the start of the scene's Peck state to the beak in the persimmon (frame 13 of 110, at 60 a second). */
const STRIKE = 217;
/** ms a copy made before the scene was there is still worth a peck. */
const LATE = 4000;

export interface KkachibapOptions {
  /** The element whose hover and focus bring the magpie. Default: the host's <footer>, or the host. */
  area?: Element | null;
  /** Another file (the lab's). Default KKACHIBAP.src. */
  src?: string;
  /** See RiveOptions.wait. Default 'intent' where the pointer hovers, 0 (near the viewport) on a phone. */
  wait?: RiveOptions['wait'];
  /** Called as the beak strikes the persimmon and it pops. */
  onPeck?: () => void;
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
  const stop = new AbortController();
  const { onPeck } = options;
  let pecking = false;
  const scene = mountRive(host, {
    src: options.src ?? KKACHIBAP.src,
    box: KKACHIBAP.box,
    dot: KKACHIBAP.dot,
    wait: options.wait ?? (matchMedia('(hover: hover)').matches ? 'intent' : 0),
    intent: area,
    // The scene fires its own trigger "pecked" as a peck begins and again as it ends, by turns
    // (a peck always plays to its end, and the loader reads the trigger after every advance).
    watch: onPeck && {
      pecked() {
        pecking = !pecking;
        if (pecking) window.setTimeout(() => !stop.signal.aborted && onPeck(), STRIKE);
      },
    },
  });
  const ink = (): void => scene.setColor('ink', getComputedStyle(host).color);
  if (scene.state === 'off') return Object.assign(Object.create(scene) as RiveHandle, { ink });

  const on = { signal: stop.signal };
  // The wiring arrives after the page has loaded: the pointer may be in the footer already.
  let over = matchMedia('(hover: hover)').matches && area.matches(':hover');
  let focused = area.querySelector(':focus-visible') !== null;
  let shown = false; // on screen, on a device that cannot hover
  const hover = (): void => scene.setBoolean('hover', over || focused || shown);
  area.addEventListener('pointerenter', (event) => (((over = (event as PointerEvent).pointerType !== 'touch'), hover())), on);
  area.addEventListener('pointerleave', () => ((over = false), hover()), on);
  // The keyboard's focus is its hover. A click also focuses what it clicks (the address): that
  // is not counted, or the magpie would stay for as long as the address kept the focus.
  area.addEventListener('focusin', (event) => ((focused = (event.target as Element).matches(':focus-visible')), hover()), on);
  area.addEventListener('focusout', (event) => ((focused = focused && area.contains((event as FocusEvent).relatedTarget as Node | null)), hover()), on);
  host.addEventListener('pointerdown', (event) => event.button === 0 && scene.fire('press'), on);
  document.addEventListener(
    'email-copied',
    () => {
      if (scene.state === 'playing') return scene.fire('copied');
      const asked = performance.now();
      void scene.ready.then((playing) => playing && performance.now() - asked < LATE && scene.fire('copied'));
    },
    on,
  );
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
  hover();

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
