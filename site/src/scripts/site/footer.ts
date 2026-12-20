// The footer: the email copies itself, the magpie answers (the kkachibap scene, mounted in the
// box that holds its still), and the sound toggle remembers its state.
//
// The scene is no part of the first load: its wiring is asked for when the window has loaded
// (../rive/later.ts) and the Rive runtime later still. Under reduced motion or Save-Data nothing
// is asked for: the still stays, and the copy, its toast and its pop work as they do here.
import { onPage } from '../lifecycle';
import { later } from '../rive/later';
import type { KkachibapHandle } from '../rive/kkachibap';
import { pop, setSound, soundOn } from './sound';
import { toast } from './toast';

onPage(() => {
  const stop = new AbortController();
  const { signal } = stop;

  // The scene: the pointer anywhere over the footer (or the keyboard's focus in it) brings the
  // magpie; a copy makes it peck, and the persimmon pops as the beak strikes.
  let scene: KkachibapHandle | undefined;
  let heard = false; // this copy's pop has sounded already, with no peck to wait for
  const box = document.querySelector<HTMLElement>('[data-scene="kkachibap"]');
  const leave = box
    ? later(() => {
        void import('../rive/kkachibap').then(({ mountKkachibap }) => {
          if (signal.aborted) return;
          scene = mountKkachibap(box, {
            onPeck() {
              if (!heard) pop();
              heard = false;
            },
          });
        });
      })
    : undefined;

  // Without a clipboard the email stays what the HTML says it is: a mailto link.
  const mail = document.querySelector<HTMLAnchorElement>('a[data-copy]');
  const address = mail?.dataset.copy;
  if (mail && address && navigator.clipboard) {
    mail.setAttribute('role', 'button');
    mail.querySelector<HTMLElement>('[data-copy-label]')?.removeAttribute('hidden');
    const copy = (event: Event) => {
      event.preventDefault();
      navigator.clipboard.writeText(address).then(
        () => {
          toast('Email copied.');
          // The pop belongs to the peck. With no magpie to peck (the still), it comes now.
          heard = scene?.state !== 'playing';
          if (heard) pop();
          document.dispatchEvent(new CustomEvent('email-copied')); // the scene hears this
        },
        () => {
          window.location.href = mail.href;
        },
      );
    };
    mail.addEventListener('click', copy, { signal });
    mail.addEventListener(
      'keydown',
      (event) => {
        if (event.key === ' ') copy(event); // a button answers to Space as well as Enter
      },
      { signal },
    );
  }

  const sound = document.querySelector<HTMLButtonElement>('button[data-sound]');
  if (sound) {
    const show = (on: boolean) => {
      sound.setAttribute('aria-pressed', String(on));
      const state = sound.querySelector('[data-sound-state]');
      if (state) state.textContent = on ? 'on' : 'off';
    };
    show(soundOn());
    sound.addEventListener('click', () => setSound(!soundOn()), { signal });
    document.addEventListener('sound', (event) => show((event as CustomEvent<boolean>).detail), { signal });
  }

  return () => {
    stop.abort();
    leave?.();
  };
});
