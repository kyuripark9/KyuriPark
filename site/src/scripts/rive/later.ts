// The one part of the Rive scenes that is in a page's first load, and all it does is wait.
//
//   import { later } from '@/scripts/rive/later';
//
//   onPage(() => {
//     const link = document.querySelector<HTMLElement>('.hd-logo');
//     if (link) return later(() => void import('@/scripts/rive/mark').then(({ mountMark }) => mountMark(link)));
//   });
//
// The wiring modules (./mark, ./kkachibap) and the loader are a few KB of their own: they are
// fetched once the window has loaded and has a quiet moment, never before. The loader then holds
// the runtime (about 405 KB gzipped) back for the visitor's intent (or, on a phone, for the footer to come near), and for the intro.
// Under reduced motion or Save-Data nothing is asked for at all: the stills stay.
//
// Returns a cancel, which is a page's clean-up: a page that leaves before its window has loaded
// mounts nothing.

import { reducedMotion, saveData } from '../lifecycle';

export function later(mount: () => void): () => void {
  if (reducedMotion() || saveData()) return () => {};
  let left = false;
  const run = (): void => {
    if (!left) mount();
  };
  const quiet = (): void => {
    if (typeof requestIdleCallback === 'function') requestIdleCallback(run, { timeout: 2000 });
    else setTimeout(run, 200);
  };
  if (document.readyState === 'complete') quiet();
  else window.addEventListener('load', quiet, { once: true });
  return () => {
    left = true;
  };
}
