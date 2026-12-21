// The story's one clock (story.ts keeps it; figure.ts reads it): Home's opening as a short film
// that plays by itself, in the original opening's manner (assets/js/opening.js: a black screen,
// the figure in the middle, one line of words at a time under it).
//
//   The magpie's dots light up out of focus and come in. Her lines, a sentence at a time: "Hi,
//   I'm Kyuri.", "I grew up in a village full of magpies.", "Back home, they bring good luck."
//   As the last goes, the magpie turns into the persimmon, which ripens through the next lines.
//   Then she types "I'll make your products", then "...", as the fruit swells and throbs at each
//   dot; under a second after the last letter it bursts, its dots gather into POP!, large, where
//   it was, and the word flies to the end of her line and lands on its own POP!. Her portrait
//   unfurls out of the word where the fruit was, and the links come up under the line.
//
// A line is on screen for as long as it takes to read, briskly: a little time for any line and
// a little more a letter. All times are ms from the start; everything is a function of them, so
// a jump (a click goes on to the next line) is only a new time.

export interface Line {
  text: string;
  /** Its chapter: 0 the magpie's, 1 the persimmon's. */
  chapter: number;
  at: number;
  to: number;
}

export interface Timeline {
  /** The lines before the last, one at a time. */
  lines: Line[];
  /** The place ("Kkachiul, Korea") stands over the magpie's lines from here to here. */
  place: [number, number];
  /** The magpie's dots are lit and in focus by here. */
  lit: number;
  /** The magpie turns into the persimmon, from here to here; it has ripened by `ripe`. */
  turn: number;
  formed: number;
  ripe: number;
  /** The last line begins: the caret, then */
  start: number;
  /** when each letter of it is typed, */
  keys: number[];
  /** and each dot of the ellipsis (the fruit throbs with each). */
  dots: number[];
  /** The burst: the fruit's dots are thrown out, */
  pop: number;
  /** gather into the word POP!, large, where the fruit was, */
  gather: number;
  /** hold there, */
  hold: number;
  /** fly to the line's POP!, */
  travel: number;
  /** and land on it: the line's own POP! shows. */
  land: number;
  /** The portrait begins (the word's dots go on into it), and takes this long to grow. */
  photo: number;
  face: number;
  /** The links under the line come up. */
  after: number;
  /** All of it. */
  end: number;
}

/** How long a line stays: this much for any line, and this much a letter. */
const LINE = 380;
const LETTER = 32;
/** Between one line going and the next coming. */
const GAP = 110;
/** The first line, and the magpie's dots coming into focus. */
const FIRST = 450;
const LIT = 750;
/** The magpie's turn into the persimmon. */
const TURN = 650;

/** The same rhythm at every visit, a little uneven, as a hand types. */
function seeded(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a * 16807) % 2147483647;
    return a / 2147483647;
  };
}

/**
 * `chapters`: the lines of the magpie's chapter and of the persimmon's, a sentence each.
 * `typed`: the last line, as she types it ("I'll make your products").
 */
export function timeline(chapters: string[][], typed: string): Timeline {
  const lines: Line[] = [];
  let t = FIRST;
  let turn = t;
  let formed = t;
  chapters.forEach((sentences, chapter) => {
    if (chapter === 1) {
      // the turn begins as the magpie's last line goes; the persimmon's first comes during it
      turn = t - GAP + 60;
      formed = turn + TURN;
      t = turn + TURN * 0.45;
    }
    for (const text of sentences) {
      const to = t + LINE + LETTER * text.length;
      lines.push({ text, chapter, at: Math.round(t), to: Math.round(to) });
      t = to + GAP;
    }
  });
  const magpie = lines.filter((line) => line.chapter === 0);
  const place: [number, number] = [magpie[1]?.at ?? FIRST, magpie[magpie.length - 1]?.to ?? FIRST];
  const told = lines[lines.length - 1]?.to ?? t;
  const ripe = told - 200;
  const start = told + 200;

  const luck = seeded(7);
  const keys: number[] = [];
  let k = start + 220; // the caret blinks once before the first key
  for (const char of typed) {
    keys.push(Math.round(k));
    k += 26 + 18 * luck() + (char === ' ' ? 30 : 0);
  }
  const last = keys[keys.length - 1] ?? k;
  const dots = [last + 180, last + 340, last + 500];
  const pop = last + 760;
  const gather = pop + 520;
  const hold = gather + 420;
  const travel = hold + 140;
  const land = travel + 480;
  const photo = land + 60;
  const face = 1000;
  return {
    lines,
    place,
    lit: LIT,
    turn: Math.round(turn),
    formed: Math.round(formed),
    ripe: Math.round(ripe),
    start: Math.round(start),
    keys,
    dots,
    pop,
    gather,
    hold,
    travel,
    land,
    photo,
    face,
    after: photo + 500,
    end: photo + face + 250,
  };
}
