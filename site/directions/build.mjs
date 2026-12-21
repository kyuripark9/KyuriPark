// Writes the direction boards' pages (REDESIGN-PLAN.md, Phase 1):
//   index.html, a-dusk-to-day/index.html, b-night-orchard/index.html, c-swiss-dot/index.html
// Run it after a change to the content, the tokens or this file:  node site/directions/build.mjs
// The pages are plain, committed HTML; nothing else needs building. Every word of the site's
// own content comes from content/*.json, and POP! and the logo from the real dot data, so the
// boards say what the JSON says. What is written here is only the boards' own notes.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const repo = join(here, '..', '..');
const read = (path) => readFileSync(join(repo, path), 'utf8');
const json = (path) => JSON.parse(read(path));

const site = json('content/site.json');
const archive = json('content/archive.json');
const rawProjects = json('content/projects.json');
const pop = json('assets/about/pop-dots.json');
const logoSvg = read('assets/logo/magpie-dots-small.svg').replace(/<svg[^>]*>/, (tag) =>
  tag.replace(/ fill="[^"]*"/, '').replace('<svg', '<svg aria-hidden="true" focusable="false"'));

const esc = (text) => String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// ── the content, as the site reads it (site/src/lib/content.ts) ────────────────────────────────
const TAGS = { physical: 'Object', digital: 'Digital', brand: 'Brand' };
const TAG_ORDER = ['Object', 'Digital', 'Brand'];
const yearsOf = (timeline) => {
  const found = timeline.match(/\b(?:19|20)\d{2}\b/g) ?? [];
  if (!found.length) return timeline;
  return found[0] === found.at(-1) ? found[0] : `${found[0]} – ${found.at(-1)}`;
};
const GLOW = { typelab: '#f3ecdc', 'light-life': '#9cc4f0', clack: '#6f88d6', editorial: '#e2466e', nbcuniversal: '#d9ceb9' };
const projects = rawProjects
  .map((raw) => {
    const collection = raw.gallery !== undefined;
    const slug = raw.slug ?? 'editorial';
    const dir = collection ? 'pieces' : slug;
    return {
      slug,
      order: raw.order,
      number: String(raw.order).padStart(3, '0'),
      title: raw.title,
      oneLiner: raw.oneLiner ?? raw.type,
      years: yearsOf(raw.timeline ?? raw.year ?? ''),
      tags: TAG_ORDER.filter((tag) => raw.category.some((c) => TAGS[c] === tag)),
      locked: raw.locked === true,
      count: raw.gallery?.length ?? 0,
      image: collection ? 'pieces/editorial-stage-left.jpg' : `${dir}/stage.jpg`,
      video: collection ? 'pieces/editorial-stage.mp4' : `${dir}/stage.mp4`,
      alt: raw.plate.alt,
      position: raw.plate.position,
      glow: GLOW[slug],
      raw,
    };
  })
  .sort((a, b) => a.order - b.order);
const typelab = projects.find((p) => p.slug === 'typelab').raw;
const cells = typelab.blocks.find((b) => b.type === 'cells').items;
const decisions = typelab.blocks.flatMap((b) => (b.type === 'notes' ? b.items : [])).find((n) => n.label === 'Design decisions');
const challenge = typelab.blocks.flatMap((b) => (b.type === 'notes' ? b.items : [])).find((n) => n.label === 'Challenge');
const [line1, line2full] = site.work.statement.split('\n');
const line2 = line2full.replace(/\s*POP!$/, '');
const firstYear = Math.min(...projects.map((p) => Number(p.years.slice(0, 4))));
const lastYear = Math.max(...projects.map((p) => Number(p.years.slice(-4))));

// ── the tokens, read back so the boards can print them ─────────────────────────────────────────
const tokensOf = (dir, key) => {
  const text = read(`site/directions/${dir}/tokens.css`).replace(/\/\*[\s\S]*?\*\//g, '');
  const base = {}, grounds = { paper: {}, dark: {} };
  for (const [, selectors, body] of text.matchAll(/([^{}]+)\{([^}]*)\}/g)) {
    const list = selectors.split(',').map((s) => s.trim());
    const decls = Object.fromEntries([...body.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
    if (list.includes(`[data-direction="${key}"]`)) Object.assign(base, decls);
    for (const g of ['paper', 'dark']) {
      if (list.some((s) => s.endsWith(`[data-ground="${g}"]`))) Object.assign(grounds[g], decls);
    }
  }
  const get = (name, ground = 'paper') => {
    let value = { ...base, ...grounds[ground] }[name] ?? '';
    for (let i = 0; i < 6 && /var\(/.test(value); i++) {
      value = value.replace(/var\((--[\w-]+)\)/g, (_, ref) => ({ ...base, ...grounds[ground] })[ref] ?? '');
    }
    return value;
  };
  return get;
};
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const luminance = (c) => {
  const f = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]);
};
const contrast = (a, b) => {
  const [hi, lo] = [luminance(rgb(a)), luminance(rgb(b))].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
const useOf = (r) => (r >= 4.5 ? 'Any text' : r >= 3 ? 'Large text, rules and focus rings only' : 'Dots and pictures only: not text, not a focus ring');
// "clamp(2.625rem, 1rem + 5.3vw, 7.5rem)" → "42 to 120 px"; "0.9375rem" → "15 px"
const rangeOf = (value) => {
  const px = (v) => Math.round(parseFloat(v) * (/rem$/.test(v) ? 16 : 1) * 10) / 10;
  const m = value.match(/^clamp\(\s*([\d.]+(?:rem|px))\s*,.*,\s*([\d.]+(?:rem|px))\s*\)$/);
  return m ? `${px(m[1])} to ${px(m[2])} px` : `${px(value)} px`;
};

// ── the three directions: only the boards' own notes are written here ──────────────────────────
const DIRECTIONS = [
  {
    key: 'a', dir: 'a-dusk-to-day', name: 'Dusk to day', built: true,
    lede: 'The site opens at night, with the dots glowing on black. Then the persimmon pops, the light floods in, and the page is there on warm paper.',
    more: 'Serif headlines, a quiet sans for reading, a mono for labels and numbers. Persimmon stays rare: the POP!, a dot on hover, the focus ring.',
    families: [
      { kind: 'display', name: 'DM Serif Display', role: 'Headlines', weights: '400', file: 'dm-serif-display-400.woff2' },
      { kind: 'text', name: 'Libre Franklin', role: 'Text', weights: '400 and 500', file: 'libre-franklin-400.woff2, libre-franklin-500.woff2' },
      { kind: 'mono', name: 'IBM Plex Mono', role: 'Labels and numbers', weights: '400', file: 'ibm-plex-mono-latin.woff2' },
    ],
    swatches: [
      ['--paper', 'paper', 'Paper', 'The page, with a fine grain'],
      ['--ink', 'paper', 'Ink', 'Text and rules'],
      ['--fg-mute', 'paper', 'Muted ink', 'Captions and labels'],
      ['--persimmon', 'paper', 'Persimmon', 'The dots: POP!, a hover'],
      ['--ripe', 'paper', 'Ripe persimmon', 'Arrows and the focus ring on paper'],
      ['--calyx', 'paper', 'Calyx', 'Only inside the persimmon'],
      ['--night', 'paper', 'Night', 'The intro, and dark project pages'],
      ['--fg-mute', 'dark', 'Muted paper', 'Captions on night'],
    ],
    pairs: [
      ['Ink on paper', '--fg', '--bg', 'paper'],
      ['Muted ink on paper', '--fg-mute', '--bg', 'paper'],
      ['Ripe persimmon on paper', '--ripe', '--bg', 'paper'],
      ['Persimmon on paper', '--persimmon', '--bg', 'paper'],
      ['Paper on night', '--fg', '--bg', 'dark'],
      ['Muted paper on night', '--fg-mute', '--bg', 'dark'],
      ['Persimmon on night', '--persimmon', '--bg', 'dark'],
    ],
    notes: {
      type: 'Three families. The serif speaks, the sans explains, the mono counts.',
      colour: 'Paper and ink do the work. Persimmon is the only accent, and it stays rare so it stays special. On paper the lighter persimmon is for dots only: text and the focus ring take the ripe one.',
      grid: 'Twelve columns with generous margins and gutters, so nothing touches. The structural line is one pixel of solid ink: sharp, not grey.',
      rule: 'solid ink, sharp',
      work: 'The work screen as designed: two leads, then three, each picture on the paper with air round it and one caption on one ink rule. Hover a plate, or tab to it.',
      case: 'TypeLab’s ground is dark in the content, so its page keeps the night. A paper project, like Light Life, sits on the paper above.',
      sketch: 'Ten seconds here, so each beat can be read. The built intro tells the same story in about three.',
    },
    beats: [
      ['0.0', `Night. Out-of-focus dots drift in and gather into the magpie. One wingbeat. “${line1}”`],
      ['2.8', 'The magpie spins into the persimmon, small and still green.'],
      ['4.2', `It swells and ripens, dot by dot. “${line2}”`],
      ['7.0', 'POP! The burst’s light floods the night to paper.'],
      ['7.1', 'The dots don’t fade. Some fly up and become the header’s magpie, some land as the statement’s POP!, the rest fall away.'],
      ['8.6', 'The page is there, with the first row of work inside the first screen.'],
    ],
    compare: {
      ground: 'Warm paper with a fine grain, after a night intro. A project page keeps its own ground.',
      headlines: 'DM Serif Display',
      text: 'Libre Franklin, IBM Plex Mono for labels',
      grid: '12 columns, margins of 16 to 48 px, gutters of 16 to 28 px, 1 px ink rules',
      dots: 'Flat persimmon dots on paper, glowing only in the night intro',
      intro: 'Night, POP, daylight: the burst floods the frame to paper',
      feel: 'Ripe, not rushed: one expo-out curve',
    },
  },
  {
    key: 'b', dir: 'b-night-orchard', name: 'Night orchard', built: false,
    lede: 'Dark from the first frame to the footer. The dots are the only light, and the pictures sit in the night like lit windows.',
    more: 'Headlines in Bodoni Moda, thin and bright. The text is set a step lighter than on paper, so it doesn’t glare. Every page stays on night.',
    families: [
      { kind: 'display', name: 'Bodoni Moda', role: 'Headlines', weights: '400, its optical size following the type size', file: 'bodoni-moda-var.woff2' },
      { kind: 'text', name: 'Libre Franklin', role: 'Text', weights: '350, and 500 for emphasis', file: 'libre-franklin-light.woff2 (variable, 100 to 900)' },
      { kind: 'mono', name: 'IBM Plex Mono', role: 'Labels and numbers', weights: '400', file: 'ibm-plex-mono-latin.woff2' },
    ],
    swatches: [
      ['--night', 'dark', 'Night', 'Every page'],
      ['--paper', 'dark', 'Moonlight', 'Text and rules'],
      ['--fg-mute', 'dark', 'Muted moonlight', 'Captions and labels'],
      ['--persimmon', 'dark', 'Persimmon', 'The dots, glowing; hovers and the focus ring'],
      ['--ripe', 'dark', 'Ripe persimmon', 'The persimmon just before it pops'],
      ['--calyx', 'dark', 'Calyx', 'Only inside the persimmon, lifted so it shows'],
      ['--stage', 'dark', 'Stage black', 'Behind the pictures, so their own black melts in'],
    ],
    pairs: [
      ['Moonlight on night', '--fg', '--bg', 'dark'],
      ['Muted moonlight on night', '--fg-mute', '--bg', 'dark'],
      ['Persimmon on night', '--persimmon', '--bg', 'dark'],
      ['Ripe persimmon on night', '--ripe', '--bg', 'dark'],
    ],
    notes: {
      type: 'Bodoni Moda for headlines: its hairlines catch the light. Libre Franklin a step lighter, with more room between the lines. The same mono, tracked a little wider.',
      colour: 'Night, and a warm white that reads like moonlight. Persimmon glows here, and it is strong enough for small text too.',
      grid: 'A’s twelve columns, with taller rows. The rules are drawn in the pale ink.',
      rule: 'solid, in the pale ink',
      work: 'Each picture throws a little of its own light onto the night, and more when you come near. Pictures shot on black melt into the ground, so only their objects show.',
      case: 'Every page stays on night, whatever ground the content names. The paper screenshots are the brightest things on the page.',
      sketch: 'No daylight comes. The POP is a flash, and then the dots are the only light again.',
    },
    beats: [
      ['0.0', `Night. Out-of-focus dots drift in and gather into the magpie. One wingbeat. “${line1}”`],
      ['2.8', 'The magpie spins into the persimmon, small and still green.'],
      ['4.2', `It swells and ripens, dot by dot. “${line2}”`],
      ['7.0', 'POP! A flash, and then it is night again.'],
      ['7.1', 'The dots don’t fade. Some fly up and become the header’s magpie, some land as the statement’s POP!, the rest fall away.'],
      ['8.6', 'The page is there, still in the dark, lit by its pictures.'],
    ],
    compare: {
      ground: 'Night on every page, whatever ground a project names. No grain.',
      headlines: 'Bodoni Moda',
      text: 'Libre Franklin, a step lighter; IBM Plex Mono, tracked wider',
      grid: 'The same 12 columns as A, taller rows, rules in the pale ink',
      dots: 'Glowing persimmon dots, and each picture throws its own light',
      intro: 'Night, POP, night: a flash, then the dots are the only light again',
      feel: 'Slower: longer fades, nothing springy',
    },
  },
  {
    key: 'c', dir: 'c-swiss-dot', name: 'Swiss dot', built: false, dotType: true,
    lede: 'Daylight all the way through, and more playful. One grotesk does almost everything on a tight grid, and the biggest moments are drawn in dots.',
    more: 'Switzer, heavy and close-set, over two-pixel rules. There is no night here: the intro plays on the white page, and every page shares one ground.',
    families: [
      { kind: 'display', name: 'Switzer, bold', role: 'Headlines', weights: '700, set tight', file: 'switzer-var.woff2 (variable, 100 to 900)' },
      { kind: 'text', name: 'Switzer, regular', role: 'Text', weights: '400 and 500', file: 'the same file' },
      { kind: 'mono', name: 'IBM Plex Mono', role: 'Numbers and small labels', weights: '400', file: 'ibm-plex-mono-latin.woff2' },
    ],
    swatches: [
      ['--paper', 'paper', 'White', 'Every page: flat and cool, no grain'],
      ['--ink', 'paper', 'Ink', 'Text and rules'],
      ['--fg-mute', 'paper', 'Muted ink', 'Captions and labels'],
      ['--persimmon', 'paper', 'Persimmon', 'The dots: POP!, a hover'],
      ['--ripe', 'paper', 'Ripe persimmon', 'Arrows and the focus ring'],
      ['--calyx', 'paper', 'Calyx', 'Only inside the persimmon'],
      ['--stage', 'paper', 'Stage black', 'A dark project’s hero, as a band'],
    ],
    pairs: [
      ['Ink on white', '--fg', '--bg', 'paper'],
      ['Muted ink on white', '--fg-mute', '--bg', 'paper'],
      ['Ripe persimmon on white', '--ripe', '--bg', 'paper'],
      ['Persimmon on white', '--persimmon', '--bg', 'paper'],
      ['White on stage black', '--bg', '--stage', 'paper'],
    ],
    notes: {
      type: 'One family, Switzer, bold for headlines and regular for reading. The mono stays for numbers. The biggest moments are drawn in dots, sampled from Switzer itself.',
      colour: 'A flat, cool white and a blacker ink. Persimmon is still the only accent, and on white it is still for dots only.',
      grid: 'Twelve columns pulled tight: narrow margins, gutters about half as wide as A’s, rules two pixels thick. The pictures come closer together than Kyuri’s “nothing touches” asks for: that is this direction’s risk.',
      rule: 'solid ink, two pixels',
      work: 'The same plates, closer together, under heavier rules. The dot by the number bounces in. POP! here is still the map baked from DM Serif Display: this direction would bake it again from Switzer.',
      case: 'One ground for every page: TypeLab’s black stage becomes a band across the white. The title is drawn in dots from Switzer, and they swell when you point at them.',
      sketch: 'No night. The magpie gathers in ink on the white page, and the dots land with a bounce.',
    },
    beats: [
      ['0.0', `On the white page, out-of-focus dots drift in and gather into the magpie, in ink. One wingbeat. “${line1}”`],
      ['2.8', 'The magpie spins into the persimmon, small and still green.'],
      ['4.2', `It swells and ripens, dot by dot. “${line2}”`],
      ['7.0', 'POP! It bursts where it stands: there is no night to end.'],
      ['7.1', 'The dots don’t fade. Some fly up and become the header’s magpie, some land as the statement’s POP!, with a bounce. The rest fall away.'],
      ['8.6', 'The page is there, with the first row of work inside the first screen.'],
    ],
    compare: {
      ground: 'A flat, cool white on every page. A dark project’s stage becomes a band.',
      headlines: 'Switzer, bold and tight; dot type for the biggest moments',
      text: 'Switzer, IBM Plex Mono for numbers',
      grid: '12 columns pulled tight: margins of 12 to 24 px, gutters of 8 to 16 px, 2 px rules',
      dots: 'Flat dots, and whole words drawn in them',
      intro: 'Day to day: the magpie gathers in ink on the white page',
      feel: 'The same entrances, a springier answer',
    },
  },
];

// ── pieces ─────────────────────────────────────────────────────────────────────────────────────
const popCircles = pop.cells.map(([c, r, s]) => `<circle cx="${c + 0.5}" cy="${r + 0.5}" r="${(s * 0.49).toFixed(3)}" style="--i:${(c * 7 + r * 13) % 23}"/>`).join('');
const popSvg = `<svg class="pop" viewBox="0 0 ${pop.cols} ${pop.rows}" role="img" aria-label="POP!">${popCircles}</svg>`;
const statementLines = (popMark) => `<span class="line">${esc(line1)}</span>
      <span class="line">${esc(line2)} ${popMark}</span>`;

const tabs = (current, up) => DIRECTIONS.map((d) => {
  const href = `${up}${d.dir}/`;
  return `<a href="${href}" data-href="${href}"${d.key === current ? ' aria-current="page"' : ''}><span class="t-label">${d.key.toUpperCase()}</span><span class="tab-name">${esc(d.name)}</span></a>`;
}).join('\n      ');

const head = (title, description, up, sheets) => `<!DOCTYPE html>
<html lang="en" data-direction="${sheets.direction}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<!-- Written by build.mjs in this folder: change the content, the tokens or that file, then run it again. -->
${sheets.tokens.map((href) => `<link rel="stylesheet" href="${href}">`).join('\n')}
<link rel="icon" href="${sheets.assets}icons/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="${up}boards.css">
<script defer src="${up}boards.js"></script>
</head>`;

const plate = (p, assets) => {
  const lead = p.order <= 2, last = p.order === projects.length;
  const to = p.slug === 'typelab' ? 'href="#case"' : 'role="link" aria-disabled="true" tabindex="0"';
  const style = [p.position ? `--pos:${p.position}` : '', `--glow:${p.glow}`].filter(Boolean).join(';');
  return `<a class="plate${lead ? ' lead' : ''}${last ? ' wide-tail' : ''}" ${to} data-video="${assets}images/${p.video}" style="${style}">
        <div class="frame"><img src="${assets}images/${p.image}" alt="${esc(p.alt)}" width="1440" height="2000" loading="lazy" decoding="async"><video muted loop playsinline preload="none" tabindex="-1" aria-hidden="true"></video></div>
        <div class="caption">
          <span class="num">${p.number}</span>
          <span class="title t-head">${esc(p.title)}${p.count ? ` <span class="n">(${p.count})</span>` : ''} <span class="arrow" aria-hidden="true">→</span></span>
          <span class="year">${esc(p.years)}</span>
          <span class="line2"><span>${esc(p.oneLiner)}${p.locked ? ' <span class="lock">Locked</span>' : ''}</span><span class="tags">${p.tags.join(' · ')}</span></span>
        </div>
      </a>`;
};

const cell = (item, index, assets) => {
  const still = item.poster ?? item.src;
  const video = /\.mp4$/.test(item.src) ? ` data-video="${assets}images/typelab/${item.src}"` : '';
  return `<figure class="plate"${video} data-cell="${item.ground}">
        <div class="frame"><img src="${assets}images/typelab/${still}" alt="${esc(item.alt)}" width="960" height="1548" loading="lazy" decoding="async">${video ? '<video muted loop playsinline preload="none" tabindex="-1" aria-hidden="true"></video>' : ''}</div>
        <figcaption class="caption">
          <span class="num">${String(index + 1).padStart(2, '0')}</span>
          <span class="title t-head">${esc(item.name)}</span>
          <span class="year">${index + 1} of ${cells.length}</span>
        </figcaption>
      </figure>`;
};

// ── a board ────────────────────────────────────────────────────────────────────────────────────
const board = (d) => {
  const up = '../', assets = '../../../assets/';
  const token = tokensOf(d.dir, d.key);
  const scale = [
    ['Hero', '--fs-hero', 't-hero', esc(line1)],
    ['Display', '--fs-display', 't-display', esc(typelab.statement)],
    ['Title', '--fs-title', 't-title', esc(site.scalesDrawing.title)],
    ['Head', '--fs-head', 't-head', esc(projects.find((p) => p.count).title)],
    ['Lead', '--fs-lead', 't-lead wraps', esc(site.work.positioning)],
    ['Text', '--fs-text', 't-text wraps', esc(site.about.paragraphs.join(' '))],
    ['Small', '--fs-small', 't-small', esc(projects[1].oneLiner)],
    ['Label', '--fs-label', 't-label', 'Selected work'],
    ['Micro', '--fs-micro', 't-micro', projects[0].tags.join(' · ')],
  ];
  const [decisionLead, ...decisionRest] = decisions.body[1].split('. ');
  const other = DIRECTIONS.filter((x) => x.key !== d.key);

  return `${head(`${d.key.toUpperCase()}: ${d.name}. Direction board, Kyuri Park portfolio`, d.lede, up, { direction: d.key, tokens: ['tokens.css'], assets })}
<body data-assets="${assets}">
<a class="skip" href="#main">Skip to the board</a>
<header class="bar">
  <a class="bar-home" href="${up}">Direction boards<span class="long">, Kyuri Park portfolio</span></a>
  <nav class="tabs" aria-label="Directions">
      ${tabs(d.key, up)}
  </nav>
</header>

<main id="main">
  <section class="board-intro wrap">
    <div class="full">
      <p class="status t-label${d.built ? '' : ' is-kept'}">${d.built ? 'Direction A · built: the site is in this direction' : `Direction ${d.key.toUpperCase()} · kept for comparison, not built`}</p>
      <h1 class="t-hero">${esc(d.name)}</h1>
    </div>
    <p class="lede t-lead">${esc(d.lede)}</p>
    <p class="more">${esc(d.more)}</p>
    <nav class="toc t-small full" aria-label="On this board">
      <a href="#type">Type</a><a href="#colour">Colour</a><a href="#grid">Grid</a><a href="#work">The work screen</a><a href="#case-study">A case study</a><a href="#intro">The intro</a>
    </nav>
  </section>

  <!-- 1 ─ type -->
  <section class="sec wrap" id="type">
    <div class="sec-head"><h2>Type</h2><p>${esc(d.notes.type)}</p></div>
    <div class="fams">
      ${d.families.map((f) => `<article class="fam is-${f.kind}">
        <p class="fam-sample" aria-hidden="true">Aa</p>
        <h3 class="fam-name">${esc(f.name)}</h3>
        <p class="fam-role mute">${esc(f.role)}: ${esc(f.weights)}</p>
        <p class="fam-abc">ABCDEFGHIJKLMNOPQRSTUVWXYZ abcdefghijklmnopqrstuvwxyz 0123456789 &amp;!?</p>
        <p class="fam-file t-micro">${esc(f.file)}</p>
      </article>`).join('\n      ')}
    </div>
    <div class="scale">
      ${scale.map(([name, tokenName, cls, sample]) => `<div class="scale-row">
        <p class="scale-meta"><span class="t-label">${name}</span><span class="t-micro">${rangeOf(token(tokenName))}</span><span class="t-micro" data-px></span></p>
        <p class="scale-sample ${cls}">${sample}</p>
      </div>`).join('\n      ')}
    </div>
    <div class="reading">
      <p class="t-label">A paragraph</p>
      <div class="reading-text">
        <p class="t-lead">${esc(typelab.intro)}</p>
        <p>${esc(challenge.body)}</p>
      </div>
      <p class="t-label">Mono labels</p>
      <div class="label-set">
        <span class="t-label">Selected work</span>
        <span class="t-label mute">${firstYear} – ${lastYear}</span>
        <span class="num">${projects[0].number}</span>
        <span class="tags mute">${projects[1].tags.join(' · ')}</span>
        <span class="mute"><span class="lock">Locked</span></span>
        <span>Work<span class="count">(${projects.length})</span></span>
      </div>
    </div>
  </section>

  <!-- 2 ─ colour -->
  <section class="sec wrap" id="colour">
    <div class="sec-head"><h2>Colour</h2><p>${esc(d.notes.colour)}</p></div>
    <ul class="swatches">
      ${d.swatches.map(([name, ground, label, role]) => `<li><span class="sw-chip" style="--c:${token(name, ground)}"></span><span class="sw-name">${esc(label)}</span><span class="sw-hex t-label">${token(name, ground)}</span><span class="sw-role">${esc(role)}</span></li>`).join('\n      ')}
    </ul>
    <table class="contrast">
      <caption class="t-label mute">Contrast, by the WCAG formula. Text needs 4.5 : 1; large text, rules and focus rings need 3 : 1.</caption>
      <thead><tr><th scope="col" class="t-micro">Pair</th><th scope="col" class="t-micro col-sample">As it looks</th><th scope="col" class="t-micro">Ratio</th><th scope="col" class="t-micro">Good for</th></tr></thead>
      <tbody>
        ${d.pairs.map(([label, fg, bg, ground]) => {
          const r = contrast(token(fg, ground), token(bg, ground));
          return `<tr data-fg="${fg}" data-bg="${bg}" data-on="${ground}"><th scope="row">${esc(label)}</th><td class="col-sample" aria-hidden="true"><span class="sample" style="color:${token(fg, ground)};background:${token(bg, ground)}">${esc(projects[1].oneLiner)}</span></td><td class="ratio">${(Math.floor(r * 100) / 100).toFixed(2)} : 1</td><td class="use">${useOf(r)}</td></tr>`;
        }).join('\n        ')}
      </tbody>
    </table>
    <span data-probe="paper" data-ground="paper" hidden></span><span data-probe="dark" data-ground="dark" hidden></span>
  </section>

  <!-- 3 ─ the grid -->
  <section class="sec" id="grid">
    <div class="wrap"><div class="sec-head"><h2>Grid</h2><p>${esc(d.notes.grid)}</p></div></div>
    <div class="gridfig" aria-hidden="true">
      <div class="gridfig-cols t-micro">${Array.from({ length: 12 }, (_, i) => `<span>${i + 1}</span>`).join('')}</div>
    </div>
    <div class="wrap">
      <p class="gridfig-key t-label"><span><b>Window</b><span data-g="window">–</span></span><span><b>Margin</b><span data-g="margin">–</span></span><span><b>Gutter</b><span data-g="gutter">–</span></span><span><b>Column</b><span data-g="column">–</span></span></p>
      <div class="gridfig-rule t-label"><span>The rule: ${token('--rule-w')}</span><span>${esc(d.notes.rule)}</span></div>
      <dl class="grid-facts">
        <div><dt class="t-label">Margins</dt><dd><code class="t-small">${token('--margin')}</code>, hatched at the edges above.</dd></div>
        <div><dt class="t-label">Gutters</dt><dd><code class="t-small">${token('--gutter')}</code>, bracketed between the first two columns.</dd></div>
        <div><dt class="t-label">Plates</dt><dd>Six columns from 1000 px: two leads of three columns at 5:4, then three of two columns at 4:5. From 640 px: the leads full width, two side by side, the last full width. Below that: one column at 4:5.</dd></div>
      </dl>
    </div>
  </section>

  <!-- 4 ─ the work screen -->
  <section class="sec" id="work">
    <div class="wrap"><div class="sec-head"><h2>The work screen</h2><p>${esc(d.notes.work)}</p><button class="btn sec-tool" type="button" data-grid-toggle aria-pressed="false">Show the grid</button></div></div>
    <div class="screen">
      <div class="screen-grid" aria-hidden="true">${'<span></span>'.repeat(12)}</div>
      <div class="site-header">
        <div class="nav"><span>Work<span class="count">(${projects.length})</span></span><span>Archive<span class="count">(${archive.length})</span></span></div>
        <span class="logo">${logoSvg.trim()}</span>
        <div class="nav right"><span>About</span><span class="hide-sm">Resume ↗</span></div>
      </div>
      <div class="wrap">
        <div class="hero">
          <h3 class="statement t-hero">
      ${statementLines(popSvg)}
          </h3>
          <div class="aside">
            <p>${esc(site.work.positioning)}</p>
            <p><span class="more">About me <span aria-hidden="true">→</span></span></p>
          </div>
        </div>
        <div class="index-label t-label" aria-hidden="true"><span>Selected work</span><span>${firstYear} – ${lastYear}</span></div>
        <div class="plates">
      ${projects.map((p) => plate(p, assets)).join('\n      ')}
        </div>
      </div>
    </div>
    <p class="note wrap">Only TypeLab’s plate leads somewhere on this board: to the case study below. The header is a picture of the header, not a menu.</p>
  </section>

  <!-- 5 ─ a case study, in part -->
  <section class="sec" id="case-study">
    <div class="wrap"><div class="sec-head"><h2>A case study, in part</h2><p>${esc(d.notes.case)}</p></div></div>
    <div class="case ground" id="case" data-ground="${typelab.ground}">
      <div class="wrap">
        <div class="case-hero">
          <h3 class="case-title t-hero"${d.dotType ? ' data-dots="11"' : ''}>${esc(typelab.title)}</h3>
          <div class="case-line">
            <p class="t-lead">${esc(typelab.oneLiner)}</p>
            <p class="t-lead">${esc(typelab.statement)}</p>
          </div>
        </div>
      </div>
      <figure class="case-stage">
        <img src="${assets}images/typelab/stage-desktop-small.jpg" srcset="${assets}images/typelab/stage-desktop-small.jpg 1200w, ${assets}images/typelab/stage-desktop.jpg 2160w" sizes="(min-width: 1440px) 780px, 56vw" alt="${esc(typelab.hero.alt)}" width="1200" height="1111" loading="lazy" decoding="async">
      </figure>
      <div class="wrap">
        <dl class="glance">
          <div><dt class="t-label">Role</dt><dd>${typelab.roles.map(esc).join('<br>')}</dd></div>
          <div><dt class="t-label">Team</dt><dd>${esc(typelab.team)}</dd></div>
          <div><dt class="t-label">Timeline</dt><dd>${esc(typelab.timeline)}</dd></div>
          <div><dt class="t-label">Type</dt><dd>${esc(typelab.type)}</dd></div>
          <div><dt class="t-label">Outcome</dt><dd>${esc(typelab.outcome)}</dd></div>
        </dl>
        <div class="cells">
      ${[0, 2].map((i) => cell(cells[i], i, assets)).join('\n      ')}
        </div>
        <div class="decision">
          <p class="t-label">${esc(decisions.label)} · 2 of ${decisions.body.length}</p>
          <p class="t-display">${esc(decisionLead)}.</p>
          <p class="t-lead">${esc(decisionRest.join('. '))}</p>
        </div>
      </div>
    </div>
    <p class="note wrap">The outcome line is a draft from the content, to be worked on with Kyuri.</p>
  </section>

  <!-- 6 ─ the intro, sketched -->
  <section class="sec wrap" id="intro">
    <div class="sec-head"><h2>The intro, sketched</h2><p>${esc(d.notes.sketch)}</p></div>
    <figure class="sketch" data-sketch data-line1="${esc(line1)}" data-line2="${esc(line2)}">
      <div class="sketch-stage"><canvas role="img" aria-label="A ten-second sketch of the intro: dots gather into a magpie, the magpie turns into a persimmon, the persimmon ripens and pops, and its dots land as the word POP! in the page’s first line."></canvas></div>
      <div class="sketch-controls">
        <button class="btn" type="button" data-replay>Replay</button>
        <input type="range" min="0" max="10" step="0.01" value="0" aria-label="Move through the sketch, in seconds">
        <output class="t-label">0.0 s</output>
      </div>
      <p class="sketch-still" hidden>Motion is reduced on this device, so the sketch rests on its last frame. Drag the slider to step through it.</p>
      <figcaption>
        <ol class="beats">
          ${d.beats.map(([at, text]) => `<li><span class="t-label">${at} s</span><span>${esc(text)}</span></li>`).join('\n          ')}
        </ol>
      </figcaption>
    </figure>
  </section>
</main>

<footer class="board-foot wrap">
  <p>Kyuri Park portfolio, redesign. Direction board ${d.key.toUpperCase()} of three.</p>
  <nav aria-label="Other boards"><a class="link" href="${up}">All three, side by side</a>${other.map((o) => `<a class="link" href="${up}${o.dir}/">${o.key.toUpperCase()}: ${esc(o.name)}</a>`).join('')}</nav>
</footer>
</body>
</html>
`;
};

// ── the overview ───────────────────────────────────────────────────────────────────────────────
const overview = () => {
  const up = '', rows = [
    ['Ground', 'ground'], ['Headlines', 'headlines'], ['Text and labels', 'text'], ['Grid', 'grid'], ['Dots', 'dots'], ['Intro', 'intro'], ['Motion', 'feel'],
  ];
  return `${head('Three directions. Kyuri Park portfolio, redesign', 'The three direction boards for the redesign: A, Dusk to day, was built; B and C are kept for comparison.', up, { direction: 'a', tokens: DIRECTIONS.map((d) => `${d.dir}/tokens.css`), assets: '../../assets/' })}
<body data-assets="../../assets/">
<a class="skip" href="#main">Skip to the directions</a>
<svg width="0" height="0" style="position:absolute" aria-hidden="true"><symbol id="pop" viewBox="0 0 ${pop.cols} ${pop.rows}">${popCircles.replace(/ style="--i:\d+"/g, '')}</symbol></svg>
<header class="bar">
  <span class="bar-home">Direction boards<span class="long">, Kyuri Park portfolio</span></span>
  <nav class="tabs" aria-label="Directions">
      ${tabs('', up)}
  </nav>
</header>

<main id="main" class="wrap">
  <section class="board-intro">
    <p class="built-line t-label full">Direction A, Dusk to day, was built. B and C are kept here for comparison.</p>
    <h1 class="t-hero">Three directions</h1>
    <p class="more">Each board shows the same six things in its own tokens: type, colour, the grid, the work screen, a part of TypeLab’s case study, and a ten-second sketch of the intro.</p>
  </section>

  <section class="trio" aria-label="The three directions">
    ${DIRECTIONS.map((d) => {
      const token = tokensOf(d.dir, d.key);
      return `<article class="dir ground" data-direction="${d.key}">
      <div class="dir-view">
        <div class="dir-top"><span class="t-label">${d.key.toUpperCase()} · ${d.built ? 'built' : 'kept for comparison'}</span><span class="dir-dots" aria-hidden="true"><i style="--c:${token('--bg')}"></i><i style="--c:${token('--fg')}"></i><i style="--c:${token('--persimmon')}"></i></span></div>
        <p class="statement t-hero">
      ${statementLines(`<svg class="pop" viewBox="0 0 ${pop.cols} ${pop.rows}" role="img" aria-label="POP!"><use href="#pop"/></svg>`)}
        </p>
      </div>
      <div class="dir-text">
        <h2 class="t-title">${esc(d.name)}</h2>
        <p>${esc(d.lede)}</p>
        <p class="mute t-small">${esc(d.more)}</p>
        <a class="btn go" href="${d.dir}/">Open board ${d.key.toUpperCase()}</a>
      </div>
    </article>`;
    }).join('\n    ')}
  </section>

  <section class="sec" id="changes">
    <div class="sec-head"><h2>What changes between them</h2><p>The structure does not: the same pages, the same plates, the same words. A direction changes the tokens: the ground, the type, the grid’s measures, and how the dots behave.</p></div>
    <table class="compare">
      <thead><tr><th scope="col"><span class="sr-only">What</span></th>${DIRECTIONS.map((d) => `<th scope="col"><span class="t-label">${d.key.toUpperCase()}</span> ${esc(d.name)}</th>`).join('')}</tr></thead>
      <tbody>
        ${rows.map(([label, key]) => `<tr><th scope="row" class="t-label">${label}</th>${DIRECTIONS.map((d) => `<td data-dir="${d.key.toUpperCase()}">${esc(d.compare[key])}</td>`).join('')}</tr>`).join('\n        ')}
      </tbody>
    </table>
    <div class="same">
      <p class="t-label">What stays the same</p>
      <p class="t-lead">Persimmon is the only accent in all three. The work screen keeps its structure: the statement with POP! in dots, the positioning text, the label row, and five plates in a row of two and a row of three, each with one caption on one rule. The words and the pictures are the content’s own, and the magpie, the persimmon and POP! are the same dot data.</p>
    </div>
  </section>
</main>

<footer class="board-foot wrap">
  <p>Kyuri Park portfolio, redesign. Phase 1: direction.</p>
  <nav aria-label="Boards">${DIRECTIONS.map((d) => `<a class="link" href="${d.dir}/">${d.key.toUpperCase()}: ${esc(d.name)}</a>`).join('')}</nav>
</footer>
</body>
</html>
`;
};

writeFileSync(join(here, 'index.html'), overview());
for (const d of DIRECTIONS) writeFileSync(join(here, d.dir, 'index.html'), board(d));
console.log(`Wrote index.html and ${DIRECTIONS.length} boards.`);
