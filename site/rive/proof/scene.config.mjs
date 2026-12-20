// The toolchain's proof: the header logo's dot magpie (assets/logo/magpie-dots-small.svg, the one
// drawn inline in redesign/work-screen/index.html's header) with its wingbeat.
// Build: node site/rive/tools/build.mjs site/rive/proof
import { groupsFromMap, pathFrames, svgFigure } from '../tools/index.mjs';

const bird = svgFigure('logo/magpie-dots-small.svg'); // 60 dots, viewBox "0 1 20 9", r 0.44

// The rest pose, a letter a dot (node site/rive/tools/dots.mjs logo/magpie-dots-small.svg prints
// the same picture): w wing, h head, t tail, b body.
const split = groupsFromMap(
  `
  ....w.w.w...........
  .....w.w.w..........
  ......wwwww.........
  .......wwwww........
  ........wwwww.......
  .........wwww..hh...
  ........bbbbbbbhhhh.
  ttttttttbbbbbbbbb...
  ..........bbbbb.....
  `,
  { w: 'wing', h: 'head', t: 'tail', b: 'body' },
);

export default {
  // Artboard units per grid unit. The artboard is 22 x 14 grid units: the logo's 20 x 9 box with
  // one unit of room at each side, three above (row 0's wing tips, and the hop) and two below
  // (the downstroke). The still SVG's box is the artboard's 10, 30, 200, 90.
  pitch: 10,
  figures: {
    bird: {
      figure: bird,
      at: [1, 2], // the artboard place of the figure's cell 0, 0 (its top left corner), in grid units
      groups: {
        // The wing is also every dot the rest pose does not have: the wingbeat's other feathers.
        wing: { cells: split.wing, match: (dot) => dot.rest === 0, pivot: [12.5, 6.5] },
        head: { cells: split.head, pivot: [15.5, 6.5] },
        tail: { cells: split.tail, pivot: [8, 7.5] },
        body: split.body,
      },
      animations: {
        // Six frames at 12 fps; the bird rises half a row, then a row, on the downstroke (dy).
        flap: { frames: pathFrames('logo/magpie-dots-small-flap.json', { colors: bird.colors }) },
      },
    },
  },
};
