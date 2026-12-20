// The archive's pictures fade in as each one loads (300 ms; the style is in pages/archive).
// A stand-in: the next round resolves the same imgs, marked data-halftone, from halftone dots as
// they come into view, and then this file and its import go.
import { onPage } from '@/scripts/lifecycle';

onPage(() => {
  for (const image of document.querySelectorAll<HTMLImageElement>('.arc-grid img[data-halftone]')) {
    if (image.complete) continue; // already here: nothing to wait for
    image.dataset.fade = '';
    const show = (): void => image.removeAttribute('data-fade');
    image.addEventListener('load', show, { once: true });
    image.addEventListener('error', show, { once: true });
  }
});
