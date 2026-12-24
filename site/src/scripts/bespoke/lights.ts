// Light Life's two lights: under the film, each light's words are black while the film shows that light, and
// quiet before and after. The times are tools/light-life/two_lights.py's, less the still 0.4 s
// that the film's encode moves to its end (LEAD in scripts/encode-video.mjs). Without the film (reduced motion,
// Save-Data) both stay black.
import { onPage } from '../lifecycle';

const ON = [[0.5, 10.1], [2.9, 9.6]] as const; // seconds: the sunlight, the color light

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
