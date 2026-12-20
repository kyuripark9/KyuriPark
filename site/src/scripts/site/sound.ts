// Sound is off until the visitor turns it on (the footer's toggle). Nothing is audible yet:
// whatever plays a sound next round asks soundOn() first, or listens for the "sound" event.
//
//   import { soundOn } from '@/scripts/site/sound';
//   document.addEventListener('sound', (event) => console.log((event as CustomEvent<boolean>).detail));

const KEY = 'sound';

export function soundOn(): boolean {
  try {
    return localStorage.getItem(KEY) === 'on';
  } catch {
    return false; // storage is blocked: stay quiet
  }
}

export function setSound(on: boolean): void {
  try {
    localStorage.setItem(KEY, on ? 'on' : 'off');
  } catch {
    // not kept, but it still holds for this page
  }
  document.dispatchEvent(new CustomEvent<boolean>('sound', { detail: on }));
}
