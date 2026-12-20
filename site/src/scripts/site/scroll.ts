// Smooth scrolling, on a desktop only: Lenis eases the wheel, on a fine pointer, when motion is
// not reduced, and not under Save-Data (6.9 KB nobody asked for). It moves the page's own scroll position, so position: sticky, IntersectionObserver
// and anything that reads scrollY see nothing new. A phone never loads it.
//
// It is fetched after the first paint, when the browser is idle, and lives for one page: it is
// made on the page's arrival and destroyed as the page leaves, so the ClientRouter's own scrolling
// (to the top, to an anchor, back to where the visitor was) happens with no Lenis there to argue.
//
// What it keeps out of:
//   - a locked page (the phone's menu, the archive viewer: overflow hidden on <html> or <body>);
//     it stops for as long as the lock holds;
//   - anything that scrolls by itself (a dialog, a list with its own overflow), and anything
//     marked data-lenis-prevent: the wheel is theirs;
//   - iframes (the prototypes): a wheel inside one never reaches this window;
//   - the intro, which takes the first wheel for itself;
//   - the keyboard, find-in-page and the scrollbar: those are the browser's, and Lenis follows.
//
//   import { scrollTo } from '@/scripts/site/scroll';
//   scrollTo('#contact');             // an element, a selector or a number of px; eased where Lenis
//   scrollTo(el, { offset: -24 });    // runs, the browser's own smooth scroll elsewhere, and at
//   scrollTo(0, { immediate: true }); // once under reduced motion
import type Lenis from 'lenis';
import { finePointer, onPage, reducedMotion, saveData } from '../lifecycle';

const root = document.documentElement;
let lenis: Lenis | undefined;

/** The page is held still by something over it. */
const locked = (): boolean =>
  [root, document.body].some((el) => /hidden|clip/.test(getComputedStyle(el).overflowY));

/**
 * Scroll the page to an element (or a selector for one), or to a number of px from the top. An
 * element lands under the header, as an anchor does (scroll-padding-top, scroll-margin-top).
 */
export function scrollTo(
  target: number | string | Element,
  options: { offset?: number; immediate?: boolean } = {},
): void {
  const { offset = 0 } = options;
  const immediate = options.immediate || reducedMotion();
  if (lenis) {
    lenis.scrollTo(target as number | string | HTMLElement, { offset, immediate });
    return;
  }
  const el = typeof target === 'string' ? document.querySelector(target) : target;
  if (el === null) return;
  let top = offset;
  if (typeof el === 'number') top += el;
  else {
    const px = (value: string): number => Number.parseFloat(value) || 0;
    top +=
      el.getBoundingClientRect().top +
      scrollY -
      px(getComputedStyle(el).scrollMarginTop) -
      px(getComputedStyle(root).scrollPaddingTop);
  }
  window.scrollTo({ top, behavior: immediate ? 'instant' : 'smooth' });
}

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
        lerp: 0.12,
        autoToggle: true, // stops while <html> is overflow hidden, starts again after
        allowNestedScroll: true,
        virtualScroll: () => root.dataset.intro !== 'playing' && !locked(),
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
