// The intro's contract, and the 600 ms nod. Loaded on every page by Base.astro.
//
// The live intro of round 2 is retired: Home opens with its story now, scroll-scrubbed
// (src/scripts/about/story.ts), which plays over the page rather than in front of it, so nothing
// has to wait for it. What others listen for is kept, so none of them needs to change:
//   - <html data-intro="playing"> is never set any more;
//   - document still hears "intro:done" once a page view, a moment after the page's scripts
//     have set themselves up. So "if data-intro is playing, wait for intro:done" just goes on.
//
// The nod: on a full load, the header's magpie flaps once (./nod.ts). Not on Home while its
// story stage is up (html[data-story]): the story's own magpie is the welcome there.
import { onPage, reducedMotion, saveData } from '../lifecycle';

let fresh = true; // the first page view of this document: a full load

onPage(() => {
  const first = fresh;
  fresh = false;
  const said = setTimeout(() => document.dispatchEvent(new Event('intro:done')), 0);
  const still = first ? nod() : undefined;
  return () => {
    clearTimeout(said);
    still?.();
  };
});

/** The header's magpie flaps once, when the engine has come. Returns the way to call it off. */
function nod(): () => void {
  if (reducedMotion() || saveData()) return () => undefined;
  let gone = false;
  let undo: (() => void) | undefined;
  let painted = 0;
  const go = (): void => {
    if (gone || document.documentElement.hasAttribute('data-story')) return;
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
