// The 404's magpie (brief, section 6: "The magpie's dots scatter around the pointer").
//
// At rest the bird is the page's own still SVG, and nothing runs. When the pointer comes near,
// the Dot Field takes it over dot for dot (a sprite fitted to the SVG's box, the SVG faded out
// under it): the dots part round the pointer, a long way and on a loose spring, and close again
// behind it. A press on the bird makes it beat its wings once. On touch a tap does both: the dots
// part under the finger and stay parted for a moment after it lifts, since the finger hid them.
// Once the pointer has gone and the dots are home, the still comes back and the sprite is let go,
// so the resting page is plain SVG again (which also rides a phone's scroll exactly, as a canvas
// cannot). The canvas takes no pointer events: the link beside the bird is never in its way.
//
// Called by boot.ts, never with reduced motion or Save-Data: there the still SVG is the bird.
// Returns its clean-up.
import type { Sprite } from '@/dotfield';
import magpie from '@/dotfield/maps/magpie.json';

/** In dots of the figure: how far the pointer reaches, and how far it pushes the nearest. */
const REACH = 15;
const PUSH = 6.5;
/** ms after the pointer has gone before the still takes the bird back: the springs are home by then. */
const HOME = 950;
/** ms a tap's parting is held after the finger lifts. */
const TAP = 420;
/** Loose: the dots overshoot a little on their way home. */
const SPRING = { stiffness: 130, damping: 0.42 };

export async function scatter(): Promise<() => void> {
  const found = document.querySelector<HTMLElement>('[data-dot-figure="magpie-404"]');
  const still = found?.querySelector<SVGSVGElement>('svg');
  if (!found || !still) return () => {};
  const figure = found;
  const svg = still;
  const { dotfield } = await import('@/dotfield');
  const field = dotfield();
  const frame = Number(figure.dataset.frame) || 0;
  const stop = new AbortController();
  const opts = { passive: true, signal: stop.signal } as const;
  let sprite: Sprite | null = null;
  let pitch = 0;
  let home = 0; // the timer that gives the bird back to the still
  let held = 0; // the timer that ends a tap's parting
  let wings = 0; // the timer between the frames of a wingbeat
  let tapped = false;
  let beating = false;

  /** Within `by` px of the bird's own box. */
  const near = (event: PointerEvent, by: number): boolean => {
    const box = figure.getBoundingClientRect();
    return event.clientX > box.left - by && event.clientX < box.right + by && event.clientY > box.top - by && event.clientY < box.bottom + by;
  };

  /** The field's dots take the still's place, each exactly on its own. */
  function take(): void {
    clearTimeout(home);
    home = 0;
    if (sprite) return;
    pitch = svg.getBoundingClientRect().width / magpie.cols;
    const pale = svg.querySelector('.w');
    const mine = (sprite = field.sprite(magpie, {
      at: svg,
      fit: 'box',
      frame,
      // the still's own colours, on whatever ground it stands
      color: getComputedStyle(svg).fill,
      colors: [null, pale ? getComputedStyle(pale).fill : null],
      pointer: { radius: pitch * REACH, push: pitch * PUSH, light: 0 },
      ...SPRING,
    }));
    // The field draws it in the next frame, and its own frame was asked for first: the still
    // steps aside in that same frame, so the bird is never seen twice or not at all.
    requestAnimationFrame(() => {
      if (sprite === mine) svg.style.opacity = '0';
    });
  }

  /** The pointer has gone: when the dots are home, the still is the bird again. */
  function leave(again = false): void {
    if (!sprite || (home && !again)) return;
    clearTimeout(home);
    home = window.setTimeout(() => {
      home = 0;
      if (beating) return leave();
      // the still and the empty canvas are painted in one frame
      svg.style.removeProperty('opacity');
      sprite?.release();
      sprite = null;
    }, HOME);
  }

  /** The wings sweep the map's whole grid, above and below the still: is that clear of the header and of the lines beside the bird? */
  const room = (): boolean => {
    const grid = svg.getBoundingClientRect();
    if (grid.top < (document.querySelector('.hd')?.getBoundingClientRect().bottom ?? 0)) return false;
    for (const el of figure.parentElement?.children ?? []) {
      const box = el.getBoundingClientRect();
      if (el !== figure && box.height && box.left < grid.right && box.right > grid.left && box.top < grid.bottom && box.bottom > grid.top) return false;
    }
    return true;
  };

  /** One beat of the wings: through the map's frames from the pose it stands in, and back to it. */
  function beat(): void {
    const mine = sprite;
    if (!mine || beating || !room()) return;
    beating = true;
    const frames = magpie.f.length;
    let step = 0;
    // a spring that keeps up with the frames, as the engine's own play() uses
    mine.set({ stiffness: 3600, damping: 1 });
    const next = (): void => {
      if (mine.released) {
        beating = false;
        return;
      }
      step += 1;
      if (step <= frames) {
        mine.frame((frame + step) % frames);
        wings = window.setTimeout(next, step < frames ? 1000 / magpie.fps : 180);
      } else {
        mine.set(SPRING);
        beating = false;
      }
    };
    next();
  }

  addEventListener(
    'pointermove',
    (event) => {
      if (event.pointerType === 'touch') return;
      if (near(event, pitch * REACH || 120)) take();
      else leave();
    },
    opts,
  );
  addEventListener(
    'pointerdown',
    (event) => {
      tapped = near(event, 0);
      if (!tapped) return;
      clearTimeout(held);
      take();
      beat();
    },
    opts,
  );
  addEventListener(
    'pointerup',
    (event) => {
      if (!tapped || event.pointerType === 'mouse') return;
      tapped = false;
      // The field lets go of a finger as it lifts (at pointerup, and again as the pointer leaves
      // the document straight after). The finger hid what it did: put it back for a moment.
      const pointer = field.pointer;
      const press = (on: boolean): void => {
        pointer.x = event.clientX;
        pointer.y = event.clientY;
        pointer.active = on;
        pointer.moved = true;
        field.wake();
      };
      held = window.setTimeout(() => {
        press(true);
        held = window.setTimeout(() => {
          press(false);
          leave(true); // the dots set off for home only now
        }, TAP);
      });
    },
    opts,
  );
  // a scroll took the finger away, or the mouse left the window
  addEventListener('pointercancel', () => leave(), opts);
  document.documentElement.addEventListener('pointerleave', () => leave(), opts);

  return () => {
    stop.abort();
    clearTimeout(home);
    clearTimeout(held);
    clearTimeout(wings);
    svg.style.removeProperty('opacity');
    sprite?.release();
    sprite = null;
  };
}
