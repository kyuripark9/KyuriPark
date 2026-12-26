// The content lives in ../content/*.json at the repo root (shared with the old site): editing text
// never needs code. These schemas are strict: a key they do not know fails the build and names the
// key, so a typo is caught. The layout flags (how a stage is cropped, which piece is wide) are part of
// the content too, and typed like the rest.
import { defineCollection } from 'astro:content';
import { file } from 'astro/loaders';
import { z } from 'astro/zod';

type Json = Record<string, unknown>;

function parseProjects(text: string): Json[] {
  const list: unknown = JSON.parse(text);
  if (!Array.isArray(list)) throw new Error('content/projects.json must be an array of projects');
  // The Editorial Collection has no slug: its address is its "page".
  return list.map((raw: Json) => ({ ...raw, id: raw.slug ?? raw.page }));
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
/** How much of the paper version 1 laid over a picture. Not used: pictures are shown as they are. */
const grade = z.enum(['light', 'clean', 'grain']);
/** Its foot is near the page's white, so a line parts it from its name. The others have none. */
const pale = z.boolean().optional();
const still = z.strictObject({ src: text });
const picture = z.strictObject({ src: text, alt: text });

// ── projects.json ───────────────────────────────────────────────────────────────────────────────
const hero = z.discriminatedUnion('type', [
  z.strictObject({
    type: z.literal('stage'),
    alt: text,
    /** From 768px, the loop this many times the size the stage would give it. */
    scale: z.number().positive().optional(),
    /** On a phone, this many times as large, past the window's sides if need be. */
    phoneZoom: z.number().positive().optional(),
    loops: z
      .array(
        z.strictObject({
          src: text,
          poster: text,
          /** In stage heights; more than 1 crops the black over and under it. */
          height: z.number().positive().optional(),
          /** Shares of its height cut off on a landscape window. */
          cropTop: z.number().min(0).max(0.5).optional(),
          cropBottom: z.number().min(0).max(0.5).optional(),
          /** Its sides fade into the black. */
          fade: z.boolean().optional(),
        }),
      )
      .min(1),
  }),
  z.strictObject({
    type: z.literal('video'),
    src: text,
    poster: text,
    loop: z.boolean().optional(),
    alt: text,
  }),
]);

/** A title over what it names, and a line beside it. */
const head = z.strictObject({ title: text, body: text.optional(), year: text.optional() });

const block = z.discriminatedUnion('type', [
  z.strictObject({
    type: z.literal('cells'),
    ratio: text.optional(),
    /** A title and a line over each row, in the rows' order; the pictures then have no names under them. */
    heads: z.array(head).min(1).optional(),
    items: z
      .array(
        z.strictObject({
          src: text,
          poster: text.optional(),
          name: text.optional(),
          ground: ground.optional(),
          fit: z.enum(['whole', 'phone']).optional(),
          /** Two of the row's three columns, for a landscape subject. */
          wide: z.boolean().optional(),
          pale,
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
    pale,
    head,
    alt: text,
  }),
  z.strictObject({
    type: z.literal('prototype'),
    src: text,
    title: text,
    lamp: text,
    lampTitle: text,
    head,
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
      /** What it is in a word or two, by its name on Home; the type where there is none. */
      kind: text.optional(),
      roles: z.array(text).optional(),
      team: textOrLines.optional(),
      timeline: text.optional(),
      year: text.optional(),
      scale: text.optional(),
      milestones: z.array(z.strictObject({ year: z.number().int(), note: text })).optional(),
      statement: text.optional(),
      outcome: text.optional(),
      /** Not used by this design: every work is on Home, and every page is sheets. */
      featured: z.boolean().optional(),
      sheets: z.boolean().optional(),
      grade: grade.optional(),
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
            /** Two columns wide. */
            wide: z.boolean().optional(),
            /** On a phone: the whole width, at its own shape. */
            tall: z.boolean().optional(),
            /** On a phone: before the others of its group. */
            phoneFirst: z.boolean().optional(),
            caption: text,
            alt: text,
            after: labelled.optional(),
          }),
        )
        .optional(),
      /** Its tile on Home: a still and the loop over it. */
      detail: z.union([still, z.array(still).min(1)]),
      motion: still.optional(),
      pale,
      /** The same for a cell half the window across: Home's first two. */
      wide: z.strictObject({ src: text, motion: text }).optional(),
      opener: z
        .strictObject({
          detail: z.array(still).min(1),
          motion: still,
          grade: grade.optional(),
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
    home: z.strictObject({
      /** Home's sentence (components/Hero.astro). */
      statement: z
        .array(
          z.strictObject({
            say: text,
            /** The picture after the words, by how it moves (scripts/home/pictures.ts). */
            move: z.enum(['smile', 'lamp', 'posters', 'clack']).optional(),
            image: text.optional(),
            /** The picture's height, in the sentence's own ems. */
            high: z.number().positive().optional(),
            alt: text.optional(),
            /** The works the word stands for, in their order in the first row (scripts/home/order.ts). */
            works: z.array(text).min(2).max(3).optional(),
            then: text.optional(),
          }),
        )
        .min(1),
      lead: text,
      snowName: text,
      snow: z.array(text),
    }),
    work: z.strictObject({ statement: text, pop: text, positioning: text }),
    about: z.strictObject({
      /** Read on as one text (components/about/Me.astro). */
      words: z.array(text).min(1),
      headline: z.array(text).min(1),
      portrait: text,
      portraitAlt: text,
      story: z
        .array(
          z.strictObject({
            figure: z.enum(['magpie', 'persimmon']),
            lead: text,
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
