// The live intro and its hand-off (brief 5.2), and the 600 ms nod on later page loads.
// Loaded on every page by Base.astro; it holds neither the engine nor the story, only who starts.
//
// THE CONTRACT, for everything else on the site
//   - While the intro plays, <html data-intro="playing">. When it ends (played out, skipped, or
//     given up on) the attribute is removed and document gets an "intro:done" event. On a page
//     view with no intro the event is sent once anyway, a moment after the page's scripts have
//     set themselves up. So: check the attribute; if it is "playing", wait for the event.
//   - It plays on a full load of Home, once per session: sessionStorage "intro" is "seen" from
//     the moment it is decided (the inline script in src/pages/index.astro). ?intro plays it
//     again. Never with Save-Data; with reduced motion it is one still frame (./live.ts).
//   - A page reached through the router never plays it: the visitor is already inside.
//   - On every other full load, on any page, the header's magpie flaps once (./nod.ts).
//   - window.__intro.at holds the times things happened (performance.now()), for the lab.
//
// Dev only: ?intro-block leaves the engine unreachable (the 1.2 s fallback shows), and
// ?intro-late=600 holds it back that many ms.
import { onPage, reducedMotion, saveData } from '../lifecycle';
import type { Field } from '@/dotfield';
import type { Boot, Intro } from './live';

declare global {
  interface Window {
    __intro?: Boot;
  }
}

/** Keys that are no one's business: a modifier by itself. */
const QUIET = /^(Shift|Control|Alt|AltGraph|Meta|CapsLock|Fn|OS|Dead|Unidentified)$/;
/** Keys that would scroll the page under the night. */
const SCROLLS = /^( |Spacebar|PageUp|PageDown|Home|End|Arrow(Up|Down|Left|Right))$/;

let fresh = true; // the first page view of this document: a full load

const announce = (): void => {
  document.dispatchEvent(new Event('intro:done'));
};

/** The engine, beside the story. Both are fetched at once, and neither is part of the first load. */
function fetchParts(): Promise<[typeof import('./live'), typeof import('@/dotfield')]> {
  const parts = Promise.all([import('./live'), import('@/dotfield')]);
  if (!import.meta.env.DEV) return parts;
  const query = new URLSearchParams(location.search);
  if (query.has('intro-block')) return new Promise(() => undefined);
  const late = Number(query.get('intro-late'));
  return late > 0 ? new Promise((resolve) => setTimeout(resolve, late)).then(() => parts) : parts;
}

