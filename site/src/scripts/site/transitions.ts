// How one page becomes the next. Astro's ClientRouter does the navigation (the fetch, the swap, the
// history, the scroll, the announcement); this decides how it looks, by where the visitor is going:
//
//   morph     inside Work, when a work's picture is in view on both pages (Home's plate or a Next
//             plate, and the case study's stage): that frame travels from one to the other and
//             the rest crossfades. Back does it the other way.
//   curtain   between sections (Work, Archive, About, anything else), and from the phone's menu:
//             the arriving page opens from the press as a widening circle over the page being
//             left, with the dot band (curtain.ts) on its edge. Nothing covers the window.
//   fade      everything else, and a curtain whose engine is not in memory yet: a short crossfade.
//
// The kind is written on <html data-nav> for as long as the transition runs; the timings are in
// components.css. With reduced motion, or in a browser without view transitions, nothing here
// runs: the pages simply swap.
//
// The frames carry "view-transition-name: plate-<slug>" inline (Plate, Next and Hero write it).
// Left as they are, every plate on Home would be its own layer in every transition, and a case
// study's Next plate would fly off to the bottom of the page. So for each navigation the names
// are taken off, the one frame that travels is named "morph" on both pages, and afterwards the
// names are put back as they were written.
import type { TransitionBeforePreparationEvent, TransitionBeforeSwapEvent } from 'astro:transitions/client';
import { finePointer, reducedMotion, saveData } from '../lifecycle';
import { clearCurtain, curtainReady, curtainUp, sweep, warm, type Point } from './curtain';

type Kind = 'morph' | 'curtain' | 'fade';

interface Nav {
  kind: Kind;
  /** The work whose picture travels. */
  slug?: string;
  /** That picture's frame on the page being left, and on the page arriving. */
  frame?: HTMLElement;
  target?: HTMLElement;
  /** Where the curtain opens from. */
  from?: Point;
  transition?: ViewTransition;
  /** Puts back the names this navigation took off. */
  undo: (() => void)[];
}

const NAME = 'view-transition-name';
/** The longest a click waits for the arriving picture to be decoded before the morph is given up. */
const DECODE = 280;
/** ms for the curtain's band to cross the window. */
const SWEEP = 420;

const root = document.documentElement;
let nav: Nav | undefined;
/** Decoded copies of arriving pictures, held until their page has them. */
const kept: Element[] = [];
const primed = new Set<string>();
let press = { x: 0, y: 0, at: -1e9 };

const wait = (ms: number): Promise<false> => new Promise((resolve) => setTimeout(() => resolve(false), ms));
const slugOf = (url: URL): string | undefined => /^\/work\/([^/]+)\/$/.exec(url.pathname)?.[1];
/** Home and the case studies are one section, Work; every other page is its own. */
const section = (url: URL): string => (url.pathname === '/' || slugOf(url) ? 'work' : url.pathname);

const frames = (doc: Document): HTMLElement[] =>
  [...doc.querySelectorAll<HTMLElement>(`[style*="${NAME}"]`)].filter((el) =>
    el.style.getPropertyValue(NAME).startsWith('plate-'),
  );
const frameOf = (doc: Document, slug?: string): HTMLElement | undefined =>
  slug ? frames(doc).find((el) => el.style.getPropertyValue(NAME) === `plate-${slug}`) : undefined;

/** Name `chosen` for the morph and take every other frame's name away. Returns the way back. */
function claim(doc: Document, chosen?: HTMLElement): () => void {
  const was = frames(doc).map((el) => [el, el.style.getPropertyValue(NAME)] as const);
  for (const [el] of was) el.style.setProperty(NAME, el === chosen ? 'morph' : 'none');
  return () => {
    for (const [el, own] of was) el.style.setProperty(NAME, own);
  };
}

/** Enough of it shows, under the header, to be worth travelling to or from. */
function inView(el: Element): boolean {
  const box = el.getBoundingClientRect();
  return box.width > 0 && Math.min(box.bottom, innerHeight) - Math.max(box.top, 56) >= Math.min(96, box.height);
}

