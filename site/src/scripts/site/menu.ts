// The phone's menu. Opening and closing is one function, setMenu(): the next round swaps its plain
// 200 ms fade (in components.css, on html[data-menu]) for the dot curtain, here and nowhere else.
import { onPage } from '../lifecycle';

const button = () => document.querySelector<HTMLButtonElement>('.hd-menu');
const menu = () => document.getElementById('menu');

export const menuOpen = (): boolean => document.documentElement.hasAttribute('data-menu');

export function setMenu(open: boolean): void {
  const toggle = button();
  const panel = menu();
  if (!toggle || !panel || open === menuOpen()) return;
  document.documentElement.toggleAttribute('data-menu', open); // the fade and the scroll lock
  toggle.setAttribute('aria-expanded', String(open));
  toggle.textContent = open ? 'Close' : 'Menu';
  // Only the header and the menu can be reached while it is open.
  for (const part of document.querySelectorAll<HTMLElement>('.skip, main, footer')) part.inert = open;
  if (open) panel.querySelector<HTMLElement>('a')?.focus();
  else if (panel.contains(document.activeElement)) toggle.focus();
}

onPage(() => {
  const toggle = button();
  const panel = menu();
  if (!toggle || !panel) return;
  const stop = new AbortController();
  const { signal } = stop;

  toggle.addEventListener('click', () => setMenu(!menuOpen()), { signal });
  // A destination closes it at once, also when it is the page already open.
  panel.addEventListener(
    'click',
    (event) => {
      if ((event.target as Element).closest('a')) setMenu(false);
    },
    { signal },
  );
  document.addEventListener(
    'keydown',
    (event) => {
      if (!menuOpen()) return;
      if (event.key === 'Escape') {
        setMenu(false);
        toggle.focus();
        return;
      }
      if (event.key !== 'Tab') return;
      // Focus goes round the header and the menu, and nowhere else.
      const stops = [
        ...document.querySelectorAll<HTMLElement>('.hd a, .hd button'),
        ...panel.querySelectorAll<HTMLElement>('a'),
      ].filter((el) => el.getClientRects().length > 0);
      const first = stops[0];
      const last = stops[stops.length - 1];
      if (!first || !last) return;
      const at = document.activeElement;
      if (event.shiftKey && at === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && at === last) {
        event.preventDefault();
        first.focus();
      }
    },
    { signal },
  );
  // The menu is the phone's: a window grown past 640 px has the header's links again.
  const wide = matchMedia('(min-width: 640px)');
  wide.addEventListener('change', () => wide.matches && setMenu(false), { signal });

  return () => {
    setMenu(false);
    stop.abort();
  };
});
