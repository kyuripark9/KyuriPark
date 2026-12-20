// Typed, normalised access to ../content/*.json for page authors. Server-side only (frontmatter).
// The schemas are in src/content.config.ts; this file says what a page gets.
import { getCollection, getEntry, type CollectionEntry } from 'astro:content';

export type Site = CollectionEntry<'site'>['data'];
export type ArchiveItem = CollectionEntry<'archive'>['data'];
type RawProject = CollectionEntry<'projects'>['data'];

export type Ground = RawProject['ground'];
export type Tag = 'Object' | 'Digital' | 'Brand';
export type Hero = NonNullable<RawProject['hero']>;
export type Block = NonNullable<RawProject['blocks']>[number];
export type CellsBlock = Extract<Block, { type: 'cells' }>;
export type NotesBlock = Extract<Block, { type: 'notes' }>;
export type VideoBlock = Extract<Block, { type: 'video' }>;
export type PrototypeBlock = Extract<Block, { type: 'prototype' }>;
export type Cell = CellsBlock['items'][number];
export type GalleryItem = NonNullable<RawProject['gallery']>[number];
export type Milestone = NonNullable<RawProject['milestones']>[number];
export type Link = { label: string; url: string };
/** A label and a few sentences. The Editorial Collection's three are still placeholders. */
export type Labelled = { label: string; body: string };

export interface Plate {
  /** The still, relative to assets/images: pass it to img(). */
  image: string;
  /** The loop, relative to assets/images: pass it to video(). */
  video: string;
  /** object-position for the 5:4 crop, where the reference sets one. */
  position?: string;
  alt: string;
}

export interface Project {
  /** "typelab", "light-life", "clack", "editorial", "nbcuniversal" */
  slug: string;
  order: number;
  /** "001" */
  number: string;
  /** "/work/<slug>/" */
  href: string;
  title: string;
  /** The Editorial Collection has none in the content: its type stands in. */
  oneLiner: string;
  type: string;
  roles: string[];
  team: string[];
  /** As written: "2023 to 2026", "2025, Seoul". Editorial: its year, "2020–2022". */
  timeline: string;
  /** As the work screen shows them: "2026", "2023 – 2026". */
  years: string;
  /** Ordered Object, Digital, Brand. */
  tags: Tag[];
  ground: Ground;
  statement?: string;
  /** The intro paragraph, where the content has one as plain text. */
  intro?: string;
  /** The Editorial Collection's intro: a label and a body, both still placeholders. */
  introNote?: Labelled;
  /** A draft, to be workshopped with Kyuri. NBCUniversal and Editorial have none: leave the row out. */
  outcome?: string;
  link: Link | null;
  locked: boolean;
  /** True for the Editorial Collection: a gallery, not a case study. */
  collection: boolean;
  /** How many pieces its gallery holds (Editorial: 7), else 0. */
  count: number;
  /** Its folder under assets/images: the slug, or "pieces" for Editorial. */
  mediaDir: string;
  plate: Plate;
  hero?: Hero;
  blocks: Block[];
  gallery: GalleryItem[];
  milestones: Milestone[];
  /** Light Life: "Object → Screen" */
  scale?: string;
  cover?: { src: string; alt: string };
  og?: { src: string; alt: string };
  /** Editorial: the open book, in two halves, and its loop. The second part of its hero. */
  opener?: NonNullable<RawProject['opener']>;
  /** Editorial: its posters, a still and the loop that goes through them. The first part of its hero. */
  lead?: { stills: string[]; film: string };
  /** Editorial: the alt text of its hero, the posters and the book together. */
  alt?: string;
}

const TAGS: Record<RawProject['category'][number], Tag> = {
  physical: 'Object',
  digital: 'Digital',
  brand: 'Brand',
};
const TAG_ORDER: Tag[] = ['Object', 'Digital', 'Brand'];

/** "2023 to 2026" → "2023 – 2026"; "2025, Seoul" → "2025"; "2020–2022" → "2020 – 2022". */
function yearsOf(timeline: string): string {
  const found = timeline.match(/\b(?:19|20)\d{2}\b/g) ?? [];
  const first = found[0];
  const last = found[found.length - 1];
  if (first === undefined || last === undefined) return timeline;
  return first === last ? first : `${first} – ${last}`;
}

/** One line or several, as a list. */
export function lines(value: string | string[] | undefined): string[] {
  if (value === undefined) return [];
  return Array.isArray(value) ? value : [value];
}

