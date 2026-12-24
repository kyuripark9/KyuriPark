// Light Life's app on the watch: its light and its color are turned up together, as its crown turns them, to the
// light of the phone beside it (6,000 and 70), rest there, and are turned down again. It runs while it is seen;
// with reduced motion it stands, set.
import { onPage, reducedMotion } from '../lifecycle';

const ROUND = 7; // seconds
const FROM = 0.55; // where it begins once seen: the needle already on its way, so it is moving at once
const ease = (t: number, from: number, to: number): number => {
  const x = Math.min(1, Math.max(0, (t - from) / (to - from)));
  return x * x * (3 - 2 * x);
};

onPage(() => {
  const cell = document.querySelector<HTMLElement>('[data-watch]');
  const needle = cell?.querySelector<SVGElement>('.ll-needle');
  const mark = cell?.querySelector<SVGElement>('.ll-mark');
  const lux = cell?.querySelector<SVGElement>('.ll-lux');
  const color = cell?.querySelector<SVGElement>('.ll-color');
  if (!cell || !needle || !mark || !lux || !color) return;
  const ring = [...cell.querySelectorAll('.ll-ring line')];
  const row = [...cell.querySelectorAll('.ll-row line')];

  const draw = (t: number): void => {
    const set = 0.2 + 0.8 * ease(t, 0.3, 2.3) * (1 - ease(t, 5, 6.7));
    const sun = 0.6 * set;
    const hue = 0.7 * set;
    ring.forEach((line, i) => line.classList.toggle('is-on', i <= Math.round(sun * 100)));
    row.forEach((line, i) => line.classList.toggle('is-on', i <= Math.round(hue * 40)));
    needle.setAttribute('transform', `rotate(${-135 + 270 * sun} 72 67)`);
    mark.setAttribute('transform', `translate(${hue * 86} 0)`);
    lux.textContent = (Math.round(sun * 200) * 50).toLocaleString('en-US');
    color.textContent = String(Math.round(hue * 100));
  };
  if (reducedMotion()) return draw(4);

  let at = 0;
  let last = 0;
  let frame = 0;
  const step = (now: number): void => {
    at = (at + Math.min(0.1, (now - last) / 1000)) % ROUND;
    last = now;
    draw(at);
    frame = requestAnimationFrame(step);
  };
  draw(FROM);
  const eye = new IntersectionObserver((entries) => {
    cancelAnimationFrame(frame);
    if (!entries.at(-1)?.isIntersecting) return;
    at = FROM;
    last = performance.now();
    frame = requestAnimationFrame(step);
  }, { threshold: 0.15 });
  eye.observe(cell);
  return () => {
    cancelAnimationFrame(frame);
    eye.disconnect();
  };
});
