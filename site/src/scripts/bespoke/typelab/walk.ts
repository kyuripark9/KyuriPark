// TypeLab's walk-through (components/bespoke/typelab/Walk.astro): the six cells played as one
// short film in one frame, about ten seconds a round (the user's asks of 2026-12-20). The layout
// is CSS and is there before this script; the script runs the round.
//
//   data-on on a cell    the step being shown: its frame fades in on top, its name shows.
//   data-was             the step before it, still whole beneath, so the fade is a crossfade.
//   data-auto            on the walk while the round plays.
//   --p on the walk      how far round it is, 0 to 1: the persimmon line along the rule.
//
// A round: a picture stays STILL ms, a step with a film FILM ms, and its film plays once through
// in that time, from its start, sped up to fit (5.6 to 6 s films, so about 2.7 times). Round and
// round while at least half of it is in view; it holds where it is out of view and while the tab
// is hidden, and carries on from there. Its one Pause button holds it, film and all, and Play
// carries on. Under Save-Data no film starts: the step shows its still for the same time.
//
// The site's film script (scripts/site/media.ts) starts every loop that is in view, and here all
// of them are, one over another: a film that starts while it is not the one shown, or while the
// round is held, is paused at once.
//
// It is laid out so at every width. With reduced motion the cells are the grid, and every film is
// as anywhere on the site, its loop and its speed its own.
import { onPage, reducedMotion, saveData } from '@/scripts/lifecycle';

/** A step with a picture only, in ms. */
const STILL = 1100;
/** A step with a film, in ms: its film is played through in this time. */
const FILM = 2200;

onPage(() => {
  const walk = document.querySelector<HTMLElement>('.cs-cells[data-walk]');
  const cells = walk ? [...walk.querySelectorAll<HTMLElement>(':scope > .cs-cell')] : [];
  if (!walk || cells.length === 0) return;
  const toggle = walk.querySelector<HTMLButtonElement>(':scope > [data-walk-toggle]');

  const stop = new AbortController();
  const { signal } = stop;
  const count = cells.length;
  const films = cells.map((cell) => cell.querySelector('video'));
  const slots = films.map((film) => (film ? FILM : STILL));
  const starts = slots.map((_, i) => slots.slice(0, i).reduce((sum, slot) => sum + slot, 0));
  const round = slots.reduce((sum, slot) => sum + slot, 0);

  let on = false; // laid out as the film
  let current = -1;
  let held = false; // the visitor pressed Pause
  let seen = false; // at least half in view
  let time = 0; // ms into the round
  let frame = 0;
  let before = 0;

  /** The CSS says whether the cells are laid out as the film (Walk.astro, --steps). */
  const playing = (): boolean => getComputedStyle(walk).getPropertyValue('--steps').trim() === '1';
  const running = (): boolean => on && !held && seen && !document.hidden;
  const stepAt = (ms: number): number => {
    let step = 0;
    while (step < count - 1 && ms >= (starts[step + 1] ?? round)) step += 1;
    return step;
  };

  /** Its whole length in its step's time. Before its file is known, a film is taken as 6 s. */
  const pace = (film: HTMLVideoElement): void => {
    const seconds = Number.isFinite(film.duration) && film.duration > 0 ? film.duration : 6;
    film.defaultPlaybackRate = seconds / (FILM / 1000); // kept when the film script loads it
    film.playbackRate = film.defaultPlaybackRate;
  };
  const roll = (film: HTMLVideoElement | null | undefined): void => {
    const box = film?.parentElement;
    if (!film || !box || saveData() || !running()) return;
    film.play().then(
      () => box.classList.add('is-playing'),
      () => {}, // no file yet: the film script brings it, and starts it
    );
  };

  const show = (step: number): void => {
    if (step === current) return;
    const was = current;
    current = step;
    cells.forEach((cell, i) => {
      cell.toggleAttribute('data-on', i === step);
      cell.toggleAttribute('data-was', i === was);
    });
    films.forEach((film, i) => {
      if (!film) return;
      if (i !== step) {
        film.pause();
        return;
      }
      pace(film);
      if (film.readyState > 0) film.currentTime = 0;
      roll(film);
    });
  };

  const tick = (now: number): void => {
    frame = 0;
    if (!running()) return;
    time = (time + Math.min(now - before, 100)) % round; // a long frame is not a skipped step
    before = now;
    show(stepAt(time));
    walk.style.setProperty('--p', (time / round).toFixed(4));
    frame = requestAnimationFrame(tick);
  };
  /** After any change of state: the marks, the button, the film shown and the clock. */
  const run = (): void => {
    walk.toggleAttribute('data-auto', on && !held);
    if (toggle) {
      toggle.hidden = !on;
      toggle.textContent = held ? 'Play' : 'Pause';
    }
    const film = films[current];
    if (!running()) {
      cancelAnimationFrame(frame);
      frame = 0;
      film?.pause();
      return;
    }
    if (film?.paused && !film.ended) roll(film);
    if (frame) return;
    before = performance.now();
    frame = requestAnimationFrame(tick);
  };

  /** Into the film, or back to the grid. */
  const lay = (): void => {
    const now = playing();
    if (now === on) return;
    on = now;
    for (const film of films) {
      if (!film) continue;
      film.loop = !on; // in the round a film is played once and holds its last frame
      if (!on) {
        film.defaultPlaybackRate = 1;
        film.playbackRate = 1;
      }
    }
    if (on) {
      const step = stepAt(time);
      current = -1;
      show(step);
      walk.style.setProperty('--p', (time / round).toFixed(4));
      run();
      return;
    }
    for (const cell of cells) {
      cell.removeAttribute('data-on');
      cell.removeAttribute('data-was');
    }
    current = -1;
    run();
    // Back in the grid: every film in view plays again (the film script still counts it as
    // running), unless motion is reduced, data is saved or the visitor paused it.
    films.forEach((film) => {
      const box = film?.parentElement;
      if (!film || !box) return;
      if (reducedMotion()) {
        film.pause();
        box.classList.remove('is-playing');
        return;
      }
      const rect = box.getBoundingClientRect();
      const inView = Math.min(rect.bottom, innerHeight) - Math.max(rect.top, 0) >= rect.height / 2;
      if (!inView || saveData() || box.hasAttribute('data-held')) return;
      film.play().then(
        () => box.classList.add('is-playing'),
        () => {},
      );
    });
  };

  films.forEach((film, i) =>
    film?.addEventListener(
      'play',
      () => {
        // also when motion was reduced after the page arrived: the film script asks only once
        if ((on && (i !== current || !running())) || reducedMotion()) film.pause();
      },
      { signal },
    ),
  );
  toggle?.addEventListener(
    'click',
    () => {
      held = !held;
      run();
    },
    { signal },
  );

  const watch = new IntersectionObserver(
    ([entry]) => {
      if (!entry) return;
      const tall = entry.intersectionRect.height >= (entry.rootBounds?.height ?? innerHeight) * 0.5;
      seen = entry.intersectionRatio >= 0.5 || tall;
      run();
    },
    { threshold: [0, 0.25, 0.5, 0.75, 1] },
  );
  watch.observe(walk);

  document.addEventListener('visibilitychange', run, { signal });
  const relay = (): void => lay();
  addEventListener('resize', relay, { signal });
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', relay, { signal });

  lay();

  return () => {
    stop.abort();
    watch.disconnect();
    cancelAnimationFrame(frame);
  };
});
