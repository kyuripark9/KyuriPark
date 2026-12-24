// The header over a page's opening picture (a work's cover, About's film) belongs to it, and takes
// the paper's ground and its line once that is past (.is-past, header.css). A black picture is past
// when the paper comes up to the header; a light one, whose colors would run under the header's
// words, as soon as the page moves.
import { onPage } from './lifecycle';

const MOVED = 8; // px

onPage(() => {
  const header = document.querySelector<HTMLElement>('.site-header');
  const opening = document.querySelector<HTMLElement>('.is-sheets > .cover, .tlab-cover, .about-film');
  if (!header || !opening) return;
  const dark = opening.matches('.tlab-cover:not(.is-sky), .about-film') || !!opening.querySelector('.cover-media.is-dark, .collection-opener');
  let asked = 0;
  const read = (): void => {
    asked = 0;
    header.classList.toggle(
      'is-past',
      dark ? opening.getBoundingClientRect().bottom <= header.getBoundingClientRect().bottom : scrollY > MOVED,
    );
  };
  const ask = (): void => {
    asked ||= requestAnimationFrame(read);
  };
  read();
  const stop = new AbortController();
  addEventListener('scroll', ask, { passive: true, signal: stop.signal });
  // The film's height changes as it ends.
  const watch = new ResizeObserver(ask);
  watch.observe(opening);
  return () => {
    stop.abort();
    watch.disconnect();
    cancelAnimationFrame(asked);
  };
});
