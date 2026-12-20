// The archive's lazy pictures fade in as each one loads (300 ms; the style is in pages/archive).
// This is the plain way a picture arrives, and it stays: it is what every row under the first
// does with reduced motion or Save-Data, and what any picture does that the halftone resolve
// (scripts/dots/halftone.ts) leaves alone. A picture the resolve holds back carries its own
// inline opacity, which wins over the attribute here, so the two never fight.
//
// The first row is not touched: its pictures are loaded eagerly, they are in view as the page
// arrives and one of them is the page's LCP. A picture that is painted first at no opacity is
// not always counted as painted at all, so those three simply appear.
import { onPage } from '@/scripts/lifecycle';

onPage(() => {
  for (const image of document.querySelectorAll<HTMLImageElement>('.arc-grid img[data-halftone]')) {
    if (image.complete || image.loading === 'eager') continue; // already here, or the first row
    image.dataset.fade = '';
    const show = (): void => image.removeAttribute('data-fade');
    image.addEventListener('load', show, { once: true });
    image.addEventListener('error', show, { once: true });
  }
});
