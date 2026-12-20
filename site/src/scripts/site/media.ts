// Every film on a page (Vid.astro, and the loops in Plate.astro), run by one IntersectionObserver.
//
//   [data-vid="loop"]                      plays, muted, while at least half of it is in view
//   [data-vid="loop"][data-trigger="host"] plays while its [data-vid-host] (a plate) is hovered or
//                                          focused; on touch, while the plate is mostly in view
//   Every loop has its Pause button, the hovered plate's too: what the visitor pauses stays paused.
//   [data-vid="controls"]                  waits for its Play button, then is a player with sound
//   [data-vid="controls"][data-autoplay]   a player that starts by itself, muted, while half in view
//
// A film's files are attached the first time it is wanted (AV1 first, where the manifest has one).
// A root may hold several films side by side (a case study's stage of several pictures): they
// play and pause as one, and each <video> then names its own files.
// With reduced motion or Save-Data nothing ever starts by itself: the poster stands in, no Pause
// button shows, and a player that would have started waits for its Play button ([data-still]).
import { finePointer, onPage, reducedMotion, saveData } from '../lifecycle';

const AV1 = 'video/mp4; codecs="av01.0.08M.08"';

const films = (root: HTMLElement): HTMLVideoElement[] => [...root.querySelectorAll('video')];
const film = (root: HTMLElement): HTMLVideoElement | null => root.querySelector('video');

