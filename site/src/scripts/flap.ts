// A mark's wingbeat (the header's magpie) or turn (the footer's persimmon): while the pointer is on
// what it stands in, its paths step through the frames in data-flap, and it always comes round to
// its rest before it stops. The header's white and halo copies follow (header/tone.js watches "d").
import { finePointer, onPage, reducedMotion } from './lifecycle';

interface Flap {
  fps?: number;
  frames: (string | string[])[];
}

const loads = new Map<string, Promise<Flap | null>>();
const load = (src: string): Promise<Flap | null> => {
  let data = loads.get(src);
  if (!data) {
    data = fetch(src)
      .then((r) => (r.ok ? (r.json() as Promise<Flap>) : null))
      .catch(() => null);
    loads.set(src, data);
  }
  return data;
};

onPage(() => {
  if (!finePointer() || reducedMotion()) return;
  const stop = new AbortController();
  const { signal } = stop;

  for (const mark of document.querySelectorAll<SVGElement>('svg[data-flap]')) {
    const src = mark.dataset.flap;
    const target = mark.closest<HTMLElement>('a, .site-footer');
    if (!src || !target || mark.closest('.site-nav-light, .site-nav-halo')) continue;
    const shapes = [...mark.querySelectorAll('path')];
    const rest = shapes.map((shape) => shape.getAttribute('d') ?? '');
    const show = (frame: string | string[]): void =>
      shapes.forEach((shape, k) => {
        const d = Array.isArray(frame) ? frame[k] : k ? undefined : frame;
        if (d) shape.setAttribute('d', d);
      });

    let over = false;
    let raf = 0;
    let shown = 0;
    const go = async (): Promise<void> => {
      over = true;
      const data = await load(src);
      if (!data?.frames.length || !over || raf || signal.aborted) return;
      const { frames, fps = 12 } = data;
      const start = performance.now();
      const step = (now: number): void => {
        const i = Math.floor((Math.max(0, now - start) * fps) / 1000) % frames.length;
        if (signal.aborted || (!over && i === 0 && now - start >= 1000 / fps)) {
          show(rest);
          shown = raf = 0;
          return;
        }
        if (i !== shown) show(frames[i] ?? rest);
        shown = i;
        raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    };
    const settle = (): void => {
      over = false;
    };
    target.addEventListener('pointerenter', (e) => e.pointerType !== 'touch' && void go(), { signal });
    target.addEventListener('pointerleave', settle, { signal });
    target.addEventListener('focus', () => target.matches(':focus-visible') && void go(), { signal });
    target.addEventListener('blur', settle, { signal });
  }
  return () => stop.abort();
});
