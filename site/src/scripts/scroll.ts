// Smooth scrolling, on a desktop only: Lenis eases the wheel, on a fine pointer, when motion is
// not reduced, and not under Save-Data (6.9 KB nobody asked for). It moves the page's own scroll position, so position: sticky, IntersectionObserver
// and anything that reads scrollY see nothing new. A phone never loads it.
//
// It is fetched after the first paint, when the browser is idle, and lives for one page: it is
// made on the page's arrival and destroyed as the page leaves, so the ClientRouter's own scrolling
// (to the top, to an anchor, back to where the visitor was) happens with no Lenis there to argue.
//
// What it keeps out of:
//   - a locked page (the lightbox: overflow hidden on <html> or <body>);
//     it takes no wheel for as long as the lock holds;
//   - anything that scrolls by itself (a dialog, a list with its own overflow), and anything
//     marked data-lenis-prevent: the wheel is theirs;
//   - iframes (the prototypes): a wheel inside one never reaches this window;
//   - the opening, which takes the first wheel for itself;
//   - Safari: it draws what a script moves 60 times a second and its own scrolling as often as the
//     screen can, 120 on a MacBook Pro, so Lenis made it coarser there, not smoother;
//   - the keyboard, find-in-page and the scrollbar: those are the browser's, and Lenis follows.
import type Lenis from 'lenis';
import { finePointer, onPage, reducedMotion, saveData } from './lifecycle';

const root = document.documentElement;
let lenis: Lenis | undefined;

/** Where Lenis scrolls: a mouse or a trackpad, motion not reduced, no Save-Data, and not Safari. */
const eases = (): boolean => finePointer() && !reducedMotion() && !saveData() && !navigator.vendor.startsWith('Apple');

/** The page is held still by something over it. */
const locked = (): boolean =>
  [root, document.body].some((el) => /hidden|clip/.test(getComputedStyle(el).overflowY));

onPage(() => {
  const stop = new AbortController();
  const { signal } = stop;
  let asked = false;

  const end = (): void => {
    lenis?.destroy();
    lenis = undefined;
  };
  const begin = (): void => {
    if (signal.aborted || lenis || !eases()) return;
    void import('lenis').then(({ default: Smooth }) => {
      if (signal.aborted || lenis || !eases()) return;
      lenis = new Smooth({
        autoRaf: true, // its frames run only while the page is moving
        lerp: 0.2, // quick to answer the wheel: it settles in about a third of a second
        // No autoToggle: made while the opening holds the page, it stopped and never started again.
        allowNestedScroll: true,
        virtualScroll: () => !locked(),
      });
      // In the frame it moves the page; the browser's own "scroll" comes in the next (header.ts).
      lenis.on('scroll', () => dispatchEvent(new Event('glide')));
    });
  };
  // After the first paint, when the browser has nothing else to do. Later pages have the module
  // in memory already and start at once.
  const first = (): void => {
    if (asked) return;
    asked = true;
    if ('requestIdleCallback' in window) requestIdleCallback(begin, { timeout: 2000 });
    else setTimeout(begin, 300);
  };
  if (document.readyState === 'complete') first();
  else addEventListener('load', first, { once: true, signal });

  // The visitor's settings can change while the page is open: a mouse plugged in, motion reduced.
  for (const media of ['(prefers-reduced-motion: reduce)', '(hover: hover) and (pointer: fine)']) {
    matchMedia(media).addEventListener(
      'change',
      () => {
        if (eases()) begin();
        else end();
      },
      { signal },
    );
  }
  // A key that scrolls belongs to the browser. If the wheel's glide is still running, it ends
  // here, or it would carry the page back to where the wheel was taking it.
  addEventListener('keydown', () => lenis?.isScrolling === 'smooth' && lenis.reset(), { capture: true, signal });

  return () => {
    stop.abort();
    end();
  };
});
