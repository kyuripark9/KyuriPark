// How one page becomes the next. Astro's ClientRouter does the navigation (the fetch, the swap, the
// history, the scroll); this lets a work's picture travel with it. Every picture of a work carries
// data-morph="<slug>": its tile on Home, its cover, and the small one at the end of the work before
// it. Where both pages show the same work, that frame grows (or shrinks) from one place to the
// other and the rest crossfades. Anywhere else, or if the arriving picture is not decoded in time,
// the pages only crossfade. Timings are in styles/transitions.css. With reduced motion, or without
// view transitions, the pages simply swap.
//
// Ready before the click: when the pointer or the keyboard reaches a link to a page of the site, it
// is fetched, and a work's cover decoded; the menu's pages are fetched once this one has rested. The
// click then uses what was fetched and asks the server for nothing.
import type { TransitionBeforePreparationEvent, TransitionBeforeSwapEvent } from 'astro:transitions/client';
import { onPage, reducedMotion, saveData } from './lifecycle';

interface Nav {
  /** The work whose picture travels; none, a crossfade. */
  slug?: string;
  frame?: HTMLElement;
  transition?: ViewTransition;
}

const NAME = 'view-transition-name';
/** The longest a click waits for the arriving picture before the pages crossfade instead. */
const DECODE = 280; // ms

const root = document.documentElement;
let nav: Nav | undefined;
/** Decoded pictures, by address, held so the arriving page paints them in its first frame. */
const pictures = new Map<string, Promise<unknown>>();
/** Pages fetched ahead, by path, as text. */
const pages = new Map<string, Promise<string>>();

const wait = (ms: number): Promise<false> => new Promise((done) => setTimeout(() => done(false), ms));
const slugOf = (url: URL): string | undefined => /^\/work\/([^/]+)\/$/.exec(url.pathname)?.[1];

/** Once the page on its way has arrived and nothing moves any more; at once, if none is. */
export const arrived = (): Promise<unknown> => nav?.transition?.finished.catch(() => {}) ?? Promise.resolve();

/** The frame of a work on a page. Its cover comes first: a page never shows its own work twice. */
const frameOf = (doc: Document, slug?: string): HTMLElement | undefined =>
  (slug && doc.querySelector<HTMLElement>(`[data-morph="${CSS.escape(slug)}"]`)) || undefined;

/** Enough of it shows to be worth travelling to or from. */
function inView(el: Element): boolean {
  const { top, bottom, width, height } = el.getBoundingClientRect();
  return width > 0 && Math.min(bottom, innerHeight) - Math.max(top, 0) >= Math.min(96, height);
}

/** Decode what a frame shows first: its pictures, or its films' stills. */
async function decode(frame: Element): Promise<true> {
  const jobs: Promise<unknown>[] = [];
  for (const { poster } of frame.querySelectorAll('video')) {
    if (!poster) continue;
    if (!pictures.has(poster)) {
      const still = new Image();
      still.src = poster;
      pictures.set(poster, still.decode().then(() => still, () => pictures.delete(poster)));
    }
    jobs.push(pictures.get(poster) ?? Promise.resolve());
  }
  for (const img of frame.querySelectorAll('img')) {
    const copy = document.importNode(img.closest('picture') ?? img, true);
    const twin = copy instanceof HTMLImageElement ? copy : copy.querySelector('img');
    if (!twin) continue;
    twin.loading = 'eager';
    jobs.push(twin.decode().then(() => pictures.set(twin.currentSrc, Promise.resolve(copy)), () => {}));
  }
  await Promise.all(jobs);
  return true;
}

/** On a link to a page of the site: that page and, for a work, its cover's picture. */
function prime(target: EventTarget | null): void {
  const link = target instanceof Element ? target.closest('a') : null;
  if (!link || link.origin !== location.origin || !link.pathname.endsWith('/') || saveData()) return;
  const { pathname } = link;
  if (pages.has(pathname) || pathname === location.pathname) return;
  const page = fetch(pathname).then((response) => {
    if (!response.ok || response.redirected) throw new Error(`${pathname}: ${response.status}`);
    return response.text();
  });
  pages.set(pathname, page);
  const slug = slugOf(new URL(link.href));
  page.then(
    (html) => {
      const frame = slug && frameOf(new DOMParser().parseFromString(html, 'text/html'), slug);
      if (frame) void decode(frame);
    },
    () => pages.delete(pathname), // the click asks again
  );
}
for (const type of ['pointerover', 'pointerdown', 'focusin']) {
  document.addEventListener(type, (event) => prime(event.target), { passive: true });
}
// A page fetched ahead is used as it is. One the router would treat apart (other styles) is left to it.
document.addEventListener('astro:before-preparation', (e) => {
  const event = e as TransitionBeforePreparationEvent;
  const page = event.formData || event.to.search || import.meta.env.DEV ? undefined : pages.get(event.to.pathname);
  if (!page) return;
  const load = event.loader;
  event.loader = async () => {
    const html = await page.catch(() => '');
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const styled = [...doc.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]')].every((link) =>
      document.querySelector(`link[rel="stylesheet"][href="${link.getAttribute('href')}"]`),
    );
    if (!html || !styled) return load();
    for (const el of doc.querySelectorAll('noscript')) el.remove(); // as the router does: the parser reads them as markup
    event.newDocument = doc;
  };
});

