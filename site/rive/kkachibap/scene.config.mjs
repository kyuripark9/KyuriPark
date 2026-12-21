// kkachibap: the footer's scene. A branch with the last persimmon on it; the magpie lands, pecks,
// and the persimmon pops (REDESIGN-PLAN.md 5.3).
// Build: node site/rive/tools/build.mjs site/rive/kkachibap
//
// The grid: 10 artboard units are one grid unit, and one grid unit is 6 CSS px on the page (twice
// the header logo's dot, as the footer's still persimmon is drawn). The picture is laid out on a
// stage of 42 x 38 grid units, and everything below is in the stage's columns and rows:
//
//   rows  0 to  9   headroom: only a raised wing, the peck's tail and the bird's coming and
//                   going reach up here
//   rows 10 to 17   the magpie when it sits, columns 0 to 28 (its folded wing 10 to 12, its
//                   body 13 to 17)
//   row  18         its two feet
//   row  19         the branch, columns 9 to 39
//   rows 20 to 36   the persimmon (assets/logo/persimmon-footer.svg), columns 22 to 39
//   row  37, columns 40 and 41   room for the persimmon to swing and dip into
//
// The artboard is the stage with room round it for the bird's coming and going, so that the
// canvas's edge never cuts it: STAGE says where the stage's corner is on the artboard (14 columns
// in: the magpie fades in over its last 14 columns of flight, whole; 3 rows down: it is gone
// before it would pass the top). 56 x 41 grid units, 336 x 246 CSS px.
//
// The still (still.svg, written by still.mjs) is the scene's first frame, the branch and the
// persimmon, cut to the rectangle STILL of the stage: 40 x 26 grid units, 240 x 156 CSS px, which
// the footer stands at the bottom right of its 240 x 160 box. BOX is that rectangle on the
// artboard, in artboard units: mountRive's box. Everything at rest is inside it; only motion
// reaches past (to the left and above for the bird, 12 px to the right and 6 px below for the
// persimmon's swing and dip).
//
// How colour is done (the template's slots, see ../tools/rml.mjs):
//   ink      the ink dots of the bird, its feet and the branch are bound to the view model's
//            colour "ink": the page sets it to the footer's text colour, so the same file is ink
//            on paper and paper on night.
//   ripeness the persimmon's flesh is six bands of dots, each with a fill of its own that the
//            timeline "Ripen" keys; a joystick bound to the view model's number scrubs it.
//   the pop  its 18 bits must be drawn over the bird while they belong to the persimmon's own
//            nodes (they swing with it), so they alone are drawn the roundabout way: the group is
//            geometry only (opacity 0), and a rectangle with the bits' fill is clipped to it at
//            the top of the artboard.
import { pathFrames, svgFigure, INK } from '../tools/index.mjs';

/** The artboard, in grid units, and where the stage's corner is on it. */
export const ARTBOARD = [56, 41];
export const STAGE = [14, 3];
/** The still's rectangle on the stage, in grid units: [column, row, columns, rows]. */
export const STILL = [0, 11, 40, 26];
/** The same rectangle on the artboard, in artboard units: the box for mountRive. */
export const BOX = [(STAGE[0] + STILL[0]) * 10, (STAGE[1] + STILL[1]) * 10, STILL[2] * 10, STILL[3] * 10];
/** The site's ink (tokens.css --ink): the colour the bound dots have until the page sets "ink". */
export const SITE_INK = '121211';
/** Where each figure's cell 0, 0 sits on the artboard, in grid units. */
export const FRUIT_AT = [22, 20];
export const BIRD_AT = [0, 1];

// A number from 0 to 1 for a cell, the same every build.
const hash = (col, row, salt = 0) => {
  const v = Math.sin(col * 12.9898 + row * 78.233 + salt * 37.719) * 43758.5453;
  return v - Math.floor(v);
};

// ── the persimmon ────────────────────────────────────────────────────────────────────────────
const fruit = svgFigure('logo/persimmon-footer.svg'); // 231 dots on 18 x 17: 197 orange, 34 calyx
const ORANGE = fruit.colors[0]; // ff7c32
const flesh = fruit.dots.filter((dot) => dot.color === ORANGE);
const isFlesh = new Set(flesh.map((dot) => `${dot.col},${dot.row}`));

