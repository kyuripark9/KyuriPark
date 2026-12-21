// The nod: on a page load with no intro, the header's magpie flaps once (600 ms). The Dot Field
// draws the logo's six wingbeat frames exactly over the still logo, which is hidden for as long;
// then the still is back and the dots go. Fetched by ./index.ts after the first paint, and the
// engine with it. If the logo's Rive scene has already taken the still's place, there is no nod.
import logo from '@/dotfield/maps/logo.json';
import { LOGO_WEIGHT } from '@/dotfield/maps';

const taken = (host: HTMLElement, still: SVGElement): boolean =>
  still.style.visibility === 'hidden' || getComputedStyle(host).opacity !== '1';

/**
 * `after` is when the page's first frame was (performance.now()): the nod waits a third of a
 * second from it, so it is seen. Resolves when the nod has begun (or was not to be), with the way
 * to call it off.
 */
export async function nod(after: number, left: () => boolean): Promise<() => void> {
  const none = (): void => undefined;
  const host = document.querySelector<HTMLElement>('[data-dot-target="logo"]');
  const still = host?.querySelector('svg');
  if (!host || !still || taken(host, still)) return none;
  const { dotfield } = await import('@/dotfield');
  const wait = after + 350 - performance.now();
  if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
  if (left() || !host.isConnected || taken(host, still)) return none;

  const field = dotfield();
  // at the still's weight (LOGO_WEIGHT), so the swaps at either end do not show
  const mark = field.sprite({ ...logo, dot: logo.dot * LOGO_WEIGHT }, { at: still, fit: 'box', z: 20, color: getComputedStyle(still).color });
  let done = false;
  // Each swap is made in one frame: the still is hidden after the frame that first draws its
  // dots, and shown after the frame that no longer draws them. Never both, never neither.
  const back = (): void => {
    if (done) return;
    done = true;
    mark.release();
    field.after(() => (host.style.opacity = ''));
  };
  field.after(() => {
    if (!done) host.style.opacity = '0';
  });
  // the last frame is the still's own; its dots come to rest a moment after it is shown
  void mark.play({ times: 1 }).then(() => setTimeout(back, 110));
  return back;
}
