// TypeLab's walk-through (components/bespoke/typelab/Walk.astro): the cells, pinned, one step
// at a time. The layout is CSS and is there before this script; the script only says where the
// visitor is in it.
//
//   data-on on a cell    the current step: its name is lit, its Pause button can be reached.
//   data-shown           on the current cell and every one before it: their frames are opaque,
//                        so the current one shows (CSS fades a frame in or out in 280 ms).
// The step is worked out from the scroll position alone, each frame the page moves, so it runs
// both ways and waits for nobody: a step becomes current half way through its stretch.
//
// Films: a step's film plays while its step is the current one, and only then. The site's own
// film script (scripts/site/media.ts) starts every loop that is in view, and here all of them
// are, one over another: so a film that starts while it is not the current step is paused at
// once, and the current one is started here. Nothing ever starts under Save-Data, and a film
// the visitor paused stays paused.
//
// When the layout changes under the visitor (a window dragged across 1000 px, a tablet turned,
// motion reduced), the page keeps its place: the same step in view if they were in the walk,
// what follows it where it was if they were past it.
import { onPage, reducedMotion, saveData } from '@/scripts/lifecycle';
import { scrollTo } from '@/scripts/site/scroll';

onPage(() => {
  const walk = document.querySelector<HTMLElement>('.cs-cells[data-walk]');
  const cells = walk ? ([...walk.children] as HTMLElement[]) : [];
  const [lead] = cells;
  if (!walk || !lead) return;

  const stop = new AbortController();
  const { signal } = stop;
  const count = cells.length;
  const films = cells.map((cell) => cell.querySelector('video'));
  const next = walk.closest('section')?.nextElementSibling;

  let on = false; // laid out as the walk
  let current = -1;
  let last = -1; // the step the walk last showed
  let frame = 0;
  let pin = 0; // the cells' sticky top
  // The layout as last measured, in px from the top of the page, and where the page stood in it.
  let seen = { top: 0, bottom: 0, middles: [0], next: 0, y: 0, vh: 0 };

  const walking = (): boolean => getComputedStyle(lead).position === 'sticky';
  const top = (el: Element): number => el.getBoundingClientRect().top + scrollY;

  const measure = (): void => {
    pin = Number.parseFloat(getComputedStyle(lead).top) || 0;
    seen = {
      top: top(walk),
      bottom: top(walk) + walk.offsetHeight,
      middles: cells.map((cell) => top(cell) + cell.offsetHeight / 2),
      next: next ? top(next) : 0,
      y: scrollY,
      vh: innerHeight,
    };
  };

  /** The step in the middle of the window, in the layout as last measured. In the grid two
      cells share a row and are as near as each other: then the one last shown in the walk. */
  const stepSeen = (): number => {
    if (on) return Math.max(current, 0);
    const far = (i: number): number => Math.abs((seen.middles[i] ?? 0) - seen.y - seen.vh / 2);
    return cells.reduce((best, _, i) => (far(i) < far(best) - 1 || (i === last && far(i) < far(best) + 1) ? i : best), 0);
  };

  const show = (step: number): void => {
    if (step === current) return;
    current = step;
    last = step;
    cells.forEach((cell, i) => {
      cell.toggleAttribute('data-on', i === step);
      cell.toggleAttribute('data-shown', i <= step);
    });
    films.forEach((film, i) => {
      const box = film?.parentElement;
      if (!film || !box) return;
      // a film that is not showing has no button to tab to
      box.querySelector('button')?.toggleAttribute('inert', i !== step);
      if (i !== step) film.pause();
      else if (!saveData() && film.paused && !box.hasAttribute('data-held')) {
        film.play().then(
          () => box.classList.add('is-playing'),
          () => {}, // no file yet: the film script brings it, and starts it
        );
      }
    });
  };

  const look = (): void => {
    frame = 0;
    seen.y = scrollY;
    if (!on) return;
    const travel = walk.offsetHeight - lead.offsetHeight;
    const done = Math.min(Math.max((pin - walk.getBoundingClientRect().top) / travel, 0), 1);
    // The place in the walk, in steps: 0 while the first step's stretch passes under the pin.
    const at = done * count - 0.5;
    show(Math.min(Math.max(Math.round(at), 0), count - 1));
  };
  const queue = (): void => {
    frame ||= requestAnimationFrame(look);
  };

  /** Into the walk, or back to the grid, with the page where the visitor had it. On arrival the
      page is already laid out as it will stay, so there is no place to keep (move: false). */
  const lay = (move: boolean): void => {
    const now = walking();
    if (now === on) {
      measure();
      queue();
      return;
    }
    const middle = seen.y + seen.vh / 2;
    const past = middle > seen.bottom;
    const inside = !past && middle > seen.top;
    const step = stepSeen();
    const offset = seen.next - seen.y;
    on = now;
    if (!on) {
      current = -1;
      for (const cell of cells) {
        cell.removeAttribute('data-on');
        cell.removeAttribute('data-shown');
      }
      for (const button of walk.querySelectorAll('button[inert]')) button.removeAttribute('inert');
    }
    measure();
    if (!move) {
      // nothing to keep
    } else if (past && next) scrollTo(seen.next - offset, { immediate: true });
    else if (inside && on) scrollTo(seen.top - pin + ((step + 0.5) * (walk.offsetHeight - lead.offsetHeight)) / count, { immediate: true });
    else if (inside) scrollTo((seen.middles[step] ?? seen.top) - innerHeight / 2, { immediate: true });
    look();
    if (on) return;
    // Back in the grid. With motion reduced every film goes back to its still. Otherwise every
    // film in view plays again: the film script still counts them as running.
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
        if ((on && i !== current) || reducedMotion()) film.pause();
      },
      { signal },
    ),
  );
  addEventListener('scroll', queue, { passive: true, signal });
  const relay = (): void => lay(true);
  addEventListener('resize', relay, { signal });
  addEventListener('load', relay, { signal });
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', relay, { signal });
  // The page above may grow or shrink (a picture arriving, a piece opening): measure again.
  const grown = new ResizeObserver(() => on === walking() && measure());
  grown.observe(document.body);

  measure();
  lay(false);

  return () => {
    stop.abort();
    grown.disconnect();
    cancelAnimationFrame(frame);
  };
});
