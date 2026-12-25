// Light Life's phone, going between two screens (styles/light-life.css, ll-next): its first change comes at once
// when half of it is on screen, where it is seen, and not while only its edge is. It begins again
// only after it has been wholly out of view.
import { onPage } from '../lifecycle';

onPage(() => {
  const cell = document.querySelector('.ll-app .is-next')?.parentElement;
  if (!cell) return;
  const eye = new IntersectionObserver((entries) => {
    const entry = entries.at(-1);
    if (!entry) return;
    if (!entry.isIntersecting) cell.classList.remove('is-seen');
    else if (entry.intersectionRatio >= 0.5) cell.classList.add('is-seen');
  }, { threshold: [0, 0.5] });
  eye.observe(cell);
  return () => eye.disconnect();
});
