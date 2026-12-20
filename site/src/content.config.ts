// The content lives in ../content/*.json at the repo root (shared with the old site): editing text
// never needs code. These schemas are strict: a key they do not know fails the build and names the
// key, so a typo is caught. The old site's layout flags are the one exception: LEGACY lists them,
// and they are dropped before validation.
import { defineCollection } from 'astro:content';
import { file } from 'astro/loaders';
import { z } from 'astro/zod';

type Json = Record<string, unknown>;

const isObject = (value: unknown): value is Json =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** A copy of an object without the named keys. Anything that is not an object passes through. */
function without(value: unknown, keys: readonly string[]): unknown {
  if (!isObject(value)) return value;
  const copy: Json = { ...value };
  for (const key of keys) delete copy[key];
  return copy;
}

const each = (value: unknown, fn: (item: unknown) => unknown): unknown =>
  Array.isArray(value) ? value.map(fn) : value;

// The old layout's flags: where a picture sat, how it was cropped and graded. A work's "detail"
// and "motion" named its picture and loop in the old Work grid: the plates take theirs by
// convention now (src/lib/content.ts), so both are dropped, except for a collection (a work with
// a "gallery"), where they are the still and the loop of its hero.
const LEGACY = {
  project: ['featured', 'grade', 'sheets'],
  work: ['detail', 'motion'],
  hero: ['scale', 'phoneZoom'],
  loop: ['height', 'cropTop', 'cropBottom', 'fade'],
  galleryItem: ['wide'],
  opener: ['grade'],
} as const;

function parseProjects(text: string): Json[] {
  const list: unknown = JSON.parse(text);
  if (!Array.isArray(list)) throw new Error('content/projects.json must be an array of projects');
  return list.map((raw) => {
    let project = without(raw, LEGACY.project) as Json;
    if (project.gallery === undefined) project = without(project, LEGACY.work) as Json;
    if (isObject(project.hero)) {
      const hero = without(project.hero, LEGACY.hero) as Json;
      hero.loops = each(hero.loops, (loop) => without(loop, LEGACY.loop));
      if (hero.loops === undefined) delete hero.loops;
      project.hero = hero;
    }
    if (project.gallery !== undefined) {
      project.gallery = each(project.gallery, (item) => without(item, LEGACY.galleryItem));
    }
    if (project.opener !== undefined) project.opener = without(project.opener, LEGACY.opener);
    // The Editorial Collection has no slug: its address is its "page".
    return { ...project, id: project.slug ?? project.page };
  });
}

function parseArchive(text: string): Json[] {
  const list: unknown = JSON.parse(text);
  if (!Array.isArray(list)) throw new Error('content/archive.json must be an array of pieces');
  // The file's order is the order on the page.
  return list.map((item, index) => ({ ...(item as Json), index }));
}

const parseSite = (text: string): Record<string, Json> => ({ site: JSON.parse(text) as Json });

// ── shared pieces ───────────────────────────────────────────────────────────────────────────────
const text = z.string().min(1);
const textOrLines = z.union([text, z.array(text).min(1)]);
const pair = z.tuple([text, text]);
const link = z.strictObject({ label: text, url: z.url() });
const labelled = z.strictObject({ label: text, body: text });
const ground = z.enum(['dark', 'paper']);
const picture = z.strictObject({ src: text, alt: text });

// ── projects.json ───────────────────────────────────────────────────────────────────────────────
const hero = z.discriminatedUnion('type', [
  z.strictObject({
    type: z.literal('stage'),
    alt: text,
    loops: z.array(z.strictObject({ src: text, poster: text })).min(1),
  }),
  z.strictObject({
    type: z.literal('video'),
    src: text,
    poster: text,
    loop: z.boolean().optional(),
    alt: text,
  }),
]);

const block = z.discriminatedUnion('type', [
  z.strictObject({
    type: z.literal('cells'),
    ratio: text.optional(),
    items: z
      .array(
        z.strictObject({
          src: text,
          poster: text.optional(),
          name: text,
          ground: ground.optional(),
          fit: z.enum(['whole', 'phone']).optional(),
          alt: text,
        }),
      )
      .min(1),
  }),
  z.strictObject({
    type: z.literal('notes'),
    items: z.array(z.strictObject({ label: text, body: textOrLines })).min(1),
  }),
  z.strictObject({
    type: z.literal('video'),
    src: text,
    poster: text,
    start: text.optional(),
    autoplay: z.boolean().optional(),
    loop: z.boolean().optional(),
    bar: text,
    alt: text,
  }),
  z.strictObject({
    type: z.literal('prototype'),
    src: text,
    title: text,
    lamp: text,
    lampTitle: text,
    bar: text,
    open: z.boolean(),
  }),
]);

