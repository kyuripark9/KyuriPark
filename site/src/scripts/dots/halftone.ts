// Pictures that resolve out of halftone (brief 5.1, "Image reveal"): every img[data-halftone].
//
// A picture below the window when the field arrives is held back. As it scrolls in from below it
// comes as halftone in the ground's ink, dot size from darkness, drawn by the Dot Field over the
// <img>'s own box; once enough of it is in view the dots shrink away and the real picture is
// there. Scroll is the playhead: a picture that only peeks over the bottom edge stays halftone
// (for a few seconds at most). A picture the visitor has already seen is never taken away: the
// first screen (the archive's first row, its LCP) is left exactly as it loaded. On a mouse, every
// picture ripples into dots from the pointer and back when the pointer comes onto its plate.
//
// The <img> is the real element throughout. All that is ever done to it is an inline opacity
// (and transition) while its dots stand in for it, and every way out of that takes them off again:
//   - no dot is drawn over the header: a picture that reaches it mid-reveal simply shows, and one
//     that comes down from above (the visitor jumped past it) is never halftone at all;
//   - under the menu, the viewer or the intro, and at a click on a link, dots go at once;
//   - the field's 4,000 dots are shared: a row at a time, each picture taking an equal share of
//     what is free, and a picture that would get too few simply shows (a fast flick through the
//     grid resolves a few and fades the rest in);
//   - if the engine does not come, nothing here has run and the pictures are plain pictures.
//
// Called by boot.ts, never with reduced motion or Save-Data. Returns its clean-up.
import type { Reveal } from '@/dotfield';

/** The most dots one picture takes. The field makes of it a grid about twenty dots across at any
    size (a 440 px plate at seven times the pitch, a phone's pair at three): as many as the logo. */
const MOST = 560;
/** Fewer than this is not a picture: it shows plainly instead. */
const LEAST = 200;
/** Never taken by pictures: a curtain (the menu, a page transition) needs about 750 at once, and
    the logo and the cursor are drawn from the same 4,000. Two rows of three fit in the rest. */
const SPARE = 800;
/** The share of a picture that must be in view before it resolves. */
const ENOUGH = 0.45;
/** ms: the dots coming in, the picture resolving, and the same for the hover's ripple. */
const TIMES: [number, number] = [320, 540];
const RIPPLE: [number, number] = [240, 460];
/** ms the halftone stands whole at the least, and how long it may wait for the scroll. */
const HOLD = 140;
const LINGER = 2600;
/** ms between neighbours of a row, left to right. */
const STEP = 70;
/** ms before a picture may ripple again. */
const REST = 1200;

const SEEN = 0; // the picture as itself
const ARMED = 1; // held back, below the window
const DOTS = 2; // halftone, or about to be
const OUT = 3; // resolving
const HOVER = 4; // the ripple

interface Pic {
  img: HTMLImageElement;
  state: number;
  reveal: Reveal | null;
  /** The dots are in. */
  ready: Promise<unknown>;
  /** Dots promised to it while its dots are out. */
  share: number;
  /** In view far enough to resolve as soon as its dots are in. */
  want: boolean;
  timer: number;
  /** When it last became itself. */
  at: number;
}

const wait = (ms: number): Promise<void> => new Promise((done) => setTimeout(done, ms));

