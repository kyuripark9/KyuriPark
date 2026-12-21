// The phone's menu. Opening and closing is one function, setMenu().
//
// It opens as the dot curtain (curtain.ts, the one the page transitions use): the menu widens out
// of the Menu button as a circle, with the band of dots on its edge, and is readable as soon as the
// band has passed (the links nearest the button first). Closing runs the same the other way, and
// a tap during either turns it round where it is. Where the engine is not in memory yet, or
// motion is reduced, it is a 200 ms fade (.menu.is-fade in components.css).
//
// What a keyboard or a screen reader needs happens at once, whatever the curtain is doing: the
// button's state and name, the page behind made inert, and the focus moved. <html data-menu> is
// what shows it and locks the page's scroll.
import { onPage } from '../lifecycle';
import { clearCurtain, sweep } from './curtain';

const SWEEP = 340;

const root = document.documentElement;
const button = () => document.querySelector<HTMLButtonElement>('.hd-menu');
const menu = () => document.getElementById('menu');
/** The curtain's animation while it runs. */
let run: Animation | undefined;

export const menuOpen = (): boolean => button()?.getAttribute('aria-expanded') === 'true';

/** The curtain has finished, either way: the menu stays shown only if it is open. */
function settle(): void {
  if (!menuOpen()) root.removeAttribute('data-menu');
  run?.cancel();
  run = undefined;
}

/** Open or close the menu. `instant`: with no curtain and no fade (the page is leaving). */
export function setMenu(open: boolean, instant = false): void {
  const toggle = button();
  const panel = menu();
  if (!toggle || !panel || open === menuOpen()) return;
  toggle.setAttribute('aria-expanded', String(open));
  toggle.textContent = open ? 'Close' : 'Menu';
  // Only the header and the menu can be reached while it is open.
  for (const part of document.querySelectorAll<HTMLElement>('.skip, main, footer')) part.inert = open;

  if (instant) {
    clearCurtain();
    settle();
  } else if (run?.playState === 'running') {
    run.reverse(); // turned round where it is; the band follows
  } else {
    // The circle widens from the button, and closes back into it.
    const box = toggle.getBoundingClientRect();
    const at = { x: box.left + box.width / 2, y: box.top + box.height / 2 };
    const own = panel.getBoundingClientRect();
    run = sweep(panel, at, { duration: SWEEP, offset: { x: own.left, y: own.top } });
    if (run) {
      if (!open) run.reverse();
      run.onfinish = settle;
    }
  }
  panel.classList.toggle('is-fade', !run && !instant);
  if (open) root.dataset.menu = '';
  else if (!run) root.removeAttribute('data-menu');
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
  // A destination on this site is a page transition: its curtain covers the menu, and the menu
  // goes with the page under it. Anything else (the resume, a mail, another site, or a place on
  // this same page, such as /#work from Home, where no page swaps) closes it.
  panel.addEventListener(
    'click',
    (event) => {
      const link = (event.target as Element).closest('a');
      if (!link) return;
      const samePage = link.origin === location.origin && link.pathname === location.pathname && link.hash !== '';
      if (link.origin !== location.origin || link.hasAttribute('data-astro-reload') || samePage) setMenu(false);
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
  wide.addEventListener('change', () => wide.matches && setMenu(false, true), { signal });

  return () => {
    // The page is leaving: under the transition's curtain, or in its crossfade.
    setMenu(false, true);
    root.removeAttribute('data-menu');
    stop.abort();
  };
});
