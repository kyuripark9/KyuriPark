// Light Life's phone, going between two screens (styles/light-life.css, ll-next): it begins as it is
// come to, its first change at once, and not somewhere in a round that began with the page.
import { onPage } from '../lifecycle';

onPage(() => {
  const cell = document.querySelector('.ll-app .is-next')?.parentElement;
  if (!cell) return;
  const eye = new IntersectionObserver(([entry]) => cell.classList.toggle('is-seen', !!entry?.isIntersecting), {
    threshold: 0.15,
  });
  eye.observe(cell);
  return () => eye.disconnect();
});
