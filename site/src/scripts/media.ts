// Every film on a page (components/Film.astro) and the figures that rise in as they are reached.
//
// A film has no address until it is wanted: a loop when it nears the window, so a visit downloads
// only what it comes to. It plays from the moment its edge is in view, so it is seen at once to be a
// film, and holds its frame otherwise; a loop gone from the window starts again from its beginning,
// which moves (its still start is cut: LEAD in scripts/encode-video.mjs).
//   data-film="loop"      muted, over its still
//   data-film="autoplay"  a player that starts by itself, muted, with the browser's controls; one the
//                         visitor paused stays paused
// With reduced motion or Save-Data nothing starts: loops are stills, players wait for a click.
import { onPage, reducedMotion, saveData } from './lifecycle';
import { arrived } from './transitions';

const AV1 = 'video/mp4; codecs="av01.0.08M.08"';

/** Give a film its files: AV1 where the browser plays it, else H.264. Safe to call again. */
export function attach(video: HTMLVideoElement): void {
  const { src, av1 } = video.dataset;
  if (!src || video.childElementCount > 0) return;
  for (const [url, type] of [
    [av1, AV1],
    [src, 'video/mp4'],
  ] as const) {
    if (!url) continue;
    const source = document.createElement('source');
    source.src = url;
    source.type = type;
    video.append(source);
  }
  video.load();
}

const VISIBLE = 0.1;
// Chrome takes two films playing at one frame rate for a video call, and draws the whole page (its
// scrolling, its transitions) only as often as they do, 30 times a second. A few hundredths apart in
// pace, too little to see, they are not.
const PACES = [1, 1.03, 0.97, 1.06, 0.94];
const RISE = '.project-blocks .media';

onPage(() => {
  const still = reducedMotion() || saveData();
  const films = [...document.querySelectorAll<HTMLVideoElement>('video[data-film]')];
  const watchers: IntersectionObserver[] = [];

  // The stills further down the page, once it has loaded, well before they are come to.
  const stills = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        const film = target as HTMLVideoElement;
        film.poster = film.dataset.poster ?? '';
        stills.unobserve(film);
      }
    },
    { rootMargin: '250% 0px' },
  );
  const waiting = document.querySelectorAll<HTMLVideoElement>('video[data-poster]');
  const show = (): void => waiting.forEach((film) => stills.observe(film));
  if (document.readyState === 'complete') show();
  else addEventListener('load', show, { once: true });
  const drop = (): void => {
    removeEventListener('load', show);
    stills.disconnect();
  };

  if (still) {
    for (const film of films) {
      if (film.dataset.film !== 'autoplay') continue;
      if (film.dataset.still) film.poster = film.dataset.still;
      attach(film); // preload="none": nothing is fetched before Play is pressed
    }
    return drop;
  }

  // A film of the first screen starts at once; the others once within a window of it.
  const near = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        attach(target as HTMLVideoElement);
        near.unobserve(target);
      }
    },
    { rootMargin: '100% 0px' },
  );
  const wanted = new WeakSet<HTMLVideoElement>(films);
  const seen = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting, intersectionRatio } of entries) {
        const film = target as HTMLVideoElement;
        if (isIntersecting && intersectionRatio >= VISIBLE) {
          attach(film);
          if (wanted.has(film)) {
            film.play().catch((error: DOMException) => {
              if (error.name === 'NotAllowedError' && film.dataset.still) film.poster = film.dataset.still;
            });
          }
        } else if (film.played.length > 0) {
          if (film.dataset.film === 'loop') {
            film.pause();
            if (!isIntersecting) film.currentTime = 0;
          } else if (!isIntersecting) {
            // A player the visitor paused is not started again when it comes back.
            if (film.paused) wanted.delete(film);
            else wanted.add(film);
            film.pause();
          }
        }
      }
    },
    { threshold: [0, VISIBLE] },
  );
  // The stills first: a film's megabytes wait until the page itself has loaded, and it moves once the
  // page has arrived (while films play Chrome draws 30 times a second, the transition's end too).
  let left = false;
  const roll = (): void => {
    let n = 0;
    for (const film of films) {
      film.muted = true;
      if (film.dataset.film === 'loop') film.defaultPlaybackRate = film.playbackRate = PACES[n++ % PACES.length] ?? 1;
      near.observe(film);
    }
    void arrived().then(() => {
      if (!left) for (const film of films) seen.observe(film);
    });
  };
  if (document.readyState === 'complete') roll();
  else addEventListener('load', roll, { once: true });
  watchers.push(near, seen);

  const rise = new IntersectionObserver(
    (entries) => {
      let n = 0;
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        const figure = target as HTMLElement;
        if (figure.matches('details')) figure.style.setProperty('--reveal-delay', `${90 * n++}ms`);
        figure.classList.add('is-visible');
        rise.unobserve(figure);
      }
    },
    { rootMargin: '0px 0px -10% 0px' },
  );
  for (const figure of document.querySelectorAll<HTMLElement>(RISE)) {
    if (figure.getBoundingClientRect().top < innerHeight) continue; // on screen already
    if (figure.matches('.is-sheets > .project-blocks > *')) continue; // a sheet covers what is behind it
    figure.classList.add('reveal');
    rise.observe(figure);
  }
  watchers.push(rise);

  return () => {
    left = true;
    drop();
    removeEventListener('load', roll);
    for (const watcher of watchers) watcher.disconnect();
    for (const film of films) film.pause();
  };
});
