// Sound is off until the visitor turns it on (the footer's toggle), and then the site has one
// sound: a soft pop, at the intro's burst and when the footer's magpie pecks the persimmon.
//
//   import { pop, soundOn } from '@/scripts/site/sound';
//   pop();                                  // silent unless sound is on and the page may sound
//   document.addEventListener('sound', (event) => console.log((event as CustomEvent<boolean>).detail));
//
// There is no audio file: the pop is a sine that falls from 520 to 170 Hz in 70 ms under an
// envelope of 130 ms, at a peak of 0.16 (about -16 dB), made with the Web Audio API when asked for.
// A browser lets a page sound only after a press or a key. With sound on, the first of those
// makes the audio context; until then pop() does nothing, so a pop that nobody asked to hear
// (the intro bursting by itself on a later visit) stays silent and the console stays clean.

const KEY = 'sound';

function stored(): boolean {
  try {
    return localStorage.getItem(KEY) === 'on';
  } catch {
    return false; // storage is blocked: stay quiet
  }
}

let on = typeof localStorage === 'undefined' ? false : stored();
let audio: AudioContext | undefined;

export function soundOn(): boolean {
  return on;
}

export function setSound(value: boolean): void {
  on = value;
  try {
    localStorage.setItem(KEY, on ? 'on' : 'off');
  } catch {
    // not kept, but it still holds for this page
  }
  wake(); // the press on the toggle is itself what the browser waits for
  document.dispatchEvent(new CustomEvent<boolean>('sound', { detail: on }));
}

/** A press or a key, with sound on: make the audio context, or start it again. */
function wake(): void {
  if (!on || audio?.state === 'running') return;
  try {
    audio ??= new AudioContext();
    void audio.resume().catch(() => {});
  } catch {
    // no Web Audio here: stay quiet
  }
}

if (typeof window !== 'undefined') {
  // Capturing, on the window: before any handler that answers the same press with a pop().
  for (const type of ['pointerdown', 'pointerup', 'keydown', 'click']) {
    window.addEventListener(type, wake, { capture: true, passive: true });
  }
}

/** A soft pop, if the visitor has turned sound on and has pressed or typed since the page came. */
export function pop(): void {
  const context = audio;
  if (!on || !context) return;
  const asked = performance.now();
  // A context still starting (the press that asked for the pop is what starts it) plays the
  // pop as soon as it runs, but not one that has gone stale.
  const play = (): void => {
    if (on && context.state === 'running' && performance.now() - asked < 400) voice(context);
  };
  if (context.state === 'running') play();
  else void context.resume().then(play, () => {});
}

function voice(context: AudioContext): void {
  const at = context.currentTime;
  const tone = context.createOscillator();
  const level = context.createGain();
  tone.frequency.setValueAtTime(520, at);
  tone.frequency.exponentialRampToValueAtTime(170, at + 0.07);
  level.gain.setValueAtTime(0, at);
  level.gain.linearRampToValueAtTime(0.16, at + 0.004);
  level.gain.exponentialRampToValueAtTime(0.001, at + 0.13);
  level.gain.linearRampToValueAtTime(0, at + 0.14);
  tone.connect(level).connect(context.destination);
  tone.start(at);
  tone.stop(at + 0.15);
}
