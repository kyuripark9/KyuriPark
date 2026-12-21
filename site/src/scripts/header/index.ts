// The header's reading of the page under it: its own words black or white (tone.js), and the
// page's words fading out before they reach them (words.js).
import { onPage } from '../lifecycle';
import { headerTone } from './tone.js';
import { wordsUnder } from './words.js';

onPage(() => {
  const header = document.querySelector<HTMLElement>('.site-header');
  if (!header?.querySelector('.site-nav')) return;
  const stop = new AbortController();
  const tone = headerTone(header, stop.signal);
  wordsUnder(header, tone.found, stop.signal);
  return () => stop.abort();
});