/**
 * Load and decode a frame's pictures in copies of their own, off the page, so that the page that
 * arrives has them in its first frame. `frame` may belong to a document that is not shown yet.
 */
async function decode(frame: Element): Promise<true> {
  const jobs: Promise<unknown>[] = [];
  for (const img of frame.querySelectorAll('img')) {
    const copy = document.importNode(img.closest('picture') ?? img, true);
    const twin = copy instanceof HTMLImageElement ? copy : copy.querySelector('img');
    if (!twin) continue;
    twin.loading = 'eager';
    kept.push(copy);
    jobs.push(twin.decode().catch(() => {})); // a picture that fails is no reason to wait
  }
  await Promise.all(jobs);
  return true;
}

/** A pointer or the keyboard is on a work's link: have its stage picture ready before the click. */
function prime(event: Event): void {
  const link = event.target instanceof Element ? event.target.closest('a') : null;
  if (!link || link.origin !== location.origin || primed.has(link.pathname)) return;
  const slug = slugOf(new URL(link.href));
  // Not on touch, where the tap's own fetch is already on its way; not where data is to be saved.
  if (!slug || link.pathname === location.pathname || !finePointer() || saveData() || reducedMotion()) return;
  primed.add(link.pathname);
  fetch(link.href)
    .then((response) => (response.ok ? response.text() : ''))
    .then((html) => {
      const stage = html && frameOf(new DOMParser().parseFromString(html, 'text/html'), slug);
      if (stage) void decode(stage);
    })
    .catch(() => primed.delete(link.pathname));
}

/** Cut a transition short: it jumps to its end. (Its `ready` promise rejects, by design: nobody is waiting.) */
function skip(transition?: ViewTransition): void {
  transition?.ready.catch(() => {});
  transition?.skipTransition();
}

/** End what this module has under way: names back, the mark off <html>, a running transition cut short. */
function settle(): void {
  const was = nav;
  if (!was) return;
  nav = undefined;
  skip(was.transition); // a second click: the first transition jumps to its end
  for (const undo of was.undo.splice(0)) undo();
  root.removeAttribute('data-nav');
  kept.length = 0;
}

/** The curtain opens where the visitor pressed; with Back and Forward, from that side. */
function origin(event: TransitionBeforePreparationEvent): Point {
  if (event.navigationType === 'traverse') return { x: event.direction === 'back' ? 0 : innerWidth, y: innerHeight / 2 };
  if (performance.now() - press.at < 1500) return { x: press.x, y: press.y };
  const box = event.sourceElement?.getBoundingClientRect();
  return box ? { x: box.left + box.width / 2, y: box.top + box.height / 2 } : { x: innerWidth / 2, y: innerHeight };
}

function plan(event: TransitionBeforePreparationEvent): Nav {
  const here: Nav = { kind: 'fade', undo: [] };
  const { from, to } = event;
  if (curtainUp() || event.sourceElement?.closest('#menu') || section(from) !== section(to)) {
    here.from = origin(event);
    // Not over the intro, which has the window to itself; with no engine yet, the fade (and the
    // engine is fetched for the next time).
    if (root.dataset.intro !== 'playing' && curtainReady()) here.kind = 'curtain';
    else warm();
    return here;
  }
  // Inside Work. Forward: the picture of the work being opened, if this page shows it. Otherwise
  // (Back, the logo, All work): the picture of the work being left.
  const going = slugOf(to);
  const slug = frameOf(document, going) ? going : slugOf(from);
  const frame = frameOf(document, slug);
  if (slug && frame && inView(frame)) Object.assign(here, { kind: 'morph', slug, frame });
  return here;
}

