// The sky over a day, for the Light Life piece's tint. Times are minutes after midnight.
//
// The colours and their places round sunrise and sunset are the prototype's own (skyAt in
// assets/prototypes/light-life/app.js): black at night, indigo before sunrise, peach on the
// horizon as it comes up, blue by day, gold low at golden hour, red low as it sets, violet at
// dusk. They are written out again here because the page tints itself before the prototype is
// loaded, and nothing of the prototype may be asked for until the visitor asks. No clouds: the
// page takes the clear sky.

export type RGB = [number, number, number];
/** When the sun rises and sets, or that it does neither today. */
export type Sun = { rise: number; set: number; polar?: undefined } | { polar: 'day' | 'night' };

type Pair = [top: RGB, low: RGB];
const NIGHT: Pair = [[7, 8, 13], [18, 22, 36]];
const BEFORE: Pair = [[18, 22, 51], [58, 52, 99]];
const RISE: Pair = [[44, 58, 110], [240, 154, 120]];
const MORNING: Pair = [[63, 114, 182], [169, 205, 234]];
const DAY: Pair = [[47, 111, 194], [158, 200, 239]];
const GOLDEN: Pair = [[74, 95, 147], [244, 176, 98]];
const SET: Pair = [[42, 44, 92], [238, 106, 69]];
const DUSK: Pair = [[22, 25, 54], [91, 61, 108]];

const mix = (a: RGB, b: RGB, x: number): RGB => [
  a[0] + (b[0] - a[0]) * x,
  a[1] + (b[1] - a[1]) * x,
  a[2] + (b[2] - a[2]) * x,
];

/** The sky at t as one colour: the horizon's, with a third of the zenith's. */
export function skyAt(t: number, sun: Sun): RGB {
  let sky = NIGHT;
  if (sun.polar === 'day') sky = DAY;
  else if (!sun.polar) {
    const { rise, set } = sun;
    const mid = (rise + set) / 2;
    const stops: [number, Pair][] = [
      [rise - 75, NIGHT],
      [rise - 35, BEFORE],
      [rise, RISE],
      [Math.min(rise + 45, mid), MORNING],
      [Math.min(rise + 120, mid), DAY],
      [Math.max(set - 120, mid), DAY],
      [Math.max(set - 50, mid), GOLDEN],
      [set, SET],
      [set + 30, DUSK],
      [set + 75, NIGHT],
    ];
    const next = stops.findIndex(([at]) => at > t);
    const a = stops[next - 1];
    const b = stops[next];
    if (a && b) {
      const x = b[0] > a[0] ? (t - a[0]) / (b[0] - a[0]) : 1;
      sky = [mix(a[1][0], b[1][0], x), mix(a[1][1], b[1][1], x)];
    }
  }
  return mix(sky[1], sky[0], 0.35);
}

/** Is the sun up at t? */
export const sunUp = (t: number, sun: Sun): boolean =>
  sun.polar ? sun.polar === 'day' : t >= sun.rise && t < sun.set;

// The ground under that sky.
// On night (the site's ground): a little of the sky's own light over the night, as a dark room
// takes the window's. Night stays night, noon is a deep slate blue, golden hour and sunset a
// faint ember: the page is lit by the hour it shows. No channel passes 31 of 255, so the muted
// text stays at 6.9 : 1 or more and the text at 16.7 : 1 or more at every hour, polar days
// included (on bare night, 8.0 and 19.4).
// On paper (a page that opts in): the sky's hue laid over the paper at one lightness for every
// hour. A dark sky has little colour of its own, so its colour is measured against its own light
// (as the eye does at night): night is as faint a blue as noon, dusk as faint a violet, sunset as
// faint a peach. The paper is never dimmed, so the muted text stays at 5 : 1 or more at any hour.
const GLOW = 0.12;
const HUE = 0.125;
/** The lightness every sky is measured against (about the day's), and the least light a sky is taken to have. */
const LIGHT = 150;
const FLOOR = 24;
const KEEP = 0.988;

export function tintOf(ground: RGB, sky: RGB): RGB {
  const out: RGB = [0, 0, 0];
  const grey = 0.2126 * sky[0] + 0.7152 * sky[1] + 0.0722 * sky[2];
  const night = 0.2126 * ground[0] + 0.7152 * ground[1] + 0.0722 * ground[2] < 128;
  const gain = (LIGHT / Math.max(grey, FLOOR)) * HUE;
  for (let i = 0; i < 3; i += 1) {
    const g = ground[i] ?? 0;
    const c = sky[i] ?? 0;
    out[i] = Math.max(0, Math.min(255, night ? g + Math.max(0, c - g) * GLOW : g * KEEP + (c - grey) * gain));
  }
  return out;
}

/** "2:30 PM", as the prototype's app writes a time. */
export function clock(t: number): string {
  const m = ((Math.round(t) % 1440) + 1440) % 1440;
  const h = Math.floor(m / 60);
  return `${h % 12 || 12}:${String(m % 60).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
}
