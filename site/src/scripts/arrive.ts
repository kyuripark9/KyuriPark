// Arriving on a work's page: its title bar is measured so the paper can rise by just its height.
import { onPage } from './lifecycle';

onPage(() => {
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
    watch?.disconnect();
  };
});
