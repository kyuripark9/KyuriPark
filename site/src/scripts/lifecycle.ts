// Client scripts under Astro's ClientRouter. A page's scripts run once, but pages come and go
// without a full load, so every script sets itself up per page and cleans up when the page leaves:
//
//   import { onPage, reducedMotion } from '@/scripts/lifecycle';
//
//   onPage(() => {
//     const plates = document.querySelectorAll<HTMLElement>('.plate');
//     if (!plates.length) return;                  // setup runs on every page: bail when it is not yours
//     const stop = new AbortController();
//     for (const plate of plates) plate.addEventListener('pointerenter', play, { signal: stop.signal });
//     return () => stop.abort();                   // called on the next astro:before-swap
//   });
//
// When setup runs:
//   - on the first page of a visit, as soon as the document is parsed (not at window "load", which
//     is when astro:page-load first fires: that waits for every picture);
//   - after every navigation, on astro:page-load;
//   - at once, if onPage is called when the page is already up (a script first loaded by a later page).
// Each setup runs once per page view. Its cleanup runs on astro:before-swap, before the old page
// is taken away. Elements kept with transition:persist outlive the swap: set those up idempotently.

export type Cleanup = () => void;
export type Setup = () => void | Cleanup;

interface Entry {
  setup: Setup;
  /** The page view this setup last ran for. */
  ranFor: number;
}

const entries: Entry[] = [];
let cleanups: Cleanup[] = [];
let view = 0; // goes up by one at every swap
let ready = false; // the current page's DOM is in place
let listening = false;

function run(entry: Entry): void {
  if (entry.ranFor === view) return;
  entry.ranFor = view;
  try {
    const cleanup = entry.setup();
    if (typeof cleanup === 'function') cleanups.push(cleanup);
  } catch (error) {
    console.error('[onPage] setup failed', error);
  }
}

function runAll(): void {
  ready = true;
  // A setup may call onPage itself: the list can grow while it is walked.
  for (let i = 0; i < entries.length; i += 1) {
    const entry = entries[i];
    if (entry) run(entry);
  }
}

function leave(): void {
  const leaving = cleanups;
  cleanups = [];
  ready = false;
  view += 1;
  for (const cleanup of leaving) {
    try {
      cleanup();
    } catch (error) {
      console.error('[onPage] cleanup failed', error);
    }
  }
}

function listen(): void {
  if (listening || typeof document === 'undefined') return;
  listening = true;
  document.addEventListener('astro:before-swap', leave);
  document.addEventListener('astro:page-load', runAll);
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', runAll, { once: true });
  } else {
    ready = true;
  }
}

/**
 * Run setup once for every page view, and its returned cleanup (if any) when that page leaves.
 * Safe to call from any module script, any number of times.
 */
export function onPage(setup: Setup): void {
  if (typeof document === 'undefined') return; // imported on the server by mistake: do nothing
  listen();
  const entry: Entry = { setup, ranFor: -1 };
  entries.push(entry);
  if (ready) run(entry);
}

const query = (media: string): boolean =>
  typeof matchMedia === 'function' && matchMedia(media).matches;

/** The visitor asked for less motion. Read live: call it when you are about to move something. */
export const reducedMotion = (): boolean => query('(prefers-reduced-motion: reduce)');

/** A mouse or trackpad that can hover: the cursor dot, hover loops. False on touch. */
export const finePointer = (): boolean => query('(hover: hover) and (pointer: fine)');

/** The visitor asked to save data: do not start videos or fetch what was not asked for. */
export function saveData(): boolean {
  if (typeof navigator === 'undefined') return false;
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  return connection?.saveData === true || query('(prefers-reduced-data: reduce)');
}
