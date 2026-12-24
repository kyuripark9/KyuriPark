// Typed, normalised access to ../content/*.json for page authors. Server-side only (frontmatter).
// The schemas are in src/content.config.ts; this file says what a page gets.
import { getCollection, getEntry, type CollectionEntry } from 'astro:content';

export type Site = CollectionEntry<'site'>['data'];
export type ArchiveItem = CollectionEntry<'archive'>['data'];
type RawProject = CollectionEntry<'projects'>['data'];

export type Ground = RawProject['ground'];
export type Hero = NonNullable<RawProject['hero']>;
export type StageHero = Extract<Hero, { type: 'stage' }>;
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

/** A work's tile on Home, relative to assets/images. */
export interface Tile {
  image: string;
  film?: string;
  /** Its foot is near the page's white: it keeps a line over its name. */
  pale?: boolean;
  /** For a wide cell, where the work has one. */
  wide?: { image: string; film: string };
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
  /** What it is in a word or two, by its name on Home. */
  kind: string;
  roles: string[];
  team: string[];
  /** As written: "2023 to 2026", "2025, Seoul". Editorial: its year, "2020–2022". */
  timeline: string;
  statement?: string;
  /** The intro paragraph, where the content has one as plain text. */
  intro?: string;
  /** The Editorial Collection's intro: a label and a body, both still placeholders. */
  introNote?: Labelled;
  link: Link | null;
  locked: boolean;
  /** True for the Editorial Collection: a gallery, not a case study. */
  collection: boolean;
  /** How many pieces its gallery holds (Editorial: 7), else 0. */
  count: number;
  /** Its folder under assets/images: the slug, or "pieces" for Editorial. */
  mediaDir: string;
  tile: Tile;
  hero?: Hero;
  blocks: Block[];
  gallery: GalleryItem[];
  milestones: Milestone[];
  cover?: { src: string; alt: string };
  og?: { src: string; alt: string };
  /** Editorial: the open book, in two halves, and its loop: its cover. */
  opener?: NonNullable<RawProject['opener']>;
}

/** One line or several, as a list. */
export function lines(value: string | string[] | undefined): string[] {
  if (value === undefined) return [];
  return Array.isArray(value) ? value : [value];
}

/** True for text Kyuri has not written yet: "[PLACEHOLDER: ...]". Shown in dev, left out of a build. */
export const isPlaceholder = (text: string): boolean => /^\s*\[PLACEHOLDER\b/.test(text);

/** A file of a project, as a path for img() and video(): mediaPath(typelab, "cover.jpg") → "typelab/cover.jpg". */
export const mediaPath = (project: Pick<Project, 'mediaDir'>, file: string): string =>
  `${project.mediaDir}/${file}`;

function normalise(raw: RawProject): Project {
  const collection = raw.gallery !== undefined;
  const slug = raw.id;
  const mediaDir = collection ? 'pieces' : slug;
  const timeline = raw.timeline ?? raw.year ?? '';
  const [detail] = [raw.detail].flat();
  if (!detail) throw new Error(`content/projects.json: ${slug} has no "detail"`);
  const project: Project = {
    slug,
    order: raw.order,
    number: String(raw.order).padStart(3, '0'),
    href: `/work/${slug}/`,
    title: raw.title,
    oneLiner: raw.oneLiner ?? raw.type,
    type: raw.type,
    kind: raw.kind ?? raw.type,
    roles: raw.roles ?? [],
    team: lines(raw.team),
    timeline,
    link: raw.meta?.link ?? null,
    locked: raw.locked === true,
    collection,
    count: raw.gallery?.length ?? 0,
    mediaDir,
    tile: { image: `${mediaDir}/${detail.src}` },
    blocks: raw.blocks ?? [],
    gallery: raw.gallery ?? [],
    milestones: raw.milestones ?? [],
  };
  // Optional keys are left out, not set to undefined, so `"key" in project` tells the truth.
  if (raw.motion !== undefined) project.tile.film = `${mediaDir}/${raw.motion.src}`;
  if (raw.pale !== undefined) project.tile.pale = raw.pale;
  if (raw.wide !== undefined) {
    project.tile.wide = { image: `${mediaDir}/${raw.wide.src}`, film: `${mediaDir}/${raw.wide.motion}` };
  }
  if (raw.statement !== undefined) project.statement = raw.statement;
  if (typeof raw.intro === 'string') project.intro = raw.intro;
  else if (raw.intro !== undefined) project.introNote = raw.intro;
  if (raw.hero !== undefined) project.hero = raw.hero;
  if (raw.cover !== undefined) project.cover = raw.cover;
  if (raw.og !== undefined) project.og = raw.og;
  if (raw.opener !== undefined) project.opener = raw.opener;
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

/** The works before and after this one, wrapping round. */
export async function getNeighbours(slug: string): Promise<{ previous: Project; next: Project }> {
  const projects = await getProjects();
  const at = projects.findIndex((candidate) => candidate.slug === slug);
  const previous = projects.at(at - 1);
  const next = projects[(at + 1) % projects.length];
  if (at === -1 || !previous || !next) throw new Error(`getNeighbours("${slug}"): no such project`);
  return { previous, next };
}

/** The archive's pieces (14), in the file's order. Their pictures are in assets/images/archive. */
export async function getArchive(): Promise<ArchiveItem[]> {
  const entries = await getCollection('archive');
  return entries.map((entry) => entry.data).sort((a, b) => a.index - b.index);
}
