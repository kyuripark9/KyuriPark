// The pictures in Home's sentence move: Kyuri smiles with their eyes; the head of Light Life's lamp is
// turned up and set back down, and its base lights, as in its film below; Editorial's poster gives way to
// the next, as on its tile; Clack's laptop plays its film.
//
// As the sentence comes into view they move one after another, Kyuri first, each word's as its underline darkens
// (hero.css): together they hid it. After that each moves once whenever its word is pointed at.
// A move always ends where it began, so none is cut off. With reduced motion nothing moves.
import { onPage, reducedMotion, saveData } from '../lifecycle';
import { attach } from '../media';

type Move = 'smile' | 'lamp' | 'posters' | 'clack';
type Part = (name: string) => HTMLElement;

const TURN = 900; // ms from one picture's first move to the next one's; the underlines' in hero.css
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

  // The next poster, the third, and the first again, each fading in over the last, as on Editorial's wide tile.
  posters: (part) => [
    fade(part('second'), 3600, [[0, 0], [0.1, 1], [0.5, 1], [0.501, 0], [1, 0]]),
    fade(part('third'), 3600, [[0, 0], [0.4, 0], [0.5, 1], [0.88, 1], [1, 0]]),
  ],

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
  const heading = document.querySelector<HTMLElement>('.hero-say');
  const pics = [...(heading?.querySelectorAll<HTMLElement>('[data-move]') ?? [])];
  if (!heading || pics.length === 0) return;

  const stop = new AbortController();
  const moving = new Map<HTMLElement, Animation[]>();
  const turns: number[] = [];
  const played = new Set<HTMLElement>();
  let inView = false;

  const play = (pic: HTMLElement): void => {
    if (moving.has(pic) || !inView || document.hidden || reducedMotion()) return;
    if (document.documentElement.classList.contains('opening-on')) return; // the opening is over it
    played.add(pic);
    const part: Part = (name) => pic.querySelector<HTMLElement>(`[data-part="${name}"]`) as HTMLElement;
    const animations = MOVES[pic.dataset.move as Move](part);
    if (animations.length === 0) return;
    moving.set(pic, animations);
    Promise.all(animations.map((animation) => animation.finished)).then(
      () => moving.delete(pic),
      () => moving.delete(pic), // cancelled: the page is leaving
    );
  };
  /** The first time it is seen: each in its turn, but one the visitor has moved already. */
  const start = (): void => {
    if (turns.length > 0 || !inView || document.hidden || document.documentElement.classList.contains('opening-on')) return;
    pics.forEach((pic, n) => turns.push(window.setTimeout(() => played.has(pic) || play(pic), n * TURN)));
  };

  const seen = new IntersectionObserver(
    ([entry]) => {
      inView = entry?.isIntersecting ?? false;
      const film = heading.querySelector('video');
      if (inView && film && !reducedMotion() && !saveData()) {
        film.preload = 'auto'; // so that it starts in its turn
        attach(film);
      }
      start();
    },
    { threshold: 0.2 },
  );
  seen.observe(heading);
  document.addEventListener('visibilitychange', start, { signal: stop.signal });
  const opened = new MutationObserver(start);
  opened.observe(document.documentElement, { attributeFilter: ['class'] });
  for (const pic of pics) pic.closest('.hero-word')?.addEventListener('pointerenter', () => play(pic), { signal: stop.signal });

  return () => {
    stop.abort();
    seen.disconnect();
    opened.disconnect();
    for (const timer of turns) clearTimeout(timer);
    for (const animations of moving.values()) for (const animation of animations) animation.cancel();
  };
});
