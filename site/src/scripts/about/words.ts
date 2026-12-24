// The pictures in About's sentence move: Kyuri smiles with their eyes; the head of Light Life's lamp is
// turned up and set back down, and its base lights, as in its film on Home; TypeLab's a turns into other
// typefaces' a, point by point; Clack's laptop plays its film from Home.
//
// Left alone they take turns, one at a time, in the order they are read. Under the pointer (or the
// keyboard's focus) that one moves for as long as it is there, and the turns wait. A move always ends
// where it began, so none is cut off. With reduced motion nothing moves.
import letter from '@/data/letter.json';
import { onPage, reducedMotion, saveData } from '../lifecycle';
import { attach } from '../media';

type Move = 'smile' | 'lamp' | 'letter' | 'clack';
type Part = (name: string) => HTMLElement;

const REST = 1100; // between two turns
const FIRST = 600; // before the first, and after the pointer leaves
const EASE = 'cubic-bezier(0.45, 0, 0.2, 1)';

const fade = (el: HTMLElement, ms: number, stops: [at: number, opacity: number][], easing = 'ease-in-out'): Animation =>
  el.animate(stops.map(([offset, opacity]) => ({ offset, opacity, easing })), ms);

/** Something drawn at each frame, by an animation's own clock: it hurries, ends and stops as one does. */
function clock(el: HTMLElement, ms: number, draw: (at: number) => void, end: () => void): Animation {
  const animation = el.animate([{}, {}], ms);
  const frame = (): void => {
    if (animation.playState === 'finished' || animation.playState === 'idle') return;
    draw(Number(animation.currentTime ?? 0));
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  animation.finished.then(end, end);
  return animation;
}

const TURN = 620; // one letter into the next
const STAY = 480; // and as it is
const POINTS = 9; // shown on the outline on the way, about so many
const HALF = 10; // of a point's side
const LETTER = letter.steps.length * (TURN + STAY) - STAY;

/** One picture's move, once. Every animation of a move is as long as the move. */
const MOVES: Record<Move, (part: Part) => Animation[]> = {
  // A blink, then a smile that stays a while.
  smile: (part) => [fade(part('smile'), 2400, [[0, 0], [0.1, 1], [0.16, 0], [0.3, 1], [0.85, 0], [1, 0]], 'step-end')],

  // Its light goes out, the head is turned up and set down, the light comes: amber, then yellow.
  lamp(part) {
    const ms = 4400;
    const up = 'translateX(1.5%) rotate(15deg)'; // it rolls a little on its corner
    return [
      fade(part('lit'), ms, [[0, 1], [0.1, 0], [0.78, 0], [0.96, 1], [1, 1]]),
      fade(part('amber'), ms, [[0, 0], [0.6, 0], [0.76, 1], [0.96, 1], [1, 0]]),
      part('head').animate(
        [
          { offset: 0, transform: 'none' },
          { offset: 0.1, transform: 'none', easing: EASE },
          { offset: 0.32, transform: up },
          { offset: 0.38, transform: up, easing: 'cubic-bezier(0.5, 0, 0.6, 1)' },
          { offset: 0.58, transform: 'none' },
          { offset: 1, transform: 'none' },
        ],
        ms,
      ),
    ];
  },

  // Each letter's outline travels to the next one's, some of its points showing on the way, and stays there a little.
  letter(part) {
    const glyph = part('glyph');
    const points = part('points');
    const draw = (time: number): void => {
      const n = Math.min(letter.steps.length - 1, Math.floor(time / (TURN + STAY)));
      const t = Math.min(1, (time - n * (TURN + STAY)) / TURN);
      const go = t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2;
      let outline = '';
      let squares = '';
      letter.steps[n]?.forEach(([from = [], to = []], contour) => {
        const count = from.length / 2;
        const every = Math.round(count / (contour === 0 ? POINTS : POINTS / 2));
        for (let i = 0; i < count; i += 1) {
          const x = Math.round((from[2 * i] ?? 0) * (1 - go) + (to[2 * i] ?? 0) * go);
          const y = Math.round((from[2 * i + 1] ?? 0) * (1 - go) + (to[2 * i + 1] ?? 0) * go);
          outline += `${i ? 'L' : 'M'}${x} ${y}`;
          if (i % every === 0 && count - i > every / 2) squares += `M${x - HALF} ${y - HALF}h${2 * HALF}v${2 * HALF}h${-2 * HALF}z`;
        }
        outline += 'Z';
      });
      glyph.setAttribute('d', outline);
      points.setAttribute('d', squares);
      points.style.opacity = String(Math.min(1, 6 * t, 6 * (1 - t)));
    };
    const rest = (): void => {
      glyph.setAttribute('d', letter.d);
      points.style.opacity = '0';
    };
    return [clock(glyph, LETTER, draw, rest)];
  },

  // The film, once round: it starts and ends on the picture under it.
  clack(part) {
    const ms = 6000;
    const screen = part('screen');
    const film = screen.querySelector('video');
    if (!film) return [];
    attach(film);
    film.muted = true;
    film.loop = false;
    film.play().catch(() => {}); // not allowed: the picture stays
    const animation = clock(
      screen,
      ms,
      () => {
        if (film.playbackRate !== animation.playbackRate) film.playbackRate = animation.playbackRate;
      },
      () => {
        film.pause();
        film.currentTime = 0;
      },
    );
    return [animation, fade(screen, ms, [[0, 0], [0.02, 1], [0.97, 1], [1, 0]])];
  },
};

onPage(() => {
  const heading = document.querySelector<HTMLElement>('.me-heading');
  const pics = [...(heading?.querySelectorAll<HTMLElement>('[data-move]') ?? [])];
  if (!heading || pics.length === 0) return;

  const stop = new AbortController();
  const { signal } = stop;
  const moving = new Map<HTMLElement, Animation[]>();
  let held: HTMLElement | null = null; // under the pointer or the focus
  let inView = false;
  let next = 0;
  let timer = 0;

  const play = (pic: HTMLElement): void => {
    if (moving.has(pic) || reducedMotion()) return;
    const part: Part = (name) => pic.querySelector<HTMLElement>(`[data-part="${name}"]`) as HTMLElement;
    const animations = MOVES[pic.dataset.move as Move](part);
    moving.set(pic, animations);
    Promise.all(animations.map((animation) => animation.finished)).then(
      () => {
        moving.delete(pic);
        if (held === pic) play(pic);
        else if (!held) wait(REST);
      },
      () => moving.delete(pic), // cancelled: the page is leaving
    );
  };

  /** The next turn, after a rest; only when nothing is held, moving or out of sight. */
  const wait = (ms: number): void => {
    clearTimeout(timer);
    timer = window.setTimeout(() => {
      if (held || !inView || document.hidden || moving.size > 0) return;
      const pic = pics[next % pics.length];
      next += 1;
      if (pic) play(pic);
    }, ms);
  };

  const hold = (pic: HTMLElement): void => {
    held = pic;
    clearTimeout(timer);
    next = pics.indexOf(pic) + 1;
    // Another one in the middle of its turn hurries to its end, so that the eye has one to follow.
    for (const [other, animations] of moving) {
      for (const animation of animations) animation.updatePlaybackRate(other === pic ? 1 : 4);
    }
    play(pic);
  };
  const release = (pic: HTMLElement): void => {
    if (held !== pic) return;
    held = null;
    if (moving.size === 0) wait(FIRST);
  };

  for (const pic of pics) {
    pic.addEventListener('pointerenter', (event) => event.pointerType !== 'touch' && hold(pic), { signal });
    pic.addEventListener('pointerleave', () => release(pic), { signal });
    pic.addEventListener('focus', () => pic.matches(':focus-visible') && hold(pic), { signal });
    pic.addEventListener('blur', () => release(pic), { signal });
  }

  const seen = new IntersectionObserver(
    ([entry]) => {
      inView = entry?.isIntersecting ?? false;
      const film = heading.querySelector('video');
      if (inView && film && !reducedMotion() && !saveData()) {
        film.preload = 'auto'; // so that it starts at once when its turn comes
        attach(film);
      }
      if (inView && !held && moving.size === 0) wait(FIRST);
    },
    { threshold: 0.4 },
  );
  seen.observe(heading);
  document.addEventListener('visibilitychange', () => !document.hidden && !held && moving.size === 0 && wait(FIRST), { signal });

  return () => {
    stop.abort();
    clearTimeout(timer);
    seen.disconnect();
    for (const animations of moving.values()) for (const animation of animations) animation.cancel();
  };
});
