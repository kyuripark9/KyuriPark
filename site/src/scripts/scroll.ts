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
//     it stops for as long as the lock holds;
//   - anything that scrolls by itself (a dialog, a list with its own overflow), and anything
//     marked data-lenis-prevent: the wheel is theirs;
//   - iframes (the prototypes): a wheel inside one never reaches this window;
//   - the opening, which takes the first wheel for itself;
//   - the keyboard, find-in-page and the scrollbar: those are the browser's, and Lenis follows.
import type Lenis from 'lenis';
import { finePointer, onPage, reducedMotion, saveData } from './lifecycle';

const root = document.documentElement;
let lenis: Lenis | undefined;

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
    if (signal.aborted || lenis || !finePointer() || reducedMotion() || saveData()) return;
    void import('lenis').then(({ default: Smooth }) => {
      if (signal.aborted || lenis || !finePointer() || reducedMotion() || saveData()) return;
      lenis = new Smooth({
        autoRaf: true, // its frames run only while the page is moving
        lerp: 0.2, // quick to answer the wheel: it settles in about a third of a second
        autoToggle: true, // stops while <html> is overflow hidden, starts again after
        allowNestedScroll: true,
        virtualScroll: () => !root.classList.contains('opening-on') && !locked(),
      });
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
        if (finePointer() && !reducedMotion()) begin();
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
