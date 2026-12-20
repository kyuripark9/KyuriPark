// The one toast: a short line in the polite live region (#toast, in Base.astro).
//
//   import { toast } from '@/scripts/site/toast';
//   toast('Email copied.');

let timer = 0;

export function toast(message: string, ms = 2400): void {
  const line = document.getElementById('toast');
  if (!line) return;
  window.clearTimeout(timer);
  // Emptied first, so the same words said twice are announced twice.
  line.textContent = '';
  requestAnimationFrame(() => {
    line.textContent = message;
    line.classList.add('is-on');
    timer = window.setTimeout(() => line.classList.remove('is-on'), ms);
  });
}
