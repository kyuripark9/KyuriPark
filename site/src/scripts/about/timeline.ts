// The story's last chapter, on its own clock (story.ts keeps it; figure.ts reads it). It starts
// when the chapter's words come up, with no click: she types "I'll make your products", then
// "...", and under a second after the last letter it goes POP. The persimmon swells as she types
// and throbs at each dot of the ellipsis; then it bursts, its dots gather into the word POP!,
// large, where the fruit was, and the word flies to its place at the end of her line. The
// portrait fades in where the fruit was as the word leaves it.
//
// All times are ms from the chapter's words coming up. The clock runs backwards too (the visitor
// scrolls back up): everything here is a function of it.

export interface Timeline {
  /** When each letter of the line is typed. */
  keys: number[];
  /** When each dot of the ellipsis is typed (the fruit throbs with each). */
  dots: number[];
  /** The burst: the fruit's dots are thrown out, */
  pop: number;
  /** gather into the word POP!, large, where the fruit was, */
  gather: number;
  /** hold there, */
  hold: number;
  /** fly to the line's POP!, */
  travel: number;
  /** and land on it: the line's own POP! shows and the dots go. */
  land: number;
  /** The portrait fades in; its caption and the lines under the lead follow. */
  photo: number;
  caption: number;
  after: number;
  /** All of it. */
  end: number;
}

/** The same rhythm at every visit, a little uneven, as a hand types. */
function seeded(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a * 16807) % 2147483647;
    return a / 2147483647;
  };
}

export function timeline(line: string): Timeline {
  const luck = seeded(7);
  const keys: number[] = [];
  let t = 280; // the caret blinks once before the first key
  for (const char of line) {
    keys.push(Math.round(t));
    t += 30 + 24 * luck() + (char === ' ' ? 40 : 0);
  }
  const typed = keys[keys.length - 1] ?? t;
  const dots = [typed + 240, typed + 440, typed + 640];
  const pop = typed + 960;
  const gather = pop + 620;
  const hold = gather + 520;
  const travel = hold + 180;
  const land = travel + 520;
  return { keys, dots, pop, gather, hold, travel, land, photo: travel + 180, caption: land + 160, after: land + 240, end: land + 900 };
}
