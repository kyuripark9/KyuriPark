// Light Life's two lights: each light's words are strong while the film shows that light, and quiet before and
// after; on the film they are white, and black while the room is colored (styles/light-life.css). The times are tools/light-life/two_lights.py's, less the still 0.4 s
// that the film's encode moves to its end (LEAD in scripts/encode-video.mjs). Without the film (reduced motion,
// Save-Data) both stay strong.
import { onPage } from '../lifecycle';

const ON = [[0.5, 10.1], [2.9, 9.6]] as const; // seconds: the sunlight, the color light
const COLORED = [3.5, 9.2] as const; // the wall itself in color, bright enough for black words

onPage(() => {
  const box = document.querySelector<HTMLElement>('[data-lights]');
  const film = box?.querySelector('video');
  const words = [...(box?.querySelectorAll('.ll-light') ?? [])];
  if (!box || !film || words.length !== ON.length) return;

  let frame = 0;
  const step = (): void => {
    words.forEach((word, i) => {
      const [from, to] = ON[i] ?? [0, Infinity];
      word.classList.toggle('is-off', film.currentTime < from || film.currentTime > to);
    });
    const [from, to] = COLORED;
    box.classList.toggle('is-colored', film.currentTime >= from && film.currentTime <= to);
    frame = requestAnimationFrame(step);
  };
  const start = (): void => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(step);
  };
  const stop = (): void => cancelAnimationFrame(frame);
  film.addEventListener('playing', start);
  film.addEventListener('pause', stop);
  if (!film.paused) start();
  return () => {
    stop();
    film.removeEventListener('playing', start);
    film.removeEventListener('pause', stop);
  };
});
