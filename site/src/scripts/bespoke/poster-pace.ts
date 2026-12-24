// Editorial's three posters play together, a touch slower than they were made (the user's ask, 2026-12-23).
import { onPage } from '../lifecycle';

const PACE = 0.92;

onPage(() => {
  const stop = new AbortController();
  for (const film of document.querySelectorAll<HTMLVideoElement>('.ed-posters .ed-open > video')) {
    // At each start, as media.ts sets its own pace once the page has loaded.
    film.addEventListener('play', () => (film.playbackRate = PACE), { signal: stop.signal });
  }
  return () => stop.abort();
});
