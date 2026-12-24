// Clack's film stands in its own Clack's color: a tiny blurred copy of the side panel fills the ground, kept
// at the film's own time, so it goes gray as the panel does.
import { onPage } from '@/scripts/lifecycle';

onPage(() => {
  const ground = document.querySelector<HTMLVideoElement>('.clk-ambient');
  const film = document.querySelector<HTMLVideoElement>('.clk-window video');
  if (!ground || !film) return;
  const abort = new AbortController();
  const { signal } = abort;
  const meet = (): void => {
    ground.playbackRate = film.playbackRate;
    if (Math.abs(ground.currentTime - film.currentTime) > 0.25) ground.currentTime = film.currentTime;
  };
  film.addEventListener('playing', () => (meet(), void ground.play().catch(() => {})), { signal });
  film.addEventListener('pause', () => ground.pause(), { signal });
  film.addEventListener('timeupdate', meet, { signal });
  return () => {
    abort.abort();
    ground.pause();
  };
});