function attach(root: HTMLElement, video: HTMLVideoElement): void {
  if (video.childElementCount > 0) return;
  const src = video.dataset.src ?? root.dataset.src;
  const av1 = video.dataset.av1 ?? root.dataset.av1;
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

let ids = 0;
/**
 * A film's button says only Pause or Play. What it pauses is said by its caption: the title of
 * the plate it stands in, or the page's own title for the stage. The button is described by it,
 * so a row of loops is not a row of buttons with one name.
 */
function describe(root: HTMLElement, button: HTMLElement): void {
  const plate = root.closest('.plate');
  const words = plate
    ? plate.querySelector<HTMLElement>('.plate-title, h2, h3')
    : root.classList.contains('cs-stage')
      ? document.querySelector<HTMLElement>('main h1')
      : null;
  if (!words) return;
  if (!words.id) words.id = `film-${(ids += 1)}`;
  button.setAttribute('aria-describedby', words.id);
}

onPage(() => {
  const roots = [...document.querySelectorAll<HTMLElement>('[data-vid]')];
  if (roots.length === 0) return;

  const stop = new AbortController();
  const { signal } = stop;
  const still = reducedMotion() || saveData();
  const hover = finePointer();
  /** Loops that should be playing now: in view, or their plate hovered or focused. */
  const wanted = new Set<HTMLElement>();
  /** Loops the visitor paused with the button, and players paused with their own controls. */
  const held = new WeakSet<HTMLElement>();
  /** Players that start by themselves: run by the observer as the loops are. */
  const auto = new WeakSet<HTMLElement>();
  /** Of those, the ones this script has just paused: their next "pause" is not the visitor's. */
  const ours = new WeakSet<HTMLElement>();

  const play = (root: HTMLElement): void => {
    const videos = films(root);
    if (videos.length === 0 || held.has(root) || document.hidden) return;
    for (const video of videos) attach(root, video);
    // The stills give way once every film of the root is running.
    Promise.all(videos.map((video) => video.play())).then(
      () => root.classList.add('is-playing'),
      () => {}, // interrupted by a pause, or not allowed: the poster stays
    );
  };
  /** fade: go back to the still (a plate left behind); otherwise hold the frame. */
  const pause = (root: HTMLElement, fade = false): void => {
    for (const video of films(root)) {
      if (auto.has(root) && !video.paused) ours.add(root);
      video.pause();
    }
    if (fade) root.classList.remove('is-playing');
  };
  const want = (root: HTMLElement, on: boolean): void => {
    if (on === wanted.has(root)) return;
    if (on) {
      wanted.add(root);
      play(root);
    } else {
      wanted.delete(root);
      pause(root, root.dataset.trigger === 'host');
    }
  };

  const seen = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const root = entry.target as HTMLElement;
        if (root.dataset.vid === 'controls' && !auto.has(root)) {
          if (!entry.isIntersecting) film(root)?.pause(); // a player scrolled away stops talking
          continue;
        }
        const share = Number(root.dataset.share);
        const tall = entry.intersectionRect.height >= (entry.rootBounds?.height ?? window.innerHeight) * share;
        want(root, entry.intersectionRatio >= share || tall);
      }
    },
    { threshold: [0, 0.25, 0.5, 0.6, 0.75, 1] },
  );

  for (const root of roots) {
    const video = film(root);
    const button = root.querySelector<HTMLButtonElement>('.vid-btn');
    if (!video) continue;

    if (button) describe(root, button);

    if (root.dataset.vid === 'controls') {
      const start = (): void => {
        if (video.controls) return;
        attach(root, video);
        video.muted = false; // asked for with a click: with its sound
        video.controls = true;
        root.removeAttribute('data-cursor'); // the browser's controls want the system's cursor
        root.classList.add('is-playing');
        if (button) button.hidden = true;
        video.focus({ preventScroll: true });
        void video.play().catch(() => {});
        seen.observe(root);
      };
      if (button) button.hidden = false;
      root.addEventListener('click', start, { signal });
      if (!('autoplay' in root.dataset)) continue;
      if (still) {
        root.dataset.still = ''; // its cover, and the Play button: a player like any other
        continue;
      }
      // It starts by itself, muted, with its controls, the first time it is half in view. Out of
      // view it pauses, and it comes back unless the visitor paused it or it has run to its end.
      auto.add(root);
      video.muted = true;
      video.addEventListener(
        'play',
        () => {
          held.delete(root);
          video.controls = true;
          root.removeAttribute('data-cursor');
          // The keyboard may be on the button (tabbing to it scrolled the film into view): the
          // focus goes to the film and its controls, as with a click, not back to the page's top.
          if (button && document.activeElement === button) video.focus({ preventScroll: true });
          if (button) button.hidden = true;
        },
        { signal },
      );
      video.addEventListener(
        'pause',
        () => {
          if (!ours.delete(root)) held.add(root); // the visitor's pause, or the film's end
        },
        { signal },
      );
      root.dataset.share = '0.5';
      seen.observe(root);
      continue;
    }

    if (still) continue;

    if (button) {
      button.hidden = false;
      button.addEventListener(
        'click',
        () => {
          const pausing = !held.has(root);
          root.toggleAttribute('data-held', pausing);
          if (pausing) {
            held.add(root);
            pause(root);
          } else {
            held.delete(root);
            if (wanted.has(root)) play(root);
          }
          button.textContent = pausing ? 'Play' : 'Pause';
        },
        { signal },
      );
    }

    const host = root.dataset.trigger === 'host' ? root.closest<HTMLElement>('[data-vid-host]') : null;
    if (host && hover) {
      // Leaving the plate stops the loop and brings its still back; the button holds it.
      let over = false;
      let focused = false;
      const update = (): void => want(root, over || focused);
      const on = (type: string, change: () => void): void =>
        host.addEventListener(
          type,
          () => {
            change();
            update();
          },
          { signal },
        );
      on('pointerenter', () => (over = true));
      on('pointerleave', () => (over = false));
      on('focusin', () => (focused = host.matches(':has(:focus-visible)')));
      on('focusout', () => (focused = false));
      continue;
    }

    root.dataset.share = host ? '0.6' : '0.5';
    seen.observe(root);
  }

  document.addEventListener(
    'visibilitychange',
    () => {
      for (const root of wanted) {
        if (document.hidden) pause(root);
        else play(root);
      }
    },
    { signal },
  );

  return () => {
    stop.abort();
    seen.disconnect();
    for (const root of roots) for (const video of films(root)) video.pause();
  };
});
