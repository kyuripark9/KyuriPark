// What a viewer item carries, made from a picture's path. Server-side only (frontmatter).
// The viewer itself reads nothing but these data attributes (see Viewer.astro for the contract),
// so a page may also write them by hand.
//
//   <li {...await viewerItem({ id: piece.id, image: `archive/${piece.src}`, caption: piece.caption })}>
//     <Plate ... alt={piece.alt} href={`#${piece.id}`} />
//   </li>
import { getImage } from 'astro:assets';
import { img, video } from '@/lib/media';

export interface ViewerItem {
  /** The piece's address: "027" makes it /page/#027. Left out, the viewer names it by its place. */
  id?: string;
  /** The picture shown whole, relative to assets/images. Also the film's still. */
  image: string;
  /** Its alt text, word for word. Leave it out when the item's own img says the same: the viewer reads that. */
  alt?: string;
  /** The title line. */
  caption?: string;
  /** Mono, right of the title: a year. */
  meta?: string;
  /** A sentence or two under the title. */
  text?: string;
  /** Mono capitals, right of the text: "Space", or "Object · 3D Products". */
  tags?: string;
  /** A small mono line under them: a credit. */
  note?: string;
  /** A link out, under the text. The viewer adds the ↗. */
  link?: { label: string; url: string };
  /** A film that plays, muted and looping, while its slide is the current one. Relative to assets/images. */
  video?: string;
}

/** As wide as a window gets: 1200 px of picture at 2x. */
const WIDTHS = [800, 1200, 1600, 2400];

/** The data-* attributes of one viewer item. Spread them on the element that holds its plate. */
export async function viewerItem(item: ViewerItem): Promise<Record<string, string | undefined>> {
  const meta = await img(item.image);
  const top = Math.min(meta.width, Math.max(...WIDTHS));
  const widths = [...WIDTHS.filter((width) => width < top), top];
  const height = Math.round((top * meta.height) / meta.width);
  const original = meta.format === 'jpg' ? 'jpeg' : meta.format;
  const [plain, avif] = await Promise.all([
    getImage({ src: meta, width: top, height, widths, format: original }),
    // A GIF may move, and AVIF would stop it.
    original === 'gif' || original === 'avif'
      ? undefined
      : getImage({ src: meta, width: top, height, widths, format: 'avif' }),
  ]);
  const film = item.video ? video(item.video) : undefined;

  return {
    'data-viewer-item': '',
    'data-viewer-id': item.id,
    'data-full': plain.src,
    'data-full-srcset': plain.srcSet.attribute || undefined,
    'data-full-avif': avif?.srcSet.attribute || undefined,
    // The stage is shaped before the picture arrives: the film's own size where there is one.
    'data-w': String(film?.width ?? top),
    'data-h': String(film?.height ?? height),
    'data-alt': item.alt,
    'data-caption': item.caption,
    'data-meta': item.meta,
    'data-text': item.text,
    'data-tags': item.tags,
    'data-note': item.note,
    'data-link': item.link?.url,
    'data-link-label': item.link?.label,
    'data-video': film?.src,
    'data-video-av1': film?.av1,
  };
}
