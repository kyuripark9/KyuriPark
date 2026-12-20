// POP! pops again when the pointer comes onto the statement (Home). The first pop is CSS; this one
// is played on top of it, so it always finishes and never restarts the first.
import { onPage, reducedMotion } from '../lifecycle';

onPage(() => {
  const word = document.querySelector<SVGSVGElement>('.pop');
  const statement = word?.closest<HTMLElement>('h1');
  if (!word || !statement) return;
  const dots = [...word.querySelectorAll<SVGCircleElement>('circle')];
  const ripe = getComputedStyle(word).getPropertyValue('--ripe').trim();
  const born = performance.now();
  let busyUntil = 0;

  const pop = (): void => {
    const now = performance.now();
    // Not under reduced motion, not while the first pop or the last one is still playing.
    if (reducedMotion() || word.dataset.pop === 'held' || now < born + 1800 || now < busyUntil) return;
    busyUntil = now + 1000;
    for (const dot of dots) {
      dot.animate(
        [{ transform: 'scale(1)' }, { transform: 'scale(1.55)', fill: ripe, offset: 0.4 }, { transform: 'scale(1)' }],
        { duration: 700, delay: Number(dot.style.getPropertyValue('--i')) * 12, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' },
      );
    }
  };
  statement.addEventListener('pointerenter', pop);
  return () => statement.removeEventListener('pointerenter', pop);
});
