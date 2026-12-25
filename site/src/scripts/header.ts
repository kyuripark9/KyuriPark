// The header over a page's opening picture (a work's cover, About's film) belongs to it, and takes
// the paper's ground and its line once that is past (.is-past, header.css). A black picture is past
// when the paper comes up to the header; a light one, whose colors would run under the header's
// words, as soon as the page moves. At a black one's edge the header turns at once, in the frame the
// edge passes: fading, it was still white over the black (or black over the paper) for 0.2 s.
import { onPage } from './lifecycle';

const MOVED = 8; // px

onPage(() => {
  const header = document.querySelector<HTMLElement>('.site-header');
  const opening = document.querySelector<HTMLElement>('.is-sheets > .cover, .tlab-cover, .about-film');
  if (!header || !opening) return;
  const dark = opening.matches('.tlab-cover:not(.is-sky), .about-film') || !!opening.querySelector('.cover-media.is-dark, .collection-opener');
  const read = (): void => {
    const past = dark ? opening.getBoundingClientRect().bottom <= header.getBoundingClientRect().bottom : scrollY > MOVED;
    if (past === header.classList.contains('is-past')) return;
    header.classList.toggle('is-turning', dark);
    header.classList.toggle('is-past', past);
    void header.offsetWidth; // the new colors are taken with no fade, before the fades come back
    header.classList.remove('is-turning');
  };
  read();
  const stop = new AbortController();
  addEventListener('scroll', read, { passive: true, signal: stop.signal });
  addEventListener('glide', read, { signal: stop.signal }); // Lenis's (scroll.ts): "scroll" comes a frame after it
  // The film's height changes as it ends.
  const watch = new ResizeObserver(read);
  watch.observe(opening);
  return () => {
    stop.abort();
    watch.disconnect();
  };
});
