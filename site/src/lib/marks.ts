// The site's drawn marks, read from ../assets/logo as text so they are inline SVG: sharp at any
// size, in the text's color. Their wingbeats (frames of path data) are fetched on the first hover.
import magpie from '../../../assets/logo/magpie-dots-small.svg?raw';
import persimmon from '../../../assets/logo/persimmon-footer.svg?raw';
import magpieFlap from '../../../assets/logo/magpie-dots-small-flap.json?url&no-inline';
import persimmonFlap from '../../../assets/logo/persimmon-footer-flap.json?url&no-inline';

export interface Mark {
  viewBox: string;
  /** "20 / 9", for the CSS aspect-ratio. */
  ratio: string;
  paths: { d: string; fill?: string }[];
  /** The address of its frames. */
  flap: string;
}

function read(svg: string, flap: string): Mark {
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
export const PERSIMMON = read(persimmon, persimmonFlap);
