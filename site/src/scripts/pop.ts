// POP!: eight dots, the logo's size and the persimmon's color, burst from a point of the window.
// Kept for one thing that went well (the mail copied, scripts/copy.ts), so it stays a surprise.
import { reducedMotion } from './lifecycle';

const COUNT = 8;
const FROM = 16; // px from the point: just outside the pointer
const TO = 40;

export function pop(x: number, y: number): void {
  if (reducedMotion()) return;
  const size = 'calc(0.88 * var(--logo-dot))';
  for (let i = 0; i < COUNT; i++) {
    const angle = (i / COUNT) * 2 * Math.PI;
    const at = (r: number): string => `translate(${Math.cos(angle) * r}px, ${Math.sin(angle) * r}px)`;
    const dot = document.createElement('i');
    dot.setAttribute('aria-hidden', 'true');
    dot.style.cssText = `position:fixed;z-index:99;left:${x}px;top:${y}px;width:${size};height:${size};margin:calc(-0.44 * var(--logo-dot));border-radius:50%;background:#ff7c32;pointer-events:none`;
    document.body.append(dot);
    dot
      .animate(
        [
          { transform: at(FROM), opacity: 1, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
          { transform: at(TO), opacity: 1, offset: 0.7 },
          { transform: at(TO), opacity: 0 },
        ],
        700,
      )
      .finished.finally(() => dot.remove());
  }
}
