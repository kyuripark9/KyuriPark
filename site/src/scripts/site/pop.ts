// POP! pops again when the pointer comes onto its line (Home's story, the last chapter's lead).
// The first pop is the story's own (src/scripts/about/story.ts), which marks the word
// data-pop="still" once it has played; in the still story the word simply stands. This one is
// played on top of either, so it always finishes and never restarts the first. One POP a page:
// in the scrubbed story it waits for the first to have played.
import { onPage, reducedMotion } from '../lifecycle';

onPage(() => {
  const word = document.querySelector<SVGSVGElement>('.story .pop');
  const line = word?.closest<HTMLElement>('h1, h2');
  if (!word || !line) return;
  const root = document.documentElement;
  const dots = [...word.querySelectorAll<SVGCircleElement>('circle')];
  const ripe = getComputedStyle(word).getPropertyValue('--ripe').trim();
  let quietUntil = 0;

  const pop = (): void => {
    const now = performance.now();
    if (reducedMotion() || now < quietUntil) return;
    if (root.hasAttribute('data-story') && word.dataset.pop !== 'still') return;
    quietUntil = now + 1000;
    for (const dot of dots) {
      dot.animate(
        [{ transform: 'scale(1)' }, { transform: 'scale(1.55)', fill: ripe, offset: 0.4 }, { transform: 'scale(1)' }],
        { duration: 700, delay: Number(dot.style.getPropertyValue('--i')) * 12, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' },
      );
    }
  };
  line.addEventListener('pointerenter', pop);
  return () => line.removeEventListener('pointerenter', pop);
});
