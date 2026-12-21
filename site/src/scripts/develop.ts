// The end both films share. Each burns out to white; then what is under it develops like a
// photograph, coming into focus and settling back while the white goes to black in "lighten", so
// the darks come last.
const WHITE = 950; // ms, the white layer to black
const BLUR = [8, 850] as const; // px out of focus at first, ms to come in
const CLOSE = [1.06, 1050] as const; // how close at first, ms to settle

/** What develops: scaled and in focus over its time. */
export const settleIn = (el: Element): Animation[] => [
  el.animate([{ transform: `scale(${CLOSE[0]})` }, { transform: 'none' }], {
    duration: CLOSE[1],
    easing: 'cubic-bezier(.25,.6,.4,1)',
    fill: 'both',
  }),
  el.animate([{ filter: `blur(${BLUR[0]}px)` }, { filter: 'blur(0px)' }], {
    duration: BLUR[1],
    easing: 'cubic-bezier(.45,0,.55,1)',
    fill: 'both',
  }),
];

/** The white layer going out. */
export const whiteOut = (light: Element): Animation =>
  light.animate([{ backgroundColor: getComputedStyle(light).backgroundColor }, { backgroundColor: '#000' }], {
    duration: WHITE,
    easing: 'cubic-bezier(.4,0,.6,1)',
    fill: 'both',
  });

export const SETTLE_MS = CLOSE[1];

const smooth = (t: number): number => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

/** A film's subtitles, shown by its clock; "Pop!" burns away with the picture. */
export function subtitles(film: HTMLElement): (t: number) => void {
  const lines = [...film.querySelectorAll<HTMLElement>('.film-line')].map((el) => ({
    el,
    at: Number(el.dataset.at),
    to: Number(el.dataset.to),
  }));
  const pop = film.querySelector<HTMLElement>('.film-line.is-pop');
  const [burn0 = 0, burn1 = 0] = (film.dataset.burn ?? '').split(',').map(Number);
  return (t) => {
    for (const { el, at, to } of lines) el.classList.toggle('is-on', t >= at && t < to);
    if (pop && burn1 > burn0) {
      pop.style.opacity = t > burn0 ? String((1 - smooth((t - burn0) / (burn1 - burn0))) ** 2) : '';
    }
  };
}
