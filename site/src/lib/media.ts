// Pictures and videos, by the path the content gives them. Server-side only (frontmatter).
//
//   const stage = await img('typelab/stage.jpg');     → <Picture src={stage} ... />
//   const loop = video('typelab/stage.mp4');          → <video src={loop.src} ... />
//
// Pictures: every file in ../assets/images is within reach through the glob below, and only the
// ones a page asks for end up in dist. The bundler does write every original into dist/_astro
// first; Astro deletes the originals it made derivatives of, and the "kyuri" integration in
// astro.config.mjs deletes the ones no page mentions (see pruneUnusedImages there).
import type { ImageMetadata } from 'astro';
import { getImage } from 'astro:assets';
import videos from '../data/videos.json';

const ROOT = '../../../assets/images/';

const pictures = import.meta.glob<{ default: ImageMetadata }>(
  '../../../assets/images/**/*.{jpg,jpeg,png,webp,gif,avif}',
);

/** "assets/images/about/portrait.webp", "/typelab/stage.jpg" and "typelab/stage.jpg" all name the same kind of path. */
function clean(path: string): string {
  return path.replace(/^\/+/, '').replace(/^assets\/images\//, '');
}

/**
 * A picture in assets/images, for astro:assets (Picture, Image, getImage).
 * @param path relative to assets/images, for example "typelab/stage.jpg". A leading
 *   "assets/images/" is allowed, so site.json's paths can be passed as they are.
 * @throws when there is no such file, naming it.
 */
export async function img(path: string): Promise<ImageMetadata> {
  const file = clean(path);
  const load = pictures[ROOT + file];
  if (!load) {
    throw new Error(
      `img("${path}"): there is no assets/images/${file} (pictures are .jpg, .jpeg, .png, .webp, .gif or .avif)`,
    );
  }
  return (await load()).default;
}

/**
 * A film's still as its poster: one AVIF, as a <video> takes one file for every screen. It stands for
 * the second or so before the film itself, so it is made light to come first.
 */
export async function poster(path: string, width = 1920): Promise<string> {
  const picture = await img(path);
  return (await getImage({ src: picture, width: Math.min(picture.width, width), format: 'avif', quality: 50 })).src;
}

/** True when assets/images holds this picture. */
export function hasImg(path: string): boolean {
  return ROOT + clean(path) in pictures;
}

/** What src/data/videos.json holds for one video (written by the video encode script). */
export interface VideoEntry {
  /** The H.264 file's URL, under /v/. */
  src: string;
  /** An AV1 file's URL, where it came out smaller. */
  av1?: string;
  width: number;
  height: number;
  /** Seconds. */
  duration: number;
  /** The H.264 file's size. */
  bytes: number;
  hasAudio: boolean;
  /** The encode script's own notes: the AV1 file's size (0 when none was kept), and that AV1 was tried and did not pay. */
  av1Bytes?: number;
  av1Tried?: boolean;
}

/**
 * What video() gives a page. In a production build it is always a whole VideoEntry. In dev, a video
 * that has not been encoded yet comes back as { src: "/media-src/<path>", pending: true } with no
 * sizes, so read width, height and the rest as optional.
 */
export interface VideoInfo extends Partial<Omit<VideoEntry, 'src'>> {
  src: string;
  /** Dev only: not encoded yet, playing the original from assets/images. */
  pending?: true;
}

const entries: Record<string, VideoEntry> = videos;

/**
 * A video, by its path relative to assets/images, for example "typelab/stage.mp4".
 * @throws in a production build when src/data/videos.json has no entry for it, naming it.
 */
export function video(path: string): VideoInfo {
  const file = clean(path);
  const entry = entries[file];
  if (entry) return entry;
  if (import.meta.env.DEV) return { src: `/media-src/${file}`, pending: true };
  throw new Error(
    `video("${path}"): src/data/videos.json has no entry for "${file}". Encode it into public/v and add its entry.`,
  );
}

/** True when src/data/videos.json has this video. */
export function hasVideo(path: string): boolean {
  return clean(path) in entries;
}

const SYNCED: Array<[from: RegExp, to: string]> = [
  [/^assets\/prototypes\//, '/prototypes/'],
  [/^assets\/locked\//, '/locked/'],
  [/^assets\/icons\//, '/icons/'],
  [/^assets\/Kyuri-Park-Resume\.pdf$/, '/Kyuri-Park-Resume.pdf'],
  [/^assets\/images\/og\.png$/, '/og.png'],
];

/**
 * The URL of a file that scripts/sync-assets.mjs copies into public/, from its path in the repo:
 * "assets/Kyuri-Park-Resume.pdf" → "/Kyuri-Park-Resume.pdf", "assets/prototypes/light-life" →
 * "/prototypes/light-life", "assets/images/og.png" → "/og.png".
 * @throws for a path that is not synced (a picture goes through img(), a video through video()).
 */
export function assetUrl(repoPath: string): string {
  const path = repoPath.replace(/^\/+/, '');
  for (const [from, to] of SYNCED) {
    if (from.test(path)) return path.replace(from, to);
  }
  throw new Error(
    `assetUrl("${repoPath}"): not a synced file. Synced: assets/prototypes/, assets/locked/, assets/icons/, the resume and og.png.`,
  );
}
