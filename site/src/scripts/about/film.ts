// About's film. It plays while half of it is in the window; a click or K holds it. Played, it
// burns to white and develops into the magpie with its wings up, then lifts to let the page under
// it be seen. Where it cannot play, the story's steps take its place (story.js).
import { settleIn, subtitles, whiteOut } from '../develop';
import { onPage, saveData } from '../lifecycle';
import { attach } from '../media';

const SEEN = 0.5; // it plays while this much of it is in the window
const TALL = '(max-aspect-ratio: 3/4)'; // the window its tall cut is for
const FADE = 40; // px under the header over which its words and marks fade out
const LIFT = 0.15; // of the window: scrolled further than this, it does not lift
const WAIT = 4000; // ms at most for it to start once seen
const STALL = 6000; // ms at most for it to load more while playing

onPage(() => {
  const main = document.querySelector<HTMLElement>('.page-about');
  if (!main) return;
  const root = document.documentElement;
  const stop = new AbortController();
  const { signal } = stop;
  const steps = async (): Promise<void> => {
    const { storySteps } = await import('./story.js');
    if (signal.aborted) return;
    storySteps(signal);
    dispatchEvent(new Event('scroll')); // the header reads the page again
  };
  const leave = (): void => {
    stop.abort();
    root.classList.remove('film-playing', 'film-popping');
  };

  const film = main.querySelector<HTMLElement>('.about-film');
  const video = film?.querySelector('video');
  const button = film?.querySelector<HTMLButtonElement>('.film-play');
  if (!film || !video || !button) {
    void steps();
    return leave;
  }

  const say = subtitles(film);
  const length = Number(film.dataset.length);
  const still = Number(film.dataset.still);
  const burst = Number(film.querySelector<HTMLElement>('.is-pop')?.dataset.at ?? length);
  let state: 'unseen' | 'loading' | 'on' | 'off' = 'unseen';
  let held = false; // paused by the visitor
  let rest = false; // played to its end: resting on the still
  let settled = false; // and that still has come up
  let inView = false;
  let timer = 0;
  let raf = 0;
  let settling: Animation[] = [];
  const light = document.createElement('div');
  light.className = 'film-light';
  const later = (ms: number, fn: () => void): void => {
    clearTimeout(timer);
    timer = window.setTimeout(fn, ms);
  };

  /** No film: the steps instead, and what the visitor is reading stays where it is. */
  const off = (): void => {
    if (state === 'off' || signal.aborted) return;
    state = 'off';
    root.classList.remove('film-playing', 'film-popping');
    clearTimeout(timer);
    cancelAnimationFrame(raf);
    video.pause();
    const me = document.querySelector('.about-me');
    const before = me && scrollY > 0 ? me.getBoundingClientRect().top : null;
    film.remove();
    main.classList.remove('is-film');
    if (me && before !== null) scrollBy({ top: me.getBoundingClientRect().top - before, behavior: 'instant' });
    void steps();
  };

  /** From the burst until the still is up: the frame is white, and the page is on its way. */
  const popping = (): boolean => (rest ? !settled : state === 'on' && video.currentTime >= burst);
  const show = (): void => {
    say(rest ? length : video.currentTime);
    root.classList.toggle('film-popping', popping());
  };
  const tick = (): void => {
    show();
    raf = video.paused || signal.aborted ? 0 : requestAnimationFrame(tick);
  };
  const label = (): void => {
    button.dataset.state = rest ? 'replay' : 'play';
    button.setAttribute('aria-label', rest ? 'Replay' : 'Play');
    film.classList.toggle('is-controls', state === 'on' && (rest ? settled : held));
    root.classList.toggle('film-playing', state === 'on' && !video.paused && !rest);
  };
  const wants = (): boolean => state === 'on' && !held && !rest && inView;
  const play = (): void => {
    video.play().catch((error: DOMException) => {
      if (error.name === 'AbortError') return;
      if (state === 'loading') off(); // not allowed to play by itself
      else {
        held = true;
        label();
      }
    });
  };
  const sync = (): void => {
    if (state !== 'on') return;
    if (wants()) {
      if (video.paused) play();
    } else if (!video.paused) video.pause();
    label();
  };

  const unsettle = (): void => {
    for (const move of settling) move.cancel();
    settling = [];
    light.remove();
  };
  /** It lifts, the page under it coming into view; not while the visitor has scrolled to that page
      already, or what they read would move. */
  const lift = (): void => {
    if (rest && scrollY < innerHeight * LIFT) film.classList.add('is-peek');
  };
  const toRest = (): void => {
    if (rest) return;
    rest = true;
    settled = false;
    held = false;
    film.classList.add('is-rest');
    label();
    show();
    video.after(light);
    video.addEventListener(
      'seeked',
      () => {
        if (!rest) return;
        settling = [whiteOut(light), ...settleIn(video)];
        lift(); // as it develops
        void Promise.allSettled(settling.map((a) => a.finished)).then(() => {
          if (!rest || signal.aborted) return;
          unsettle();
          settled = true;
          label();
          show();
          dispatchEvent(new Event('scroll'));
        });
      },
      { once: true, signal },
    );
    video.currentTime = still;
  };
  const toggle = (): void => {
    if (state !== 'on' || popping()) return; // a click in the pop would hold it on white, or start it all again
    if (rest) {
      rest = false;
      film.classList.remove('is-rest', 'is-peek');
      unsettle();
      video.currentTime = 0;
      show();
    } else held = !held;
    sync();
  };

  /** Its words and marks are gone before they reach the header's own (.is-under, film.css). */
  const header = document.querySelector<HTMLElement>('.site-header');
  const over = [...film.querySelectorAll<HTMLElement>('.film-line, .film-controls, .film-down')];
  const under = (): void => {
    if (!header || state === 'off') return;
    const foot = header.getBoundingClientRect().bottom;
    const gone = over.map((el) => foot - el.getBoundingClientRect().top);
    over.forEach((el, i) => {
      const px = gone[i] ?? 0;
      el.classList.toggle('is-under', px > -FADE);
      if (px > -FADE) el.style.setProperty('--gone', `${px.toFixed(1)}px`);
    });
  };
  under();
  for (const type of ['scroll', 'glide', 'resize']) addEventListener(type, under, { passive: true, signal });
  film.style.setProperty('--gone-fade', `${FADE}px`);

  film.addEventListener(
    'click',
    (e) => {
      const at = e.target as Element;
      if (at.closest('.film-play') || !at.closest('.film-controls, .film-down')) toggle();
    },
    { signal },
  );
  addEventListener(
    'keydown',
    (e) => {
      if (!inView || e.metaKey || e.ctrlKey || e.altKey || e.key.toLowerCase() !== 'k') return;
      if (e.target instanceof Element && e.target.closest('input, textarea, select, [contenteditable]')) return;
      e.preventDefault();
      toggle();
    },
    { signal },
  );
  video.addEventListener(
    'playing',
    () => {
      clearTimeout(timer);
      if (state === 'loading') state = 'on';
      sync();
      if (!raf) raf = requestAnimationFrame(tick);
    },
    { signal },
  );
  video.addEventListener('waiting', () => wants() && later(STALL, off), { signal });
  video.addEventListener(
    'pause',
    () => {
      if (state !== 'on') return;
      clearTimeout(timer); // held or scrolled away: no wait to time out
      label();
      show();
    },
    { signal },
  );
  video.addEventListener('ended', toRest, { signal });
  addEventListener('scroll', lift, { passive: true, signal }); // back at the top

  if (saveData()) {
    off();
    return leave;
  }
  video.muted = true;
  const seen = new IntersectionObserver(
    ([entry]) => {
      if (!entry) return;
      inView = entry.intersectionRatio >= SEEN;
      if (state !== 'unseen') sync();
      else if (inView) {
        state = 'loading';
        const { tallSrc, tallAv1 } = video.dataset;
        if (tallSrc && matchMedia(TALL).matches) {
          video.dataset.src = tallSrc;
          if (tallAv1) video.dataset.av1 = tallAv1;
          else delete video.dataset.av1;
        }
        attach(video);
        video.currentTime = Number(film.dataset.first); // its still is this frame: the picture does not jump
        video.lastElementChild?.addEventListener('error', off, { signal });
        later(WAIT, off);
        play();
      }
    },
    { threshold: [0, SEEN] },
  );
  seen.observe(film);

  return () => {
    seen.disconnect();
    clearTimeout(timer);
    cancelAnimationFrame(raf);
    leave();
  };
});
