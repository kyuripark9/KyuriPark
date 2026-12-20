// Small helpers for the case-study components. Server-side only (frontmatter).
import path from 'node:path';
import type { ImageMetadata } from 'astro';
import sharp from 'sharp';
import { isPlaceholder, mediaPath, type Project } from '@/lib/content';

/** "4 / 5" → 0.8 */
export function ratioOf(text: string): number {
  const [width = '1', height = '1'] = text.split('/');
  return Number(width) / Number(height);
}

/** 3 → "03" */
export const two = (index: number): string => String(index).padStart(2, '0');

/** "[PLACEHOLDER: a short name]" → "[ASK KYURI: a short name]" */
export const ask = (text: string): string => text.trim().replace(/^\[PLACEHOLDER:?\s*/, '[ASK KYURI: ');

/** "No blank page. The hardest part…" → ["No blank page.", "The hardest part…"]: presentation only. */
export function lead(text: string): [head: string, rest: string] {
  const found = /^(.+?[.!?])\s+(\S.*)$/s.exec(text);
  return found ? [found[1] ?? text, found[2] ?? ''] : [text, ''];
}

/**
 * Columns of a 12-column grid for parts of unequal length, so their bottoms come out near each
 * other: by the square root of each part's length, never under 3 columns.
 */
export function shares(lengths: number[], columns = 12, least = 3): number[] {
  // More parts than one row can hold: two to a row, the odd one out across the whole row.
  if (lengths.length * least > columns) return pack(lengths.map(() => columns / 2), columns);
  const weights = lengths.map((length) => Math.sqrt(Math.max(length, 1)));
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  const spans = weights.map((weight) => Math.max(least, Math.round((weight / total) * columns)));
  // Rounding may leave the row a column over or under: the longest part takes the difference.
  let over = spans.reduce((sum, span) => sum + span, 0) - columns;
  while (over !== 0) {
    const step = Math.sign(over);
    const at = spans.indexOf(step > 0 ? Math.max(...spans) : Math.min(...spans));
    spans[at] = (spans[at] ?? least) - step;
    over -= step;
  }
  return spans;
}

/**
 * Rows that end full. Each piece asks for a number of columns; a row that cannot take the next
 * piece is stretched to the row's end, one column at a time, and so is the last row.
 */
export function pack(asks: number[], columns: number): number[] {
  const spans = asks.map((want) => Math.min(want, columns));
  let row: number[] = [];
  let used = 0;
  const close = () => {
    for (let at = 0; used < columns && row.length > 0; at = (at + 1) % row.length, used += 1) {
      const index = row[at];
      if (index !== undefined) spans[index] = (spans[index] ?? 0) + 1;
    }
    row = [];
    used = 0;
  };
  spans.forEach((want, index) => {
    if (used + want > columns) close();
    row.push(index);
    used += want;
    if (used === columns) close();
  });
  close();
  return spans;
}

/**
 * A picture as a small grid of grey values, for the checks below. Null when the file cannot be
 * read: every check then answers with its cautious default (show whole, no fade, the middle).
 * Astro gives the file's path with the picture: absolute in dev, relative to the project's root
 * in a build, which is where the build runs.
 */
const GRID = 96;
let warned = false;
async function greys(picture: ImageMetadata): Promise<Uint8Array | null> {
  const given = (picture as ImageMetadata & { fsPath?: string }).fsPath;
  if (!given) return null;
  try {
    return await sharp(path.resolve(given)).resize(GRID, GRID, { fit: 'fill' }).greyscale().raw().toBuffer();
  } catch (error) {
    if (!warned) console.warn(`[work] could not read ${given} to look at its stage:`, error);
    warned = true;
    return null;
  }
}
/** The stage's black, give or take the grain of a JPEG. */
const BLACK = 14;

/**
 * True when a frame of this shape (width / height) would cut nothing but the black stage from the
 * picture: the bands it loses, top and bottom or left and right, are black all through. A picture
 * shot on the stage may then fill its frame; anything else is shown whole.
 */
export async function onlyStageCut(picture: ImageMetadata, frame: number): Promise<boolean> {
  const data = await greys(picture);
  if (!data) return false;
  const own = picture.width / picture.height;
  const tall = own < frame; // the frame is wider than the picture: the top and bottom go
  const band = Math.ceil(((1 - (tall ? own / frame : frame / own)) / 2) * GRID);
  for (let y = 0; y < GRID; y += 1) {
    for (let x = 0; x < GRID; x += 1) {
      const along = tall ? y : x;
      if (along >= band && along < GRID - band) continue;
      if ((data[y * GRID + x] ?? 0) > BLACK) return false;
    }
  }
  return true;
}

/**
 * True when a picture on the black stage is not black at its left or right edge (NBCUniversal's
 * globe: its pool of light runs off the picture). Shown whole in a wider band, such a picture
 * needs its sides faded into the stage, or its edge shows.
 */
export async function bleeds(picture: ImageMetadata): Promise<boolean> {
  const data = await greys(picture);
  if (!data) return false;
  for (let y = 0; y < GRID; y += 1) {
    for (const x of [0, 1, GRID - 2, GRID - 1]) {
      if ((data[y * GRID + x] ?? 0) > BLACK) return true;
    }
  }
  return false;
}

/**
 * The widest shape (width / height, at most `most`) that still shows a stage picture's subject
 * with stage round it: for a phone, where a tall picture of a small object would be mostly black,
 * and for a frame that is lower than the picture. Never narrower than the frame it is given. The
 * crop is about the picture's middle. `room` is how much of the crop's height the subject may
 * take: 1.4 leaves a fifth of stage above and below it, 1.15 a little.
 */
export async function tightOf(picture: ImageMetadata, frame: number, room = 1.4, most = 1.5): Promise<number> {
  const data = await greys(picture);
  if (!data) return frame;
  let reach = 0; // how far the subject stands from the middle, as a share of the height
  for (let y = 0; y < GRID; y += 1) {
    for (let x = 0; x < GRID; x += 1) {
      if ((data[y * GRID + x] ?? 0) > BLACK) reach = Math.max(reach, Math.abs((y + 0.5) / GRID - 0.5));
    }
  }
  const seen = Math.min(1, reach * 2 * room);
  return Math.min(Math.max(picture.width / picture.height / seen, frame), most);
}

/** One film of a stage and its still: one picture, or the two halves of one (an open book). */
export interface StagePart {
  /** The loop, relative to assets/images. */
  film: string;
  stills: string[];
}

export interface Stage {
  /** One film and its still, or several side by side (the Editorial Collection: posters, then the book). */
  parts: StagePart[];
  alt: string;
  /** "contain": an object on the black stage, shown whole. "cover": a scene that fills the band. */
  fit: 'contain' | 'cover';
}

/** The stage media of a project's hero, from what the content gives it. */
export function stageOf(project: Project): Stage {
  const { hero, opener, lead } = project;
  if (hero?.type === 'stage') {
    const [loop] = hero.loops;
    if (loop) {
      return {
        parts: [{ film: mediaPath(project, loop.src), stills: [mediaPath(project, loop.poster)] }],
        alt: hero.alt,
        fit: 'contain',
      };
    }
  }
  if (hero?.type === 'video') {
    return {
      parts: [{ film: mediaPath(project, hero.src), stills: [mediaPath(project, hero.poster)] }],
      alt: hero.alt,
      fit: 'cover',
    };
  }
  if (opener) {
    // A collection: its posters first, where the content names them, then the open book. Its one
    // alt text describes them together, in that order.
    const parts: StagePart[] = [];
    if (lead) {
      parts.push({ film: mediaPath(project, lead.film), stills: lead.stills.map((still) => mediaPath(project, still)) });
    }
    parts.push({
      film: mediaPath(project, opener.motion.src),
      stills: opener.detail.slice(0, 2).map((still) => mediaPath(project, still.src)),
    });
    return { parts, alt: project.alt ?? project.plate.alt, fit: 'contain' };
  }
  return {
    parts: [{ film: project.plate.video, stills: [project.plate.image] }],
    alt: project.plate.alt,
    fit: 'cover',
  };
}

/**
 * A page's description for search results and shares: the intro, in whole sentences, as many as
 * stay within about 160 characters (the first, however long); with no intro, the statement; with neither (a collection whose
 * intro is still to be written), its type, count and years.
 */
export function describe(project: Project): string {
  const { intro, introNote, statement } = project;
  const written = intro ?? (introNote && !isPlaceholder(introNote.body) ? introNote.body : undefined);
  if (written) {
    const sentences = written.match(/[^.!?]+[.!?]+(?:\s+|$)/g) ?? [written];
    let text = '';
    for (const sentence of sentences) {
      if (text && (text + sentence).trim().length > 160) break; // search shows about 160
      text += sentence;
    }
    return text.trim();
  }
  if (statement) return statement;
  return project.collection
    ? `${project.type}: ${project.count} works, ${project.timeline}.`
    : `${project.title}: ${project.type}, ${project.timeline}.`;
}