/** True for text Kyuri has not written yet: "[PLACEHOLDER: ...]". Show it as [ASK KYURI: ...]. */
export const isPlaceholder = (text: string): boolean => /^\s*\[PLACEHOLDER\b/.test(text);

/** A file of a project, as a path for img() and video(): mediaPath(typelab, "cover.jpg") → "typelab/cover.jpg". */
export const mediaPath = (project: Pick<Project, 'mediaDir'>, file: string): string =>
  `${project.mediaDir}/${file}`;

function normalise(raw: RawProject): Project {
  const collection = raw.gallery !== undefined;
  const slug = raw.id;
  const mediaDir = collection ? 'pieces' : slug;
  const timeline = raw.timeline ?? raw.year ?? '';
  const tags = TAG_ORDER.filter((tag) => raw.category.some((category) => TAGS[category] === tag));
  const project: Project = {
    slug,
    order: raw.order,
    number: String(raw.order).padStart(3, '0'),
    href: `/work/${slug}/`,
    title: raw.title,
    oneLiner: raw.oneLiner ?? raw.type,
    type: raw.type,
    roles: raw.roles ?? [],
    team: lines(raw.team),
    timeline,
    years: yearsOf(timeline),
    tags,
    ground: raw.ground,
    link: raw.meta?.link ?? null,
    locked: raw.locked === true,
    collection,
    count: raw.gallery?.length ?? 0,
    mediaDir,
    plate: {
      image: collection ? 'pieces/editorial-stage-left.jpg' : `${mediaDir}/stage.jpg`,
      video: collection ? 'pieces/editorial-stage.mp4' : `${mediaDir}/stage.mp4`,
      alt: raw.plate.alt,
    },
    blocks: raw.blocks ?? [],
    gallery: raw.gallery ?? [],
    milestones: raw.milestones ?? [],
  };
  // Optional keys are left out, not set to undefined, so `"key" in project` tells the truth.
  if (raw.plate.position !== undefined) project.plate.position = raw.plate.position;
  if (raw.statement !== undefined) project.statement = raw.statement;
  if (typeof raw.intro === 'string') project.intro = raw.intro;
  else if (raw.intro !== undefined) project.introNote = raw.intro;
  if (raw.outcome !== undefined) project.outcome = raw.outcome;
  if (raw.hero !== undefined) project.hero = raw.hero;
  if (raw.scale !== undefined) project.scale = raw.scale;
  if (raw.cover !== undefined) project.cover = raw.cover;
  if (raw.og !== undefined) project.og = raw.og;
  if (raw.opener !== undefined) project.opener = raw.opener;
  if (raw.detail !== undefined && raw.motion !== undefined) {
    project.lead = { stills: raw.detail.map((still) => still.src), film: raw.motion.src };
  }
  if (raw.alt !== undefined) project.alt = raw.alt;
  return project;
}

/** content/site.json, as it is written. */
export async function getSite(): Promise<Site> {
  const entry = await getEntry('site', 'site');
  if (!entry) throw new Error('content/site.json did not load');
  return entry.data;
}

/** The five works, by "order": TypeLab, Light Life, Clack, Editorial Collection, NBCUniversal. */
export async function getProjects(): Promise<Project[]> {
  const entries = await getCollection('projects');
  return entries.map((entry) => normalise(entry.data)).sort((a, b) => a.order - b.order);
}

/** One work by its slug. An unknown slug throws, naming the ones that exist. */
export async function getProject(slug: string): Promise<Project> {
  const projects = await getProjects();
  const project = projects.find((candidate) => candidate.slug === slug);
  if (!project) {
    throw new Error(
      `getProject("${slug}"): no such project. There are: ${projects.map((p) => p.slug).join(', ')}`,
    );
  }
  return project;
}

/** The work after this one, wrapping round to the first: for the "next project" card. */
export async function getNextProject(slug: string): Promise<Project> {
  const projects = await getProjects();
  const at = projects.findIndex((candidate) => candidate.slug === slug);
  if (at === -1) throw new Error(`getNextProject("${slug}"): no such project`);
  const next = projects[(at + 1) % projects.length];
  if (!next) throw new Error('content/projects.json holds no projects');
  return next;
}

/** The archive's pieces (15), in the file's order. Their pictures are in assets/images/archive. */
export async function getArchive(): Promise<ArchiveItem[]> {
  const entries = await getCollection('archive');
  return entries.map((entry) => entry.data).sort((a, b) => a.index - b.index);
}