const projects = defineCollection({
  loader: file('../content/projects.json', { parser: parseProjects }),
  schema: z
    .strictObject({
      id: text,
      slug: text.optional(),
      page: text.optional(),
      order: z.number().int().positive(),
      category: z.array(z.enum(['physical', 'digital', 'brand'])).min(1),
      title: text,
      oneLiner: text.optional(),
      type: text,
      roles: z.array(text).optional(),
      team: textOrLines.optional(),
      timeline: text.optional(),
      year: text.optional(),
      scale: text.optional(),
      milestones: z.array(z.strictObject({ year: z.number().int(), note: text })).optional(),
      statement: text.optional(),
      outcome: text.optional(),
      ground,
      plate: z.strictObject({ alt: text, position: text.optional() }),
      cover: picture.optional(),
      og: picture.optional(),
      meta: z.strictObject({ link: link.nullable() }).optional(),
      intro: z.union([text, labelled]).optional(),
      hero: hero.optional(),
      blocks: z.array(block).optional(),
      locked: z.boolean().optional(),
      gallery: z
        .array(
          z.strictObject({
            src: text,
            motion: text.optional(),
            cell: text.optional(),
            cellMotion: text.optional(),
            caption: text,
            alt: text,
            after: labelled.optional(),
          }),
        )
        .optional(),
      detail: z.array(z.strictObject({ src: text })).min(1).optional(),
      motion: z.strictObject({ src: text }).optional(),
      opener: z
        .strictObject({
          detail: z.array(z.strictObject({ src: text })).min(1),
          motion: z.strictObject({ src: text }),
        })
        .optional(),
      alt: text.optional(),
    })
    .refine((project) => project.timeline !== undefined || project.year !== undefined, {
      error: 'A project needs a "timeline" (or a "year")',
    }),
});

// ── archive.json ────────────────────────────────────────────────────────────────────────────────
const archive = defineCollection({
  loader: file('../content/archive.json', { parser: parseArchive }),
  schema: z.strictObject({
    id: text,
    index: z.number().int(),
    src: text,
    cell: text.optional(),
    scale: z.enum(['object', 'page', 'screen', 'space']),
    caption: text,
    story: text,
    date: text,
    alt: text,
    credit: text.optional(),
    project: text.optional(),
    focus: text.optional(),
    lead: z.boolean().optional(),
    cycle: z.array(text).optional(),
    link: link.optional(),
  }),
});

// ── site.json ───────────────────────────────────────────────────────────────────────────────────
const site = defineCollection({
  loader: file('../content/site.json', { parser: parseSite }),
  schema: z.strictObject({
    name: text,
    role: text,
    title: text,
    description: text,
    siteUrl: z.string(),
    ogImage: picture,
    email: z.email(),
    linkedin: z.url(),
    github: z.url(),
    resume: text,
    copyright: z.string(),
    home: z.strictObject({ lead: text, snowName: text, snow: z.array(text) }),
    work: z.strictObject({ statement: text, pop: text, positioning: text }),
    about: z.strictObject({
      headline: z.array(text).min(1),
      paragraphs: z.array(text).min(1),
      portrait: text,
      portraitAlt: text,
      story: z
        .array(
          z.strictObject({
            figure: z.enum(['magpie', 'persimmon', 'pop']),
            lead: text,
            said: text.optional(),
            text: textOrLines,
          }),
        )
        .min(1),
      qa: z
        .array(z.strictObject({ q: text, a: textOrLines, open: z.boolean().optional() }))
        .min(1),
    }),
    scales: z
      .array(
        z.strictObject({
          name: text,
          aboutName: text.optional(),
          field: text,
          note: text,
          unreached: text.optional(),
          touches: z.array(z.strictObject({ at: text, what: text })).optional(),
        }),
      )
      .min(1),
    scalesDrawing: z.strictObject({
      title: text,
      center: text,
      middle: text,
      legend: z.array(text),
      ways: z.array(
        z.strictObject({ word: text.optional(), from: text, to: text, next: z.boolean().optional() }),
      ),
      key: z.array(
        z.strictObject({
          label: text,
          rows: z.array(
            z.strictObject({
              word: text,
              text,
              works: z.array(text).optional(),
              next: z.boolean().optional(),
            }),
          ),
        }),
      ),
    }),
    archive: z.strictObject({ statement: z.string() }),
    footer: z.strictObject({ welcome: text }),
    identity: z.strictObject({
      title: text,
      ring: text,
      logoNote: text,
      drawingNote: text,
      pages: z.array(
        z.strictObject({
          src: text,
          name: text,
          href: text,
          traces: z
            .array(
              z.strictObject({
                box: z.tuple([z.number(), z.number(), z.number(), z.number()]),
                name: text,
                note: text,
              }),
            )
            .optional(),
        }),
      ),
    }),
    qaPoster: z.strictObject({
      big: text,
      after: text,
      kid: z.strictObject({ text, word: text, caption: text, rows: z.array(pair), end: text }),
      chicago: z.strictObject({ text, places: z.array(pair), ring: text }),
      fields: z.strictObject({ text, names: z.array(text), middle: text, under: text }),
      ai: z.strictObject({ title: z.array(text), text, works: z.array(pair) }),
      lightLife: z.strictObject({
        title: text,
        line: text,
        image: text,
        years: z.array(pair),
        quote: z.array(text),
      }),
      next: z.strictObject({ title: z.array(text), text, pills: z.array(text), end: text }),
    }),
  }),
});

export const collections = { projects, archive, site };
