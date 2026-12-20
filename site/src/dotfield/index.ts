// THE DOT FIELD
//
// One renderer for every dot on the site: the logo, the intro and its hand-off, the cursor, the
// curtain, the 404, About's chapters and the pictures that resolve out of halftone. It draws into
// the one fixed canvas the layout keeps across pages (<canvas id="dotfield">; it makes one if a
// page has none), in one instanced WebGL2 call (Canvas2D where there is no WebGL2). It holds at
// most 4,000 dots (1,500 in Canvas2D), allocates nothing per frame, and runs no frame at all
// while nothing moves or the tab is hidden.
//
// LOADING. Never import it at the top of a page script: it must not delay the first paint.
//
//   import { onPage } from '@/scripts/lifecycle';
//   onPage(() => {
//     let gone = false;
//     void import('@/dotfield').then(({ dotfield }) => {
//       if (gone) return;                       // the page left before the engine arrived
//       const field = dotfield();               // the one field, made on first call
//       ...
//     });
//     return () => { gone = true; };            // what the page made is released by the field itself
//   });
//
// MAPS are data: import the ones you use (each is 0.2 to 2 KB gzipped; all nine are 5 KB).
//
//   import logo from '@/dotfield/maps/logo.json';              // 20 × 9, 6 wingbeat frames, on the header logo's box
//   import magpie from '@/dotfield/maps/magpie.json';          // 58 × 53, 12 flight frames; palette: 0 its ink, 1 its white
//   import persimmon from '@/dotfield/maps/persimmon.json';    // 50 × 44; palette: 0 the fruit, 1 the calyx
//   import pop from '@/dotfield/maps/pop.json';                // 48 × 16, POP!
//   also: 404, wordmark ("Kyuri Park"), logo-wide, footer-magpie, footer-persimmon.
//   New ones: node scripts/bake-dots.mjs --help. A map written by hand works too:
//   { cols, rows, dot, cells: [[col, row, size, 'rrggbb'?], ...] } or { ..., fps, frames: [cells, ...] }.
//
// THE PITCH. Every dot is drawn at the site's pitch, --dot on :root (field.pitch, in px). A sprite
// takes it by default; a larger figure asks for a whole multiple: { scale: 4 }.
//
// COLOURS are tokens: '--persimmon', '--fg'. Dots with no colour of their own in the map (the
// logo, POP!, the magpie's ink) take the sprite's `color`, by default the page ground's text
// colour (--fg). A map's palette can be replaced index by index with `colors`: the magpie's white
// feathers are white in its map, so on paper give them a grey: { colors: [null, someGrey] };
// on night, { colors: ['--paper', null] } draws its ink in paper and keeps its white.
//
// ─────────────────────────────────────────────────────────────────────────────────────────────
// 1. A SPRITE FROM A MAP                           field.sprite(map, options) → Sprite
//
//   const bird = field.sprite(magpie, { at: 'center', scale: 3, z: 10 });         // there at once
//   const fruit = field.sprite(persimmon, { at: { x: 400, y: 300 }, scale: 3, enter: 'scatter', duration: 700 });
//   await fruit.entered;                           // 'grow', 'scatter' and a point take time; 'place' does not
//   bird.set({ scale: 4, rotation: 0.2, alpha: 0.6, blur: 0, glow: 0.5, color: '--paper' });   // dots spring to it
//   bird.release();                                // give the dots back (safe to call twice)
//
//   blur (out of focus) and glow (a lamp's halo, for dots on night) are WebGL only.
//   bird.wander(2) lets each dot drift 2 px round its place (it keeps the field awake: wander(0) when unseen).
//   Springs: { stiffness: 170, damping: 1 } by default, critically damped, on a fixed 1/120 s step.
//
// 2. A FRAME ANIMATION (the wingbeat)              sprite.play(options) → Promise
//
//   const mark = field.sprite(logo, { at: logoSvg, fit: 'box', z: 20 });
//   await mark.play({ times: 1 });                 // one wingbeat, ends on frame 0, the still
//   void mark.play();                              // loops until mark.stop(); { fps, from, to, yoyo }
//   mark.frame(3);                                 // or show one frame
//   Frames are re-paired cell by cell: a dot whose cell stays lit does not move.
//
// 3. A MORPH                                       sprite.morph(map | null, options) → Promise
//
//   await bird.morph(persimmon, { duration: 650, stagger: 0.35, order: 'angle', pair: 'angle' });
//   await bird.morph(pop, { scale: 2, pair: 'nearest', colors: ['--persimmon'] });   // each dot to its nearest
//   await bird.morph(null, { order: 'out' });                 // into nothing (and morph(map) brings it back)
//   The figure keeps its scale unless the morph names another. Extra dots split off from, or fold
//   into, their neighbours. The promise resolves when the change has run its time; the springs
//   settle a moment later. A morph can start in the middle of another: the dots carry on from
//   where they are.
//
// 4. A SCRUBBED MORPH (About's chapters)           sprite.scrub([maps], options) → { seek(progress) }
//
//   const story = field.sprite(magpie, { at: stage, scale: 3 }).scrub([magpie, persimmon, { map: pop, scale: 2 }]);
//   story.seek(0.5);                               // half way from the magpie to the persimmon
//   story.seek(1.25);                              // a quarter of the way on to POP!
//   Any speed, both directions. Give the sprite { rigid: true } to follow the scroll to the pixel
//   (by default the springs trail it a little, which hides a coarse wheel). Parked on a whole
//   figure (seek(0), seek(1)) its frames can play(); the next seek stops them.
//
// 5. COLOUR OVER TIME (the persimmon ripens)       sprite.tint([stops], options) → { set, to, clear }
//
//   const ripeness = fruit.tint([unripe, '--persimmon', '--ripe'], { only: 0, spread: 0.7 });   // only the fruit
//   await ripeness.to(1, 1800);                    // dot by dot, each a little after the last
//   ripeness.set(0.4);                             // or scrubbed
//
// 6. THE POINTER                                   { pointer: true | { radius, push, light } }
//
//   field.sprite(persimmon, { at: 'center', scale: 3, pointer: { radius: 120, push: 22 } });
//   Dots within the radius are pushed aside and brighten a little; a finger does the same.
//   Costs nothing while the pointer is still. field.pointer is { x, y, active } if you need it.
//   The cursor: field.sprite({ cols: 1, rows: 1, dot: 1, cells: [[0, 0, 1]] }, { at: 'pointer', scale: 3,
//   stiffness: 600, z: 90 }) follows on a spring; cursor.set({ scale: 9 }) grows it over a link.
//
// 7. A BURST, AND HOMING TO DOM TARGETS            sprite.burst(options) → { landed, finished }
//
//   const { landed, finished } = fruit.burst({
//     origin: { x, y },                            // default: the sprite's centre
//     power: 1400, gravity: 2400, drag: 2.6,       // px/s, px/s², 1/s (the defaults)
//     flight: 900,                                 // ms until the last homing dot is exactly in place
//     home: [
//       { to: headerLogoSvg, onLanded: () => headerLogoSvg.classList.add('is-in') },
//       { to: popSvg,        onLanded: () => popSvg.classList.add('is-in') },
//     ],
//   });
//   await landed;                                  // every target has its dots, exactly in place
//   await finished;                                // the rest have fallen away
//
//   A target is an inline SVG (its <circle>s, or a <path> of two-arc dots like the logo's) or any
//   element ({ to: el, map } lays a map in its box; a bare element is filled at the pitch). It is
//   measured every frame, so a target that moves is still hit. Dots land in the target's own
//   size and colour (its computed fill), in focus and with no glow. onLanded is the moment to show
//   the element: the dots stay over it for 80 ms more (hold), then go. Start the element invisible
//   (opacity: 0, not display: none: it must have a box to be measured). The sprite can be used
//   again afterwards (morph(map) grows a new figure).
//
// 8. THE BACKGROUND FLOOD (night, then light)      field.flood
//
//   field.flood.set({ color: '--night', alpha: 1 });          // at once: the page is covered
//   await field.flood.to(0, { duration: 700 });               // a spring to clear (or to(1) to cover)
//   await field.flood.open({ origin: { x, y }, duration: 900 }); // the light floods from a point
//   await field.flood.close({ origin, color: '--night' });    // and the other way
//   The flood is under every dot and over the page. It is cleared when a page leaves unless
//   field.flood.persist = true.
//
// 9. A HALFTONE REVEAL                             field.reveal(img, options) → Reveal
//
//   for (const img of document.querySelectorAll<HTMLImageElement>('.thumb img')) field.reveal(img);
//   // each picture is hidden until it scrolls into view, comes in as dots, and resolves into itself
//   const r = field.reveal(img, { when: 'manual', color: 'own', max: 600 });
//   await r.halftone();  await r.resolve();        // by hand (hover): both ways, as often as you like
//   r.progress(0.4);                               // or scrubbed, once halftone() has run
//
//   The <img> stays the real element: the field only sets its opacity while the dots stand in.
//   A picture already in view when reveal() is called is left alone (no flash), so it is never
//   the page's first picture (the LCP) that waits. Pictures must be same-origin. If the budget is
//   spent the picture simply shows. { ground: 'dark' } sizes dots by light instead of darkness.
//   A thumbnail takes about 300 dots for under a second.
//
// 10. THE CURTAIN                                  field.curtain(options) → Curtain
//
//   const curtain = field.curtain({ persist: true });
//   const run = menu.animate({ clipPath: [...] }, 340);      // the caller owns the clock
//   curtain.follow({ x, y }, () => run.playState === 'finished' ? null : frontInPx(run));
//   A band of dots, curtain.depth() px deep, rides the front: persimmon dots grow into a solid
//   ring (at RING of the depth, where the caller's clip edge goes), then the ground's ink shrinks
//   away behind it. It never covers the window. curtain.clear() drops it at once.
//
// 11. ANCHORING                                    { at, align, offset, fit, glue }
//
//   at: an element (measured live: the dots ride with it as the page scrolls), { x, y } in the
//   window, { pageX, pageY } on the page, 'pointer', or 'center'.
//   fit: 'box' takes the pitch from the element (width / map.cols), so the dots lie exactly on an
//   inline SVG whose viewBox is the map's grid, e.g. the header logo.
//   sprite.moveTo(otherPlace) sends the dots there on their springs ({ snap: true }: at once).
//   An element that moves without a scroll or resize (a CSS transition): call field.refresh() as it moves.
//   Anchor long-lived sprites to fixed or sticky elements: a canvas cannot keep up with a
//   phone's compositor scroll, and trails it by a frame.
//
// 12. PERSISTENCE ACROSS A NAVIGATION              { persist: true }
//
//   const traveller = field.sprite(logo, { at: oldEl, fit: 'box', persist: true });
//   document.addEventListener('astro:after-swap', () => {
//     traveller.moveTo(document.querySelector('.new-home')!);   // the dots fly to the new page's element
//   }, { once: true });
//   Everything else a page made (sprites, reveals, curtains) is released on astro:before-swap.
//   A persistent sprite whose element has gone stays where it was until it is moved or released.
//   Keep the handle somewhere that outlives the page (a module variable), and release it yourself.
//
// 13. REDUCED MOTION                               field.reduced
//
//   Nothing to do: with prefers-reduced-motion the same calls give still frames. Springs snap,
//   morph() is a 180 ms crossfade, play() does nothing, burst() fades the dots where they are and
//   calls onLanded at once, the flood fades in under 200 ms (the site runs no curtain), reveal() leaves the
//   picture alone, scrub() shows the nearest whole figure, the pointer pushes nothing.
//   Read field.reduced where your own code should also hold still.
//
// DRAW ORDER. Higher z is in front; equal z keeps the order of making. By convention:
//   reveals 0 · figures 10 · the logo 20 · the cursor 90 · the curtain 100 · (the flood is under all).
//   The canvas itself is above the whole page (--z-dots), header included.
//
// LIFETIMES. Each sprite, reveal and curtain is its own handle with its own release(). Several
// consumers share the field on one page; none needs to know of the others. The budget is shared:
// field.held of field.max dots are taken; a figure that does not fit is thinned, never refused.
//
// CHECKING. Add ?hud to any address for frame times and dot counts; ?renderer=2d forces the
// Canvas2D fallback. field.stats() returns the same numbers. The lab is /lab/dotfield/ (dev only).

import { Field } from './field';

export { gridMap, unpack } from './maps';
export type { Curtain } from './curtain';
export type { Field, Handle } from './field';
export type { Flood } from './flood';
export type { Reveal } from './reveal';
export type { Sprite } from './sprite';
export type * from './types';

let field: Field | undefined;

/**
 * The one field. Made on the first call (which finds or makes the canvas and starts WebGL), and
 * kept for the life of the window, across every navigation. Browser only.
 */
export function dotfield(): Field {
  if (!field) {
    // Two bundles of this module must still share one field.
    const shared = window as Window & { __dotfield?: Field };
    field = shared.__dotfield ??= new Field();
  }
  return field;
}