if ('startViewTransition' in document) {
  document.addEventListener('astro:before-preparation', (e) => {
    const event = e as TransitionBeforePreparationEvent;
    settle();
    if (reducedMotion()) return;
    const here = plan(event);
    here.undo.push(claim(document, here.frame));
    root.dataset.nav = here.kind;
    nav = here;

    const load = event.loader;
    event.loader = async () => {
      await load();
      if (nav !== here) return; // a newer navigation has taken over
      if (event.defaultPrevented || event.signal.aborted) {
        // The router gave up (the browser loads the page itself, or nothing does).
        settle();
        return;
      }
      if (here.kind === 'morph') {
        // The morph needs the arriving picture: decoded already when the pointer rested on the
        // plate first. Too slow (a cold cache on a slow line), and the pages crossfade instead.
        const stage = frameOf(event.newDocument, here.slug);
        const ready = stage ? await Promise.race([decode(stage), wait(DECODE)]) : false;
        if (nav !== here) return;
        if (!ready) {
          here.kind = 'fade';
          here.frame?.style.setProperty(NAME, 'none');
          root.dataset.nav = 'fade';
        }
      }
    };
  });

  document.addEventListener('astro:before-swap', (e) => {
    const event = e as TransitionBeforeSwapEvent;
    const here = nav;
    if (!here) return;
    const doc = event.newDocument;
    // <html>'s attributes are replaced with the arriving page's: it carries the mark from the start.
    doc.documentElement.dataset.nav = here.kind;
    here.target = here.kind === 'morph' ? frameOf(doc, here.slug) : undefined;
    // In the page's first frame, not a frame or two later: a plate's picture is lazy otherwise.
    for (const img of here.target?.querySelectorAll('img') ?? []) {
      img.loading = 'eager';
      img.decoding = 'sync';
    }
    here.undo.push(claim(doc, here.target));
    here.transition = event.viewTransition;
    // The arriving page opens from the press, the band on its edge. Should the curtain not run
    // after all, the CSS crossfade does.
    if (here.kind === 'curtain') {
      const from = here.from ?? { x: innerWidth / 2, y: innerHeight };
      event.viewTransition.ready.then(
        () => {
          if (nav === here && !sweep(root, from, { duration: SWEEP, pseudoElement: '::view-transition-new(root)' })) root.dataset.nav = 'fade';
        },
        () => {},
      );
    }
    const done = (): void => {
      if (here.kind === 'curtain') clearCurtain();
      if (nav === here) {
        here.transition = undefined;
        settle();
      }
    };
    event.viewTransition.finished.then(done, done);
  });

  document.addEventListener('astro:after-swap', () => {
    const here = nav;
    if (!here) return;
    // The arriving page is laid out and scrolled to its place: a frame out of view stays put.
    if (here.target && !inView(here.target)) here.target.style.setProperty(NAME, 'none');
  });

  // A press during a transition. While one runs, the browser shows pictures of the two pages and
  // the page itself cannot be hit: every press lands on <html>. So the press ends the transition
  // there and then, and its click is handed to what lies under it on the page that has arrived.
  let cut = false;
  document.addEventListener(
    'pointerdown',
    (event) => {
      press = { x: event.clientX, y: event.clientY, at: performance.now() };
      cut = event.target === root && nav?.transition !== undefined;
      if (cut) skip(nav?.transition);
    },
    { capture: true, passive: true },
  );
  document.addEventListener(
    'click',
    (event) => {
      if (!cut) return;
      cut = false;
      if (event.target !== root || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const { clientX, clientY } = event;
      const pass = (again: boolean): void => {
        const under = document.elementFromPoint(clientX, clientY);
        if (under && under !== root) {
          under.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, composed: true, clientX, clientY, view: window }));
        } else if (again) requestAnimationFrame(() => pass(false)); // the pictures are still coming down
      };
      pass(true);
    },
    true,
  );
  document.addEventListener('pointerover', prime, { passive: true });
  document.addEventListener('focusin', prime);

  // The engine for the curtain: fetched when the page has loaded and the browser is idle, and not
  // while the intro plays. A click before it has arrived gets the fade.
  const idle = (): void => {
    if (root.dataset.intro === 'playing') {
      document.addEventListener('intro:done', idle, { once: true });
    } else if ('requestIdleCallback' in window) {
      requestIdleCallback(warm, { timeout: 3000 });
    } else {
      setTimeout(warm, 600);
    }
  };
  if (document.readyState === 'complete') idle();
  else addEventListener('load', idle, { once: true });
}
