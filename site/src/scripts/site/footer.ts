// The footer: the email copies itself, and the sound toggle remembers its state.
import { onPage } from '../lifecycle';
import { setSound, soundOn } from './sound';
import { toast } from './toast';

onPage(() => {
  const stop = new AbortController();
  const { signal } = stop;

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
          // The footer scene answers this next round (the magpie pecks).
          document.dispatchEvent(new CustomEvent('email-copied'));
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
    sound.addEventListener(
      'click',
      () => {
        const on = sound.getAttribute('aria-pressed') !== 'true';
        setSound(on);
        show(on);
      },
      { signal },
    );
  }

  return () => stop.abort();
});
