// The site's drawn marks, read from ../assets/logo as text so they are inline SVG: sharp at any
// size, in the text's color. The magpie's wingbeat (frames of path data) is fetched on the first hover.
import magpie from '../../../assets/logo/magpie-dots-small.svg?raw';
import persimmon from '../../../assets/logo/persimmon-film.svg?raw';
import magpieFlap from '../../../assets/logo/magpie-dots-small-flap.json?url&no-inline';

export interface Mark {
  viewBox: string;
  /** "20 / 9", for the CSS aspect-ratio. */
  ratio: string;
  paths: { d: string; fill?: string }[];
  /** The address of its frames, if it has any. */
  flap?: string;
}

function read(svg: string, flap?: string): Mark {
  const viewBox = /viewBox="([^"]+)"/.exec(svg)?.[1];
  if (!viewBox) throw new Error('marks: a mark has no viewBox');
  const [, , width, height] = viewBox.split(/\s+/);
  const paths = [...svg.matchAll(/<path\b[^>]*>/g)].map(([tag]) => {
    const d = /\bd="([^"]+)"/.exec(tag)?.[1];
    if (!d) throw new Error('marks: a path has no d');
    const fill = /\bfill="([^"]+)"/.exec(tag)?.[1];
    return fill && fill !== 'currentColor' ? { d, fill } : { d };
  });
  return { viewBox, ratio: `${width} / ${height}`, paths, flap };
}

export const MAGPIE = read(magpie, magpieFlap);
/** The opening film's persimmon in its lit dots (tools/logo/kam_film.py), 37 by 34: its paths, as they are. */
export const PERSIMMON = (persimmon.match(/<path\b[^>]*>/g) ?? []).join('');
