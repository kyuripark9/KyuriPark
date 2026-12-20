// POP! pops again when the pointer comes onto the statement (Home). The first pop is CSS, or it
// is the intro's own (the dots that burst land here: data-pop="still"); this one is played on top
// of either, so it always finishes and never restarts the first. One POP a page: it waits until
// the first has had its time.
import { onPage, reducedMotion } from '../lifecycle';

onPage(() => {
  const word = document.querySelector<SVGSVGElement>('.pop');
  const statement = word?.closest<HTMLElement>('h1');
  if (!word || !statement) return;
  const root = document.documentElement;
  const dots = [...word.querySelectorAll<SVGCircleElement>('circle')];
  const ripe = getComputedStyle(word).getPropertyValue('--ripe').trim();
  // The CSS pop-in runs its 1.8 s from here. If the intro is playing, its end is the start: the dots
  // have just landed (a short rest), or the intro was given up on and the CSS pop-in begins then.
  let quietUntil = performance.now() + 1800;
  const after = (): void => {
    quietUntil = performance.now() + (word.dataset.pop ? 600 : 1800);
  };
  if (root.dataset.intro === 'playing') document.addEventListener('intro:done', after, { once: true });

  const pop = (): void => {
    const now = performance.now();
    if (reducedMotion() || root.dataset.intro === 'playing' || now < quietUntil) return;
    quietUntil = now + 1000;
    for (const dot of dots) {
      dot.animate(
        [{ transform: 'scale(1)' }, { transform: 'scale(1.55)', fill: ripe, offset: 0.4 }, { transform: 'scale(1)' }],
        { duration: 700, delay: Number(dot.style.getPropertyValue('--i')) * 12, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' },
      );
    }
  };
  statement.addEventListener('pointerenter', pop);
  return () => {
    statement.removeEventListener('pointerenter', pop);
    document.removeEventListener('intro:done', after);
  };
});
