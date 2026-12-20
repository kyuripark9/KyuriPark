// The gate of a locked work (components/work/LockSlot.astro).
//
// The opening itself is the old site's: /legacy/lock.js, byte for byte (PBKDF2-SHA256, each
// file's HMAC checked, AES-256-CTR, nothing stored). This script only lets it live here:
//
// 1. lock.js is a classic script that sets itself up once, for the page it finds. Under the
//    ClientRouter a page can arrive without a page load, so the script is run again for every
//    view of a locked page: a fresh <script src="/legacy/lock.js"> each time, after the gate is
//    in the document. (The router itself runs an external script once a visit and never again.)
// 2. Its waiting screen asks window.siteFlight for a bird: ./wait gives it the site's own.
// 3. When it has put the sealed page in the gate's place it says "lock:opened": the old markup is
//    dressed in the site's classes (./dress), the keyboard is moved to it and a screen reader is
//    told.
// 4. From the first password tried, every way out of the page is a full page load, not a swap:
//    the browser then drops the keys and the opened pictures with the document, an opening still
//    under way cannot land on the next page, and lock.js's own guard for the Back button (the
//    page is hidden as it leaves and reloaded, locked, if the browser brings it back) works as
//    it did. Until a password is tried the page is like any other.
import { onPage } from '@/scripts/lifecycle';
import { dress } from './dress';
import { siteFlight, warm, type SiteFlight } from './wait';

declare global {
  interface Window {
    siteFlight?: SiteFlight;
  }
}

const LOCK = '/legacy/lock.js';

onPage(() => {
  const gate = document.querySelector<HTMLElement>('.lock[data-lock]');
  const blocks = gate?.closest<HTMLElement>('.project-blocks');
  // Without Web Crypto (a page not on https) lock.js does nothing either: the sentence and the
  // mailto are all there is.
  if (!gate || !blocks || !window.crypto?.subtle) return;

  const stop = new AbortController();
  const { signal } = stop;
  let tried = false;

  window.siteFlight = siteFlight;
  const script = document.createElement('script');
  script.src = LOCK;
  document.head.append(script);

  gate.addEventListener('submit', () => (tried = true), { capture: true, signal });
  // the waiting screen's bird, on its way before it is wanted
  gate.addEventListener('focusin', () => void warm().catch(() => {}), { once: true, signal });

  document.addEventListener(
    'lock:opened',
    () => {
      dress(blocks);
      // In the next frame, when the new page has been laid out anyway: asked for here, the focus
      // would lay it out at once, inside lock.js's own task.
      requestAnimationFrame(() => {
        blocks.focus({ preventScroll: true });
        const said = blocks.querySelector('[data-nb]');
        if (said) said.textContent = 'The case study is open.';
      });
    },
    { signal },
  );

  // Prevented, the router hands the navigation to the browser: a page load.
  document.addEventListener('astro:before-preparation', (event) => tried && event.preventDefault(), { signal });

  return () => {
    stop.abort();
    script.remove();
  };
});
