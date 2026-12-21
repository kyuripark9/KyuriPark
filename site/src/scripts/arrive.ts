// Arriving on a page: the grids of Home and Archive fade in once (motion.css, .is-arrived ends
// it), and a work's title bar is measured so the paper can rise by just its height.
import { onPage } from './lifecycle';

onPage(() => {
  const root = document.documentElement;
  const stop = new AbortController();
  const { signal } = stop;

  if (document.querySelector('.page-work, .page-archive')) {
    const arrived = (): void => {
      if (signal.aborted) return;
      root.classList.add('is-arrived');
      dispatchEvent(new Event('scroll')); // the header reads the page again
    };
    if (root.classList.contains('opening-on')) {
      root.classList.add('is-arrived');
    } else {
      const arriving = document
        .getAnimations()
        .filter((a) => a instanceof CSSAnimation && a.animationName.startsWith('arrive-'));
      void Promise.allSettled(arriving.map((a) => a.finished)).then(arrived);
    }
  }

  const bar = document.querySelector<HTMLElement>('.is-sheets > .cover-layer .cover-bar');
  const sheets = bar?.closest<HTMLElement>('.is-sheets');
  let watch: ResizeObserver | undefined;
  if (bar && sheets) {
    const measure = (): void =>
      sheets.style.setProperty('--cover-bar-h', `${bar.getBoundingClientRect().height}px`);
    measure();
    // Back on a page already scrolled, the paper is where it was: it does not rise again.
    if (location.hash || scrollY > 2) sheets.classList.add('is-risen');
    watch = new ResizeObserver(measure);
    watch.observe(bar);
  }

  return () => {
    stop.abort();
    watch?.disconnect();
  };
});
