// Home's five works, ordered by its sentence. Resting the pointer on one of the three underlined words answers under
// it at once: that word's works fade into the first row (two halves or three thirds), and while it is pointed at the
// other words step back. Leaving it, they are in full ink again and the order stays: nothing moves by itself, and as
// all five works are always there, there is nothing to undo. A press goes to them: the page glides until their row is
// whole in the window. A tap does both. No words explain it (the user's choice, 2026-12-25).
// Back from a project finds the order as it was left; any other way in starts at rest.
import { onPage, reducedMotion } from '../lifecycle';

const MEANT = 160; // ms at rest on a word: crossing one on the way down to the works changes nothing
const GLIDE = 800; // ms after a press that the works take none: they come under the pointer, and a double press opened one
const KEY = 'work-order';
const root = document.documentElement;
let traverse = false;
document.addEventListener('astro:before-preparation', (e) => {
  traverse = (e as Event & { navigationType?: string }).navigationType === 'traverse';
});

onPage(() => {
  const grid = document.querySelector<HTMLElement>('.page-work .work-grid');
  const words = [...document.querySelectorAll<HTMLElement>('.hero-word[data-works]')];
  if (!grid || words.length === 0) return;
  const stop = new AbortController();
  const { signal } = stop;
  const wide = matchMedia('(min-width: 768px)');
  const cards = [...grid.querySelectorAll<HTMLElement>('.work-card')];
  const worksOf = (word?: HTMLElement): string[] => word?.dataset.works?.split(' ') ?? [];
  const nameOf = (word?: HTMLElement): string => word?.querySelector('.hero-name')?.textContent?.trim() ?? '';

  let kept: HTMLElement | undefined; // the word whose works are first
  let pointed: HTMLElement | undefined;
  let meant = 0;
  let glided = -GLIDE; // when the page last began to glide
  let change: ViewTransition | undefined; // the crossfade under way

  const pale = (): void => {
    for (const word of words) word.classList.toggle('is-back', Boolean(pointed) && word !== pointed);
  };
  const place = (): void => {
    const works = worksOf(kept);
    cards.forEach((card, n) => {
      const cell = card.parentElement as HTMLElement;
      const at = works.indexOf(card.dataset.mark ?? '');
      const third = Boolean(kept) && (at < 0 ? works.length === 2 : works.length === 3);
      cell.style.order = kept ? String(at < 0 ? 10 + n : at) : '';
      cell.style.gridColumn = kept && wide.matches ? `span ${third ? 2 : 3}` : ''; // a phone: the order alone
      cell.classList.toggle('is-third', third);
    });
    for (const word of words) word.setAttribute('aria-pressed', String(word === kept));
    pale();
  };
  const leave = (): void => {
    clearTimeout(meant);
    pointed = undefined;
    pale();
  };
  const first = (word: HTMLElement): void => {
    if (word === kept) return pale();
    kept = word;
    try {
      sessionStorage.setItem(KEY, nameOf(word));
    } catch {
      /* storage blocked: Back starts at rest */
    }
    if (!('startViewTransition' in document) || reducedMotion() || root.dataset.nav) return place();
    root.dataset.nav = 'sort'; // the works alone crossfade, and the pointer stays itself (hero.css, pointer.css)
    const now = document.startViewTransition(place);
    change = now;
    now.ready.catch(() => {});
    const done = (): void => {
      change = undefined;
      if (root.dataset.nav === 'sort') delete root.dataset.nav;
      if (pointed && !pointed.matches(':hover')) leave(); // left meanwhile
    };
    now.finished.then(done, done);
  };
  /** Down until the first row and its names are whole in the window, and no further than its top. */
  const go = (): void => {
    if (signal.aborted) return;
    const works = worksOf(kept);
    const rows = cards.filter((card) => works.includes(card.dataset.mark ?? '')).map((card) => card.getBoundingClientRect().bottom);
    const header = document.querySelector('.site-header')?.getBoundingClientRect().height ?? 0;
    const by = Math.min(Math.max(...rows) + 24 - innerHeight, grid.getBoundingClientRect().top - header - 12);
    if (by <= 4) return;
    glided = performance.now();
    scrollBy({ top: by, behavior: reducedMotion() ? 'auto' : 'smooth' });
  };

  for (const word of words) {
    word.setAttribute('role', 'button');
    word.setAttribute('aria-label', nameOf(word));
    word.tabIndex = 0;
    const press = (e: Event): void => {
      e.preventDefault();
      clearTimeout(meant);
      first(word);
      if (change) change.finished.then(go, go);
      else go();
    };
    word.addEventListener('click', press, { signal });
    word.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') press(e); }, { signal });
    word.addEventListener('pointerenter', (e) => {
      if (e.pointerType !== 'mouse') return;
      clearTimeout(meant);
      meant = window.setTimeout(() => {
        pointed = word;
        first(word);
      }, MEANT);
    }, { signal });
    word.addEventListener('pointerleave', (e) => {
      if (e.pointerType !== 'mouse') return;
      clearTimeout(meant);
      if (!change) leave(); // during a crossfade the browser says so of a pointer that has not moved
    }, { signal });
  }
  grid.addEventListener('click', (e) => {
    if (e.detail === 0 || performance.now() - glided > GLIDE) return; // (0: a key's)
    e.preventDefault();
    e.stopPropagation();
  }, { capture: true, signal });
  wide.addEventListener('change', place, { signal });

  try {
    const before = sessionStorage.getItem(KEY);
    if (traverse) kept = words.find((word) => nameOf(word) === before);
    if (!kept) sessionStorage.removeItem(KEY);
  } catch {
    /* storage blocked */
  }
  place();

  return () => {
    stop.abort();
    clearTimeout(meant);
  };
});