/** The menu's pages, once this one has loaded and rested. */
const REST = 1200; // ms
onPage(() => {
  let timer = 0;
  const rest = (): void => {
    timer = window.setTimeout(() => document.querySelectorAll('.site-nav:not([inert]) a').forEach(prime), REST);
  };
  if (document.readyState === 'complete') rest();
  else addEventListener('load', rest, { once: true });
  return () => {
    clearTimeout(timer);
    removeEventListener('load', rest);
  };
});

// A work is made ready once most of its picture shows: a finger gives no notice before it taps, and a
// quick hand on a mouse gives little.
onPage(() => {
  const seen = new IntersectionObserver(
    (entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        seen.unobserve(target);
        prime(target);
      }
    },
    { threshold: 0.6 },
  );
  const start = (): void => document.querySelectorAll('a [data-morph]').forEach((frame) => seen.observe(frame));
  if (document.readyState === 'complete') start();
  else addEventListener('load', start, { once: true });
  return () => {
    removeEventListener('load', start);
    seen.disconnect();
  };
});

// A player gets its controls once its page has arrived: Safari builds them as it is put in the page,
// some 20 ms in the transition's first frame.
const SETTLED = 250; // ms
document.addEventListener('astro:before-swap', (e) => {
  const players = [...(e as TransitionBeforeSwapEvent).newDocument.querySelectorAll<HTMLVideoElement>('video[controls]')];
  if (!players.length) return;
  for (const player of players) {
    player.removeAttribute('controls');
    player.dataset.controls = '';
  }
  const give = (): void => {
    for (const player of document.querySelectorAll<HTMLVideoElement>('video[data-controls]')) {
      player.controls = true;
      delete player.dataset.controls;
    }
  };
  document.addEventListener('astro:page-load', () => void arrived().then(() => setTimeout(give, SETTLED)), { once: true });
});

/** Cut a transition short: it jumps to its end. */
function skip(transition?: ViewTransition): void {
  transition?.ready.catch(() => {});
  transition?.skipTransition();
}

function settle(): void {
  const was = nav;
  if (!was) return;
  nav = undefined;
  skip(was.transition);
  for (const el of document.querySelectorAll<HTMLElement>(`[style*="${NAME}"]`)) el.style.removeProperty(NAME);
  root.removeAttribute('data-nav');
}

// The arriving page is there at once: Home's and Archive's own fade is for a first visit only.
document.addEventListener('astro:after-swap', () => root.classList.add('is-arrived'));

if ('startViewTransition' in document) {
  document.addEventListener('astro:before-preparation', (e) => {
    const event = e as TransitionBeforePreparationEvent;
    settle();
    if (reducedMotion()) return;
    // The work being opened, if this page shows it; else the work being left.
    const going = slugOf(event.to);
    const slug = frameOf(document, going) ? going : slugOf(event.from);
    const frame = frameOf(document, slug);
    const here: Nav = slug && frame && inView(frame) ? { slug, frame } : {};
    nav = here;
    frame?.style.setProperty(NAME, here.slug ? 'morph' : '');
    root.dataset.nav = here.slug ? 'morph' : 'fade';

    const load = event.loader;
    event.loader = async () => {
      await load();
      if (nav !== here) return; // a newer navigation has taken over
      if (event.defaultPrevented || event.signal.aborted) return settle();
      if (!here.slug) return;
      const target = frameOf(event.newDocument, here.slug);
      const ready = target ? await Promise.race([decode(target), wait(DECODE)]) : false;
      if (nav !== here || ready) return;
      here.frame?.style.removeProperty(NAME);
      delete here.slug;
      root.dataset.nav = 'fade';
    };
  });

  let target: HTMLElement | undefined;
  document.addEventListener('astro:before-swap', (e) => {
    const event = e as TransitionBeforeSwapEvent;
    const here = nav;
    if (!here) return;
    // <html>'s attributes are replaced with the arriving page's: it carries the mark from the start.
    event.newDocument.documentElement.dataset.nav = here.slug ? 'morph' : 'fade';
    target = frameOf(event.newDocument, here.slug);
    target?.style.setProperty(NAME, 'morph');
    for (const img of target?.querySelectorAll('img') ?? []) {
      img.loading = 'eager';
      img.decoding = 'sync';
    }
    if (target) event.newDocument.querySelector<HTMLElement>('.cover-bar')?.style.setProperty(NAME, 'cover-title');
    here.transition = event.viewTransition;
    const done = (): void => {
      if (nav !== here) return;
      delete here.transition;
      settle();
    };
    event.viewTransition.finished.then(done, done);
  });

  // The arriving page is laid out and scrolled to its place: a frame out of view stays put.
  document.addEventListener('astro:after-swap', () => {
    if (nav && target && !inView(target)) target.style.removeProperty(NAME);
    target = undefined;
  });

  // While a transition runs every press lands on <html>. It ends the transition there and then, and
  // its click is handed to what lies under it on the page that has arrived.
  let cut = false;
  document.addEventListener(
    'pointerdown',
    (event) => {
      cut = event.target === root && nav?.transition !== undefined;
      if (cut) skip(nav?.transition);
    },
    { capture: true, passive: true },
  );
  document.addEventListener(
    'click',
    (event) => {
      if (!cut) return;
      cut = false;
      if (event.target !== root || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const { clientX, clientY } = event;
      requestAnimationFrame(() => {
        const under = document.elementFromPoint(clientX, clientY);
        if (!under || under === root) return;
        under.dispatchEvent(
          new MouseEvent('click', { bubbles: true, cancelable: true, composed: true, clientX, clientY, view: window }),
        );
      });
    },
    true,
  );
}