// The pop's bits: the dots the beak strikes (a bite at the fruit's left shoulder) and some of
// the rim round to the left and over the top. The right side and the bottom keep theirs: the
// canvas ends there, and a dot that flew that way would be cut off.
export const STRIKE = [3.5, 5.5]; // where the beak lands, in the fruit's own grid units
const CENTRE = [9, 9];
const onRim = (dot) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dc, dr]) => !isFlesh.has(`${dot.col + dc},${dot.row + dr}`) && !fruit.dots.some((d) => d.col === dot.col + dc && d.row === dot.row + dr));
const isBit = (dot) => {
  if (dot.color !== ORANGE) return false;
  const reach = Math.hypot(dot.col + 0.5 - STRIKE[0], dot.row + 0.5 - STRIKE[1]);
  if (reach < 2.15) return true;
  if (!onRim(dot)) return false;
  if (dot.col >= 13 || dot.row >= 14) return false;
  return hash(dot.col, dot.row, 1) < 0.3;
};

// Ripening goes dot by dot, from the bottom of the fruit up, raggedly: each dot is in one of six
// bands, and the bands change colour one after another (the template's timeline "Ripen").
const BANDS = 6;
const order = flesh
  .filter((dot) => !isBit(dot))
  .map((dot) => ({ key: `${dot.col},${dot.row}`, score: (16 - dot.row) / 16 + hash(dot.col, dot.row, 2) * 0.9 }))
  .sort((a, b) => a.score - b.score);
const bandOf = new Map(order.map((entry, i) => [entry.key, Math.floor((i * BANDS) / order.length)]));
const bandGroups = Object.fromEntries(Array.from({ length: BANDS }, (_, band) => [`band${band}`, { match: (dot) => bandOf.get(`${dot.col},${dot.row}`) === band && dot.color === ORANGE }]));

// The pop, at 60 fps, counted from the beak's strike (the template adds it to "Peck" from frame
// POP_AT on): each bit flies out from the fruit's middle, a little up, falls and shrinks to
// nothing; later it grows back where it was, one after another.
export const POP_AT = 13;
const EXPO_OUT = [0.16, 1, 0.3, 1];
const pop = (dot) => {
  if (!isBit(dot)) return undefined;
  const dx = dot.col + 0.5 - CENTRE[0];
  const dy = dot.row + 0.5 - CENTRE[1];
  const far = Math.hypot(dx, dy) || 1;
  const near = Math.max(0, 1 - Math.hypot(dot.col + 0.5 - STRIKE[0], dot.row + 0.5 - STRIKE[1]) / 6); // 1 at the strike
  const speed = 2.2 + 2.6 * hash(dot.col, dot.row, 3) + 1.6 * near;
  const out = Math.min(-0.4, (dx / far) * speed - 0.8 * near); // always leftwards a little: the room is there
  const up = (dy / far) * speed * 0.5 - 1.2 - 1.4 * hash(dot.col, dot.row, 4);
  // It falls 5.5 to 8.5 rows, but never past the stage's last row: the artboard ends there.
  const floor = 37.3 - (FRUIT_AT[1] + dot.row + 0.5);
  const fall = Math.min(5.5 + 3 * hash(dot.col, dot.row, 5), floor - up);
  const t0 = POP_AT + Math.round(3 * hash(dot.col, dot.row, 6) * (1 - near));
  const gone = t0 + 30 + Math.round(8 * hash(dot.col, dot.row, 7));
  const back = POP_AT + 52 + Math.round(26 * hash(dot.col, dot.row, 8));
  const r = (n) => Number(n.toFixed(2));
  // The fall is one eased segment from where the dot was to where it ends: the ease's first
  // handle is below 0, so the dot rises first (by about `up`) and then drops.
  const lift = r(Math.min(-0.1, (up * 1.6) / (up + fall)));
  return {
    dx: [[t0, 0, EXPO_OUT], [gone, r(out)], [gone + 1, 0]],
    dy: [[t0, 0, [0.2, lift, 0.75, 0.45]], [gone, r(up + fall)], [gone + 1, 0]],
    size: [[t0, 1, [0.5, 0, 0.9, 0.5]], [gone, 0], [back, 0, EXPO_OUT], [back + 9, 1.2, [0.4, 0, 0.6, 1]], [back + 16, 1]],
  };
};
/** The pop's last key, in frames after frame 0 of "Peck". */
export const POP_END = POP_AT + 52 + 26 + 16;

