// Clack's two places, side by side, are one take on one timeline: the same pace, and the same moment at once.
// (media.ts gives each loop on a page a pace of its own.)
import { onPage } from '@/scripts/lifecycle';

onPage(() => {
  const [one, two] = document.querySelectorAll<HTMLVideoElement>('.clk-pair video');
  if (!one || !two) return;
  const abort = new AbortController();
  const { signal } = abort;
  // How far apart, a loop's end and its start being the same moment.
  const apart = (): number => {
    const gap = Math.abs(one.currentTime - two.currentTime);
    return Math.min(gap, Math.abs((one.duration || Infinity) - gap));
  };
  const join = (film: HTMLVideoElement, lead: HTMLVideoElement): void => {
    for (const each of [one, two]) if (each.playbackRate !== 1) each.defaultPlaybackRate = each.playbackRate = 1;
    if (!film.paused && !lead.paused && apart() > 0.09) film.currentTime = lead.currentTime;
  };
  // The one that starts later takes the other's moment; after that the second keeps to the first.
  one.addEventListener('playing', () => join(one, two), { signal });
  two.addEventListener('playing', () => join(two, one), { signal });
  two.addEventListener('timeupdate', () => join(two, one), { signal });
  return () => abort.abort();
});