export async function halftone(): Promise<() => void> {
  const { dotfield } = await import('@/dotfield');
  const field = dotfield();
  const root = document.documentElement;
  const header = document.querySelector('.hd');
  const stop = new AbortController();
  const { signal } = stop;
  const pics = new Map<Element, Pic>();
  /** Pictures with dots on the canvas, or promised some. */
  let flying = 0;
  /** The dots promised to them: each holds its share at most, from the promise until it lets go. */
  let promised = 0;

  /** No dot above this line: the header's lower edge, and the 8 px of its ground under its rule. */
  const line = (): number => Math.max(0, (header?.getBoundingClientRect().bottom ?? 0) + 8);
  /** Something lies over the page: the menu, the viewer (and its zoom), the intro. */
  const covered = (): boolean =>
    root.hasAttribute('data-menu') || root.hasAttribute('data-viewing') || root.hasAttribute('data-vw-vt') || root.dataset.intro === 'playing';
  /** Dots the pictures may still take: what is left of their allowance, and no more than the field has. */
  const free = (): number => Math.min(field.max - SPARE - promised, field.max - field.held);
  /** It has let go: what it was promised is free again. */
  const settle = (p: Pic): void => {
    promised -= p.share;
    p.share = 0;
  };

  /** Whatever goes wrong in here, no picture is left hidden: everything stops and shows. */
  const guard =
    <A extends unknown[]>(run: (...args: A) => void) =>
    (...args: A): void => {
      try {
        run(...args);
      } catch {
        quit();
      }
    };

  const hide = (img: HTMLImageElement): void => {
    img.style.transition = 'none';
    img.style.opacity = '0';
  };

  /** Off the canvas, and the picture as the stylesheet has it: fading in from where it stood, or (now) at once. */
  function drop(p: Pic, now = false): void {
    clearTimeout(p.timer);
    if (p.state >= DOTS) flying -= 1;
    settle(p);
    p.reveal?.release();
    p.reveal = null;
    const style = p.img.style;
    style.removeProperty('opacity');
    if (now) {
      // the stylesheet's own fade is skipped: a click's zoom must find the whole picture
      style.transition = 'none';
      void p.img.offsetWidth;
    }
    style.removeProperty('transition');
    p.state = SEEN;
    p.at = performance.now();
    watcher.unobserve(p.img);
  }

  /** Back below the window before it resolved: held back again. */
  function rearm(p: Pic): void {
    clearTimeout(p.timer);
    flying -= 1;
    settle(p);
    p.reveal?.release();
    p.reveal = null;
    p.want = false;
    hide(p.img);
    p.state = ARMED;
  }

  function make(p: Pic, times: [number, number], from?: { x: number; y: number }): Reveal {
    // The ink is the picture's own ground's: paper ink, or light on night (where dots stand for light).
    const ink = getComputedStyle(p.img).color;
    const [r, g, b] = field.color(ink);
    const reveal = field.reveal(p.img, {
      when: 'manual',
      max: p.share,
      color: ink,
      ground: 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.5 ? 'dark' : 'paper',
      duration: times,
      ...(from ? { order: from } : {}),
    });
    p.reveal = reveal;
    return reveal;
  }

  /** The dots come in. */
  function begin(p: Pic): void {
    if (p.state !== DOTS) return; // it left while it waited its turn
    if (covered()) return drop(p);
    p.ready = make(p, TIMES)
      .halftone()
      .then(
        () => p.want && resolve(p),
        () => drop(p),
      );
    p.timer = window.setTimeout(() => resolve(p), LINGER);
  }

  /** The picture resolves, once its dots have stood whole for a moment. */
  function resolve(p: Pic): void {
    const reveal = p.reveal;
    if (p.state !== DOTS) return;
    if (!reveal) {
      p.want = true; // still waiting its turn in the row
      return;
    }
    p.state = OUT;
    clearTimeout(p.timer);
    const done = (): void => {
      if (p.reveal === reveal) drop(p);
    };
    void p.ready
      .then(() => wait(HOLD))
      .then(() => reveal.resolve())
      .then(done, done);
  }

  /** A row at a time, left to right, each with an equal share of the dots that are free. */
  function enter(row: Pic[]): void {
    row.sort((a, b) => a.img.getBoundingClientRect().left - b.img.getBoundingClientRect().left);
    const room = covered() ? 0 : free();
    const takers = Math.min(row.length, Math.floor(room / LEAST));
    const share = takers ? Math.min(MOST, Math.floor(room / takers)) : 0;
    row.forEach((p, i) => {
      if (i >= takers) return drop(p); // no dots to spare: it simply shows
      p.state = DOTS;
      p.share = share;
      flying += 1;
      promised += share;
      p.timer = window.setTimeout(
        guard(() => begin(p)),
        i * STEP,
      );
    });
  }

  const watcher = new IntersectionObserver(
    guard((entries: IntersectionObserverEntry[]) => {
      const top = line();
      const row: Pic[] = [];
      for (const entry of entries) {
        const p = pics.get(entry.target);
        if (!p) continue;
        const box = entry.boundingClientRect;
        const shown = (Math.min(box.bottom, innerHeight) - Math.max(box.top, top)) / (box.height || 1);
        if (p.state === ARMED) {
          if (!entry.isIntersecting) continue; // still below
          if (box.top < top) {
            drop(p); // coming down from above, under the header: it is simply there
          } else if (shown > 0) {
            p.want = shown >= ENOUGH;
            row.push(p);
          }
        } else if (p.state === DOTS) {
          if (shown >= ENOUGH) resolve(p);
          else if (box.top >= innerHeight) rearm(p);
        }
      }
      if (row.length) enter(row);
    }),
    // a window's height more above: a picture the visitor jumped past is let go before it is seen
    { rootMargin: '100% 0px 0px 0px', threshold: [0, 0.02, ENOUGH] },
  );

  /** On a mouse: the picture ripples into dots from the pointer, and back. */
  function ripple(p: Pic, event: PointerEvent): void {
    if (p.state !== SEEN || event.pointerType === 'touch' || !p.img.complete || covered() || performance.now() - p.at < REST) return;
    const box = p.img.getBoundingClientRect();
    const room = free();
    if (box.top < line() || box.bottom <= 0 || room < LEAST) return;
    p.state = HOVER;
    p.share = Math.min(MOST, room);
    flying += 1;
    promised += p.share;
    const reveal = make(p, RIPPLE, { x: event.clientX, y: event.clientY });
    const done = (): void => {
      if (p.reveal === reveal) drop(p);
    };
    void reveal.play().then(done, done);
  }

  const end = (now: boolean): void => {
    if (!flying) return;
    for (const p of pics.values()) if (p.state >= DOTS) drop(p, now);
  };

  for (const img of document.querySelectorAll<HTMLImageElement>('img[data-halftone]')) {
    const p: Pic = { img, state: SEEN, reveal: null, ready: Promise.resolve(), share: 0, want: false, timer: 0, at: 0 };
    pics.set(img, p);
    // Held back only if no part of it has been in view: wholly below the window. (A row that is
    // in view takes its pictures or leaves them together: here, it leaves them.)
    if (img.getBoundingClientRect().top >= innerHeight) {
      hide(img);
      p.state = ARMED;
      watcher.observe(img);
    }
    (img.closest('.plate') ?? img).addEventListener(
      'pointerenter',
      guard((event: Event) => ripple(p, event as PointerEvent)),
      { signal },
    );
  }

  // A picture that reaches the header while its dots are out: the reveal ends there.
  addEventListener(
    'scroll',
    () => {
      if (!flying) return;
      const top = line();
      for (const p of pics.values()) if (p.state >= DOTS && p.img.getBoundingClientRect().top < top) drop(p);
    },
    { passive: true, signal },
  );
  // A click on a link or a piece starts a zoom or a page: it must find the pictures whole.
  document.addEventListener(
    'click',
    (event) => {
      if ((event.target as Element).closest?.('a, [data-viewer-item]')) end(true);
    },
    { capture: true, signal },
  );
  const cover = new MutationObserver(() => {
    if (covered()) end(true);
  });
  cover.observe(root, { attributes: true, attributeFilter: ['data-menu', 'data-viewing', 'data-vw-vt', 'data-intro'] });
  // Paper has no scroll: every picture is printed.
  addEventListener('beforeprint', quit, { signal });

  /** Everything stops, and every picture is itself. */
  function quit(): void {
    stop.abort();
    watcher.disconnect();
    cover.disconnect();
    for (const p of pics.values()) {
      if (p.state !== SEEN) drop(p, true);
    }
  }
  return quit;
}