// ── the magpie ───────────────────────────────────────────────────────────────────────────────
// assets/logo/magpie-footer.svg is the bird in flight, its wing raised: the rest pose, pose 0.
// Its wingbeat (magpie-footer-flap.json, 12 frames at 15 fps) is read with the body held still:
// the source lifts the whole bird as the wing comes down (up to six rows), and with a reach of
// six rows pathFrames finds that lift as each frame's dy and leaves the tail, the body and the
// head where the rest pose has them. The lift is not kept in the poses (dy 0): the template keys
// it by hand on the node "lift", so a pose is only which dots are lit. Pose 9, the wing laid
// back over the body, is the bird sitting.
//
// The poses are thirteen: the twelve of the source, and pose 0 once more at the end (pose 12).
// A joystick picks the pose by number, and a blend between two states passes through the numbers
// between: from the raised wing as pose 12 back to the folded wing (9) it passes 11 and 10, the
// wing folding, where from pose 0 it would pass 1 to 8, a whole downstroke.
//
// The bird is two figures, its ink dots and its light ones: the ink follows the page's colour,
// the light does not. Both have the same four groups.
const bird = svgFigure('logo/magpie-footer.svg'); // 172 dots on 29 x 17: 107 ink, 65 light
const beat = pathFrames('logo/magpie-footer-flap.json', { colors: bird.colors, reach: 6 });
/** The source's lift for each pose, in rows (negative is up): 0 -0.4 -1.5 -3 -4.5 -5.6 -6 -5.6 -4.5 -3 -1.5 -0.4 */
export const LIFT = beat.frames.map((frame) => frame.dy);
/** How many poses the joystick "pose" picks from, and the joystick's value for pose i. */
export const POSES = beat.frames.length + 1;
export const poseValue = (i) => Number((-1 + (2 * i + 1) / POSES).toFixed(4));
const only = (color) => ({
  figure: { ...bird, source: `${bird.source} (${color})`, colors: [color], dots: bird.dots.filter((dot) => dot.color === color) },
  poses: { source: beat.source, fps: beat.fps, frames: [...beat.frames, beat.frames[0]].map((frame) => ({ dy: 0, dots: frame.dots.filter((dot) => dot.color === color) })) },
});

// Wing: everything over the back (rows 0 to 11) and under the belly (rows 17 and down, the
// downstroke). Head: from column 23. Tail: to column 10. The rest is the body.
const part = (dot) => {
  if (dot.row <= 11 && !(dot.col >= 23 && dot.row >= 10)) return 'wing';
  if (dot.row >= 17) return 'wing';
  if (dot.col >= 23) return 'head';
  if (dot.col <= 10) return 'tail';
  return 'body';
};
const parts = Object.fromEntries(['wing', 'head', 'tail', 'body'].map((name) => [name, { match: (dot) => part(dot) === name }]));
const birdFigure = (color) => {
  const { figure, poses } = only(color);
  return {
    figure,
    at: [0, 0], // the template places the groups itself, under the bird's own nodes
    groups: parts,
    // The pose library: thirteen poses, one a frame. Nothing plays it: the joystick "pose" shows
    // the frame its value selects, and the bird's animations key that value.
    animations: { poses: { frames: poses, loop: 'oneShot' } },
  };
};

// ── the branch ───────────────────────────────────────────────────────────────────────────────
// Drawn here, on the artboard's own grid: one row of dots that comes in from the right, where
// the tree is, with a spur, its ends thinning to nothing as a halftone does.
const thin = { 9: 0.33, 10: 0.55, 11: 0.77, 37: 0.77, 38: 0.55, 39: 0.33 };
const twig = [];
for (let col = 9; col <= 39; col += 1) twig.push({ col, row: 19, d: thin[col] ?? 0.88, color: INK });
twig.push({ col: 35, row: 18, d: 0.88, color: INK }, { col: 36, row: 17, d: 0.66, color: INK }, { col: 37, row: 16, d: 0.44, color: INK });
const branch = { source: 'scene.config.mjs', cols: 40, rows: 37, viewBox: [0, 0, 40, 37], colors: [INK], dots: twig };

export default {
  pitch: 10,
  figures: {
    fruit: {
      figure: fruit,
      at: [0, 0], // the template places the groups, under the fruit's own nodes
      groups: {
        calyx: { match: (dot) => dot.color !== ORANGE },
        bits: { match: isBit },
        ...bandGroups,
      },
      animations: { pop: { fps: 60, duration: POP_END, loop: 'oneShot', tracks: pop } },
    },
    ink: birdFigure(bird.colors[0]),
    pied: birdFigure(bird.colors[1]),
    branch: { figure: branch, at: [0, 0] },
  },
};
