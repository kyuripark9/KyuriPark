// The shelf in a sealed page: sets of four pictures in one place, and over them the names to choose by.
// The next set wipes up over the last, a picture at a time. It goes on by itself while it is seen, until
// a name is chosen; held while it is pointed at, and never with reduced motion.
import { onPage, reducedMotion } from '../lifecycle';

const STAY = 4200; // ms

onPage(() => {
  const stop = new AbortController();
  const { signal } = stop;
  let timer = 0;
  let watch: IntersectionObserver | undefined;

  const start = (): void => {
    const shelf = document.querySelector<HTMLElement>('[data-shelf]');
    if (!shelf) return;
    const names = [...shelf.querySelectorAll<HTMLInputElement>('input[type="radio"]')];
    const sets = [...shelf.querySelectorAll<HTMLElement>('.nbc-set')];
    let at = 0;
    let seen = false;
    let held = false;

    const show = (next: number): void => {
      if (next === at) return;
      sets.forEach((set, i) => {
        set.classList.toggle('is-on', i === next);
        set.classList.toggle('is-was', i === at);
        set.toggleAttribute('aria-hidden', i !== next);
        if (i !== next) set.setAttribute('aria-hidden', 'true');
      });
      at = next;
      const name = names[at];
      if (name) name.checked = true;
    };
    /** Its four pictures are open. */
    const ready = (i: number): boolean =>
      [...(sets[i]?.querySelectorAll('img') ?? [])].every((img) => img.src && img.complete);

    names.forEach((name, i) =>
      name.addEventListener('change', () => {
        clearInterval(timer);
        show(i);
      }, { signal }),
    );
    if (reducedMotion()) return;
    shelf.addEventListener('pointerenter', (e) => (held = e.pointerType === 'mouse'), { signal });
    shelf.addEventListener('pointerleave', () => (held = false), { signal });
    watch = new IntersectionObserver(([entry]) => (seen = !!entry?.isIntersecting), { threshold: 0.4 });
    watch.observe(shelf);
    timer = window.setInterval(() => {
      const next = (at + 1) % sets.length;
      if (seen && !held && !document.hidden && !shelf.contains(document.activeElement) && ready(next)) show(next);
    }, STAY);
  };

  document.addEventListener('lock:opened', start, { signal });
  return () => {
    stop.abort();
    clearInterval(timer);
    watch?.disconnect();
  };
});
