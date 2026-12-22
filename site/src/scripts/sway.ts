// The footer's persimmon on its branch: when the pointer comes onto the footer it swings once from
// its stem, as if knocked, and settles. It does not start again until it is still and the pointer
// has come back.
import { finePointer, onPage, reducedMotion } from './lifecycle';

const LENGTH = 1800; // ms, to rest
const SWINGS = 3; // there and back, each smaller than the last
const REACH = 11; // degrees, before the damping: the first swing comes to about 8
const STEPS = 60;

const swing: Keyframe[] = Array.from({ length: STEPS + 1 }, (_, i) => {
  const t = i / STEPS;
  const angle = REACH * Math.exp(-3.4 * t) * (1 - t) * Math.sin(2 * Math.PI * SWINGS * t);
  return { transform: `rotate(${angle.toFixed(3)}deg)` };
});

onPage(() => {
  const fruit = document.querySelector<SVGGElement>('[data-sway]');
  const footer = fruit?.closest<HTMLElement>('.site-footer');
  if (!fruit || !footer || !finePointer()) return;
  const stop = new AbortController();
  let moving: Animation | undefined;
  footer.addEventListener(
    'pointerenter',
    (event) => {
      if (event.pointerType === 'touch' || reducedMotion() || moving?.playState === 'running') return;
      moving = fruit.animate(swing, { duration: LENGTH });
    },
    { signal: stop.signal },
  );
  return () => {
    stop.abort();
    moving?.cancel();
  };
});
