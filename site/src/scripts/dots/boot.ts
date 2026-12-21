// The Dot Field's small consumers, started by what a page holds:
//
//   img[data-halftone]                  pictures that resolve out of halftone   → ./halftone
//   [data-dot-figure="magpie-404"]      the 404's magpie, which scatters        → ./scatter
//
// Loaded on every page by Base.astro, and all it does there is look: a page with neither pays
// for these few lines and fetches nothing. A page with one of them gets its consumer (and with
// it the engine) only when nothing else is waiting: after the window's load event, so no byte
// competes with the page's own pictures (the archive's first row is its LCP), then in idle time,
// and never while the intro plays. With reduced motion or Save-Data nothing is fetched at all:
// the pictures and the still magpie are the page.
import { onPage, reducedMotion, saveData } from '@/scripts/lifecycle';

type Idle = (run: () => void, options?: { timeout: number }) => unknown;

onPage(() => {
  const pictures = document.querySelector('img[data-halftone]');
  const bird = document.querySelector('[data-dot-figure="magpie-404"]');
  if ((!pictures && !bird) || reducedMotion() || saveData()) return;

  const leaving = new AbortController();
  const { signal } = leaving;
  const stops: (() => void)[] = [];
  // A consumer that arrives after the page has left is stopped at once.
  const keep = (stop: () => void): void => {
    if (signal.aborted) stop();
    else stops.push(stop);
  };
  // If the engine cannot be had, the page stays as it is: the pictures show, the magpie is still.
  const quiet = (): void => {};

  const root = document.documentElement;
  const start = (): void => {
    if (signal.aborted) return;
    if (root.dataset.intro === 'playing') {
      // The attribute is the intro's word: when it goes (with or without its event), go on.
      const over = new MutationObserver(() => {
        if (root.dataset.intro === 'playing') return;
        over.disconnect();
        soon();
      });
      over.observe(root, { attributes: true, attributeFilter: ['data-intro'] });
      signal.addEventListener('abort', () => over.disconnect());
      return;
    }
    if (pictures) void import('./halftone').then((m) => m.halftone()).then(keep, quiet);
    if (bird) void import('./scatter').then((m) => m.scatter()).then(keep, quiet);
  };
  const soon = (): void => {
    const idle = (window as Window & { requestIdleCallback?: Idle }).requestIdleCallback;
    if (idle) idle(start, { timeout: 1200 });
    else setTimeout(start, 120);
  };

  if (document.readyState === 'complete') soon();
  else addEventListener('load', soon, { once: true, signal });

  return () => {
    leaving.abort();
    for (const stop of stops) stop();
  };
});
