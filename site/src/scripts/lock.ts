// The gate of a sealed work (components/work/Lock.astro).
//
// 1. lock.js is a classic script that sets itself up once, for the page it finds. Under the router a
//    page can arrive without a page load, so it is run again for every view of a locked page.
// 2. Its waiting screen asks window.siteFlight for the magpie (flight.js).
// 3. From the first password tried, every way out of the page is a full page load, not a swap: the
//    browser then drops the keys and the opened pictures with the document, and lock.js's own guard
//    for the Back button works as it did.
import { siteFlight } from './flight.js';
import { onPage } from './lifecycle';

declare global {
  interface Window {
    siteFlight?: typeof siteFlight;
  }
}

onPage(() => {
  const gate = document.querySelector<HTMLElement>('.lock[data-lock]');
  if (!gate || !window.crypto?.subtle) return;
  const stop = new AbortController();
  const { signal } = stop;
  let tried = false;

  window.siteFlight = siteFlight;
  const script = document.createElement('script');
  script.src = '/legacy/lock.js';
  document.head.append(script);

  gate.addEventListener('submit', () => (tried = true), { capture: true, signal });
  // Prevented, the router hands the navigation to the browser: a page load.
  document.addEventListener('astro:before-preparation', (event) => tried && event.preventDefault(), { signal });

  return () => {
    stop.abort();
    script.remove();
  };
});
