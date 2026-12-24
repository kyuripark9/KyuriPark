// The pictures in About's sentence move: Kyuri smiles with their eyes; the head of Light Life's lamp is
// turned up and set back down, and its base lights, as in its film on Home; TypeLab's a turns into other
// typefaces' a, point by point; Clack's laptop plays its film from Home.
//
// All four move at once, over and over, with no pointer needed, for as long as the sentence is in view.
// A move always ends where it began, so none is cut off. With reduced motion nothing moves.
import letter from '@/data/letter.json';
import { onPage, reducedMotion, saveData } from '../lifecycle';
import { attach } from '../media';

type Move = 'smile' | 'lamp' | 'letter' | 'clack';
type Part = (name: string) => HTMLElement;

const REST = 350; // between a picture's move and its next
const EASE = 'cubic-bezier(0.45, 0, 0.2, 1)';

const fade = (el: HTMLElement, ms: number, stops: [at: number, opacity: number][], easing = 'ease-in-out'): Animation =>
  el.animate(stops.map(([offset, opacity]) => ({ offset, opacity, easing })), ms);

/** Something drawn at each frame, by an animation's own clock: it ends and stops as one does. */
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
      () => {},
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
  const moving = new Map<HTMLElement, Animation[]>();
  const resting = new Map<HTMLElement, number>();
  let inView = false;

  const play = (pic: HTMLElement): void => {
    if (moving.has(pic) || !inView || document.hidden || reducedMotion()) return;
    clearTimeout(resting.get(pic));
    const part: Part = (name) => pic.querySelector<HTMLElement>(`[data-part="${name}"]`) as HTMLElement;
    const animations = MOVES[pic.dataset.move as Move](part);
    if (animations.length === 0) return;
    moving.set(pic, animations);
    Promise.all(animations.map((animation) => animation.finished)).then(
      () => {
        moving.delete(pic);
        resting.set(pic, window.setTimeout(() => play(pic), REST));
      },
      () => moving.delete(pic), // cancelled: the page is leaving
    );
  };
  const start = (): void => pics.forEach(play);

  const seen = new IntersectionObserver(
    ([entry]) => {
      inView = entry?.isIntersecting ?? false;
      const film = heading.querySelector('video');
      if (inView && film && !reducedMotion() && !saveData()) {
        film.preload = 'auto'; // so that it starts with the others
        attach(film);
      }
      start();
    },
    { threshold: 0.2 },
  );
  seen.observe(heading);
  document.addEventListener('visibilitychange', start, { signal: stop.signal });

  return () => {
    stop.abort();
    seen.disconnect();
    for (const timer of resting.values()) clearTimeout(timer);
    for (const animations of moving.values()) for (const animation of animations) animation.cancel();
  };
});