onPage(() => {
  const root = document.documentElement;
  const first = fresh;
  fresh = false;
  const boot = window.__intro;

  if (!first || !boot || root.dataset.intro !== 'playing') {
    // Nothing plays on this page view. Say so once every script of the page has set itself up.
    const said = setTimeout(announce, 0);
    const still = first && !boot ? nod() : undefined;
    return () => {
      clearTimeout(said);
      still?.();
    };
  }

  const guard = new AbortController();
  const on = { signal: guard.signal, capture: true } as const;
  const loud = { ...on, passive: false } as const;
  let live: Intro | undefined;
  let field: Field | undefined;
  let watch = 0;
  let popped = false; // the burst has begun
  let landed = false; // the dots are on the logo and on POP!: the page may scroll, and a click is the page's again
  let over = false;
  let wheelAt = -1e9;

  const finish = (): void => {
    if (over) return;
    over = true;
    guard.abort();
    clearInterval(watch);
    if (root.dataset.intro === 'playing') {
      delete root.dataset.intro;
      delete root.dataset.night;
      announce();
    }
  };
  /** A click, a tap, a key or the wheel: POP at once. Before the engine has come: no intro at all. */
  const act = (): void => {
    if (popped) return;
    popped = true;
    if (live) {
      live.pop();
    } else {
      boot.lift(); // the night fades (200 ms) and the page is there; it says "intro:done" itself
      finish();
    }
  };

  // Already asked to get on with it, before this script was here to listen.
  if (boot.early) act();

  // Nothing scrolls the page under the night, nor while the dots fly to their places (half a
  // second): the hand-off happens at the top of the page, in view.
  addEventListener(
    'wheel',
    (event) => {
      // The gesture that popped it keeps sending for a second: that is not a scroll of the page.
      if (landed && event.timeStamp - wheelAt > 160) return;
      wheelAt = event.timeStamp;
      event.preventDefault();
      event.stopPropagation(); // nor does a smooth scroller hear of it
      act();
    },
    loud,
  );
  // A finger squishes the persimmon and scrolls nothing; lifted (after a tap or a drag), it pops
  // it. The lift is the one that pops, not the click a tap makes after it: that is cancelled, so
  // whatever lay under the finger is not opened.
  addEventListener(
    'touchmove',
    (event) => {
      if (landed) return;
      event.preventDefault();
      event.stopPropagation();
    },
    loud,
  );
  addEventListener(
    'touchend',
    (event) => {
      if (popped) return;
      event.preventDefault();
      act();
    },
    loud,
  );
  addEventListener(
    'click',
    (event) => {
      // Until the light has opened, a click is a skip: whatever lies under the night (or under
      // the dots flying home) was not what was meant.
      if (landed) return;
      event.preventDefault();
      event.stopPropagation();
      act();
    },
    on,
  );
  addEventListener(
    'keydown',
    (event) => {
      if (QUIET.test(event.key) || event.metaKey || event.ctrlKey || event.altKey) return;
      // Tab and the rest do what they always do. A key that scrolls waits for the dots to land,
      // and the key that popped it, still held, scrolls nothing.
      if (SCROLLS.test(event.key) && (!landed || event.repeat)) event.preventDefault();
      act();
    },
    on,
  );
  // Given up on before the engine came (the inline script's 1.2 s): nothing is left to guard.
  document.addEventListener('intro:done', finish, { signal: guard.signal });

  if (over) return; // nothing to fetch: the night is lifting
  void fetchParts()
    .then(([story, engine]) => {
      if (over || root.dataset.intro !== 'playing') return; // too late, or the page has left
      field = engine.dotfield(); // throws where a canvas gives no context at all
      boot.live = true;
      live = story.play(field, boot, {
        popped: () => (popped = true),
        landed: () => (landed = true),
        done: finish,
      });
      // Whatever goes wrong, nobody is left in the night: after seven seconds in view (the
      // story takes three) it is taken away.
      let seen = 0;
      watch = window.setInterval(() => {
        if (document.hidden || (seen += 1) < 7) return;
        live?.stop();
        finish();
      }, 1000);
    })
    .catch(() => {
      // No engine, or it failed as it began: the night lifts and the page is there.
      if (over || live) return;
      field?.flood.set({ alpha: 0 });
      boot.lift();
      finish();
    });

  return () => {
    live?.stop();
    finish();
  };
});

/** On a load with no intro: the header's magpie flaps once, when the engine has come. Returns the way to call it off. */
function nod(): () => void {
  if (reducedMotion() || saveData()) return () => undefined;
  let gone = false;
  let undo: (() => void) | undefined;
  let painted = 0;
  const go = (): void => {
    if (gone) return;
    void import('./nod')
      .then((m) => m.nod(painted, () => gone))
      .then((stop) => {
        undo = stop;
        if (gone) stop();
      })
      .catch(() => undefined); // no engine: the still logo is the logo
  };
  // After the first paint, and not in the way of anything the page is doing.
  const idle = (window as Window & { requestIdleCallback?: (run: () => void, options?: { timeout: number }) => number }).requestIdleCallback;
  requestAnimationFrame((now) => {
    painted = now;
    if (idle) idle(go, { timeout: 500 });
    else setTimeout(go, 60);
  });
  return () => {
    gone = true;
    undo?.();
  };
}
