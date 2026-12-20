// The growing line (components/work/Milestones.astro): one stroke, drawn with the scroll.
//
// The drawing is written whole. Here its parts are drawn in their order as the line comes up
// the window: nothing when its top is near the window's foot, all of it by the time it is a
// little above the middle. Scrubbed, so it goes back as the page does. A drawn shape (the lamp,
// the phone) has a sixth of the way each stroke; the line between has the rest.
//
//   path[data-line-part]    pathLength 1: drawn by its dash
//   line[data-line-part]    the line along the years: drawn by its scale, from its start
//
// With reduced motion it is left as written.
import { onPage, reducedMotion } from '../../lifecycle';

const SHAPE = 1;
const LINE = 4;

onPage(() => {
  const drawing = document.querySelector<SVGElement>('[data-line]');
  if (!drawing || reducedMotion()) return;
  const parts = [...drawing.querySelectorAll<SVGElement>('[data-line-part]')];
  const weights = parts.map((part) => (part.tagName === 'line' ? LINE : SHAPE));
  const whole = weights.reduce((sum, w) => sum + w, 0);
  if (!whole) return;
  for (const part of parts) if (part.tagName !== 'line') part.style.strokeDasharray = '1';

  let drawn = -1;
  const draw = (): void => {
    const top = drawing.getBoundingClientRect().top;
    const grown = Math.min(1, Math.max(0, (innerHeight * 0.92 - top) / (innerHeight * 0.5)));
    if (grown === drawn) return;
    drawn = grown;
    let before = 0;
    parts.forEach((part, i) => {
      const share = (weights[i] ?? 0) / whole;
      const p = Math.min(1, Math.max(0, (grown - before) / share));
      before += share;
      if (part.tagName === 'line') part.style.transform = `scaleX(${p.toFixed(4)})`;
      else part.style.strokeDashoffset = (1 - p).toFixed(4);
    });
  };

  let raf = 0;
  const ask = (): void => {
    if (!raf)
      raf = requestAnimationFrame(() => {
        raf = 0;
        draw();
      });
  };
  const stop = new AbortController();
  addEventListener('scroll', ask, { passive: true, signal: stop.signal });
  addEventListener('resize', ask, { passive: true, signal: stop.signal });
  draw();
  return () => {
    stop.abort();
    cancelAnimationFrame(raf);
  };
});
