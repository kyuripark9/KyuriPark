// The dev HUD (?hud in the address): frame times and the live dot count, read four times a second.
// Loaded only when asked for.

import type { Field } from './field';

export function hud(field: Field): void {
  const box = document.createElement('pre');
  box.id = 'dotfield-hud';
  box.setAttribute('aria-hidden', 'true');
  box.style.cssText =
    'position:fixed;left:8px;bottom:8px;z-index:2147483647;margin:0;padding:8px 10px;pointer-events:none;' +
    'font:11px/1.45 var(--font-mono,ui-monospace,monospace);color:var(--paper,white);background:var(--night,black);opacity:.88;white-space:pre';
  const mount = (): void => {
    if (!box.isConnected) document.body.append(box);
  };
  const ms = (n: number): string => n.toFixed(1).padStart(5);
  mount();
  document.addEventListener('astro:after-swap', mount);
  setInterval(() => {
    const s = field.stats();
    box.textContent =
      `${s.renderer}  ${s.awake ? 'awake ' : 'asleep'}  dots ${s.drawn} drawn / ${s.held} held / ${s.max}\n` +
      `frame ms  p50 ${ms(s.frame.p50)}  p95 ${ms(s.frame.p95)}  max ${ms(s.frame.max)}\n` +
      `work  ms  p50 ${ms(s.work.p50)}  p95 ${ms(s.work.p95)}  max ${ms(s.work.max)}   (last ${Math.min(s.frames, 240)} frames)`;
  }, 250);
}
