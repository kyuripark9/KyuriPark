# Content parity: every field in content/*.json, and where it appears

Phase 0 inventory, 2026-12-19. Phase 6 ticks each `[ ]` row (change it to `[x]`) after checking the built page. `CUT` rows are decisions, each with its reason.

How to read the tables: **field path** uses `[]` for "each item" and `[0..n]` for a counted run. **Where** gives the route and the section on that page. Alt text, captions and every sentence are shown word for word, straight from the JSON, never retyped by hand. A "plate" is the §6.1 picture-with-caption unit.

Routes: `/` Home, `/work/<slug>/` (typelab, light-life, clack, nbcuniversal, editorial), `/archive/`, `/about/`, `/404`, `/contact/` (redirect), footer and head on every page.

Case-study section order (all five): Hero, At a glance, statement and intro, bespoke piece, media cells as plates, notes (design decisions and the rest), video, prototype, next project. The slug `editorial` is the Editorial Collection (it has no `slug` field in the JSON: see the unplaced list).

---

## 1. content/site.json

### 1.1 Identity, head and footer

| Field | Holds | Where in the new site | Status | Note |
|---|---|---|---|---|
| name | "Kyuri Park" | Header logo's accessible name; footer; Home h1 context; JSON-LD Person name | [x] | Review 12-20: on all nine pages as the logo's accessible name ("Kyuri Park, home"), og:site_name and the title, and under the portrait on About. Not in the footer, and no page has JSON-LD: C6 Fix 12-20: now the footer's last line on every page ("Kyuri Park · Product Designer") and the name of a JSON-LD Person on Home |
| role | "Product Designer" | Footer line under the name; JSON-LD jobTitle | [x] | Also inside `title`. Review 12-20: only in Home's title, og:image:alt and under the portrait on About. Not in the footer, and no page has JSON-LD: C6 Fix 12-20: now in the footer's last line on every page, and jobTitle of the JSON-LD Person on Home |
| title | Page title for Home | Head `<title>` of `/` (case studies: "<project title> — Kyuri Park"; other pages: "<page> — Kyuri Park") | [x] | The pattern is built from `name` for the other pages. Review 12-20: ok, and the pattern on the other nine |
| description | Site description | Head `<meta name=description>` of `/` and the fallback for pages with no description of their own; og:description | [x] | Case studies use their `statement`; Archive and About use `archive.statement` (if set) and `about.paragraphs[0]`. Review 12-20: ok on `/`. Correction to this note: the case studies use their `intro` (NBCUniversal its `statement`, Editorial its top-level `alt`), About both paragraphs, Archive a new line, the 404 its headline Fix 12-20: a case study's description is now its `intro` in whole sentences up to about 230 characters (Clack's was 336), else its `statement`; Editorial's, until its intro is written, is "Editorial design: 7 works, 2020–2022." and no longer its `alt`. /contact/ has the site's description |
| siteUrl | Domain, empty | Head canonical link and og:url, only when non-empty; sitemap `site` | [x] | Empty today. [ASK KYURI: the domain]. Review 12-20: empty, and the build has no canonical, og:url or sitemap, as said. With an address set: not checked (C9) Fix 12-20: /contact/ no longer writes a canonical that is a path: none until the address is known, as on the other pages |
| ogImage.src | Social image | Head og:image and twitter:image of `/`, About and Archive | [x] | Projects use their own `og` or `cover`. Review 12-20: ok, the same bytes as the original; also the 404 |
| ogImage.alt | Its alt | Head og:image:alt | [x] | Review 12-20: ok |
| email | Email address | Footer: the big email, which copies on click; Contact mailto; NBCUniversal gate "Ask me for the password" mailto | [x] | Home and About closing contact use the same field. Review 12-20: ok: footer of all nine pages, About, the gate. The only address on the site |
| linkedin | URL | Footer link; About contact | [x] | Review 12-20: ok, rel=noopener |
| github | URL | Footer link; About contact | [x] | Review 12-20: ok, rel=noopener |
| resume | PDF path | Header "Resume ↗"; footer Resume link; About resume section | [x] | File is `assets/Kyuri-Park-Resume.pdf`. Review 12-20: ok: header, menu, footer, About; the PDF in dist is the original, byte for byte |
| copyright | Empty string | Footer small print, only when non-empty | [x] | Old code: `build.py` prints it only if non-empty (off since 2026-11-13); it is empty, so nothing shows. Kept as an optional field in the schema. Review 12-20: empty, nothing printed |
| footer.welcome | "When a magpie sings, a welcome guest is coming." | Footer, every page, as the welcome line | [x] | Added by the director 2026-12-19. Review 12-20: ok on all nine pages |
| identity.title | "Identity" | none | CUT | Documents the old site's own drawing system (identity sheet). Director's call. Old code: `build.py` draws it as an About sheet that is off |
| identity.ring | Ring text | none | CUT | Same |
| identity.logoNote | Note on the logo | none | CUT | Same |
| identity.drawingNote | Note on the drawing | none | CUT | Same |
| identity.pages[0..2] | 3 page thumbnails: src, name, href | none | CUT | Same. Also `identity.pages[0].traces[0..2]`: 3 traces, each box (4 numbers), name, note: CUT, same reason |

### 1.2 Home

| Field | Holds | Where | Status | Note |
|---|---|---|---|---|
| work.statement | "Hi, I'm Kyuri.\nI'll make your products POP!" | `/` the two-line statement (h1), POP! drawn in dots; also the open-to-work line | [x] | Line break kept. The h1 reads as plain text for screen readers. Review 12-20: ok: two lines of text and POP! as an image named "POP!" |
| work.pop | "I'll make your products" | `/` the statement's second line before POP!; the intro's subtitle; About chapter 3 | [x] | The words that sit before the dot-drawn POP!. Review 12-20: ok on `/` and About. There is no intro yet, so no subtitle |
| work.positioning | One short positioning text | `/` beside or below the statement's first line | [x] | Added by the director 2026-12-19. Review 12-20: ok |
| home.lead | "I'm Kyuri, a designer working where digital meets everyday life." | none | CUT | Old code: `build.py` requires it and prints it as the old Home's lead line. The new statement plus `work.positioning` take its place. The words are not lost: `description` says nearly the same. Director to confirm (see unplaced list) |
| home.snow[0..2] | 3 snow lines | none | CUT | Old seasonal piece. Director's call |
| home.snowName | "Kyuri" | none | CUT | Same: old code uses it only for the snow piece |

### 1.3 About

| Field | Holds | Where | Status | Note |
|---|---|---|---|---|
| about.headline[0..2] | 3 lines, "*Kyuri designs* where / digital meets / everyday life" | `/about/` the page's h1, beside the portrait, under the three story chapters; `*...*` marks the words in italic | [x] | The story's lines above it are paragraphs in display type, so the page has one h1. The italic is the browser's slant: there is no italic file of DM Serif Display. Review 12-20: ok, the first two words in `<em>` |
| about.story[0].figure | "magpie" | `/about/` chapter 1: the Dot Field shows the magpie map | [x] | Not printed. Review 12-20: ok (data-dot-figure) |
| about.story[0].lead | "Hi, I'm Kyuri. I grew up in a village full of magpies." | `/about/` chapter 1 headline | [x] | Review 12-20: ok |
| about.story[0].text[0..1] | 2 lines: "Kkachiul, Korea" and "Back home, they bring good luck." | `/about/` chapter 1, under the lead | [x] | Review 12-20: ok |
| about.story[1].figure | "persimmon" | `/about/` chapter 2: persimmon map, ripening | [x] | Not printed. Review 12-20: ok |
| about.story[1].lead | "Every fall, we left the last persimmons on the tree for them." | `/about/` chapter 2 headline | [x] | Review 12-20: ok |
| about.story[1].text | "Something sweet, saved for someone else. That's how I design." | `/about/` chapter 2, under the lead | [x] | Review 12-20: ok |
| about.story[2].figure | "pop" | `/about/` chapter 3: POP map | [x] | Not printed. Review 12-20: ok |
| about.story[2].lead | "I'll make your products" | `/about/` chapter 3 headline | [x] | Review 12-20: ok |
| about.story[2].said | "POP!" | `/about/` chapter 3: the dot-drawn word | [x] | Review 12-20: ok, as an image named "POP!" |
| about.story[2].text | "[See my work →](/)" | `/about/` chapter 3 link to Home | [x] | Markdown link: render as a link. Review 12-20: ok, a link to `/` |
| about.portrait | Portrait image | `/about/` portrait section | [x] | Converted through `astro:assets`. Review 12-20: ok, compared with the original |
| about.portraitAlt | Its alt | `/about/` portrait `alt` | [x] | Word for word. Review 12-20: ok, word for word |
| about.paragraphs[0..1] | 2 paragraphs | `/about/` beside the portrait. Also the About meta description | [x] | Review 12-20: ok; the description is both paragraphs |
| about.qa[0..5].q | 6 questions | `/about/` Q&A accordion, each as the button text | [x] | Review 12-20: ok |
| about.qa[0..3,5].a | 5 answers as one string | `/about/` Q&A accordion panels | [x] | `qa[3].a` has two markdown links: rendered. `qa[2].a` stands in two parts round its three names. `qa[5].a` ends "As for where:" and the two pills say the rest in `qaPoster.next.pills`' wording ("Anywhere", "I love exploring"), not the answer's own "anywhere. I love exploring.". Review 12-20: ok as described; the two links in `qa[3].a` are links. The last four words of `qa[5].a` are not word for word: C8, for the director to confirm Fix 12-20: left as built (C8): the two pills are `qaPoster.next.pills`, her own words for the answer's last four, set as its figure; saying them in the paragraph as well would say them twice. For Kyuri to confirm |
| about.qa[4].a[0..4] | 5 lines (Light Life, then 2023, 2024, 2026 and one more) | `/about/` Q&A panel 5, one line each; the first has a markdown link | [x] | A list, not a string. The three year lines print as a mono year and the sentence, without the colon after the year. Review 12-20: ok as described |
| about.qa[1].open | true | `/about/` Q&A: this one starts open | [x] | Question 2 ("What brought you to Chicago?"). Must not move the footer. Review 12-20: ok in Chrome: only question 2 is open after the script runs, and all six open on a click (all six are open without scripts). The footer standing still was not checked here |

### 1.4 Scales

| Field | Holds | Where | Status | Note |
|---|---|---|---|---|
| scales[0..3].name | Object, Page, Screen, Space | `/` scales strip and `/about/` scales table, with the `aboutName` where one exists (Object, Branding, Digital, Space) | [x] | The work plates' tags come from each work's `category` (Object, Digital, Brand); the archive shows its own `scale` words (Object, Page, Screen, Space). Review 12-20: ok Fix 12-20: both pages also list each scale's works, by the works' `category` |
| scales[1..2].aboutName | Branding, Digital | `/` scales strip; `/about/` scales section | [x] | 2 fields. Review 12-20: ok |
| scales[0..3].field | Industrial design, Graphic design, UX design, Architecture | `/` scales strip and `/about/` scales table, a mono label beside each name | [x] | Review 12-20: ok |
| scales[0..3].note | One line each | `/` scales strip and `/about/` scales table | [x] | Review 12-20: ok |
| scales[3].unreached | "I never became one." | `/` scales strip (Space) and `/about/` Space's row, in the dashed "wanted to be" style | [x] | On About it is also the first answer's own sentence: said twice there, far apart. Review 12-20: ok on both |
| scales[3].touches[0..3] | 4 touches, each `at` and `what` | none | CUT | Fix 12-20: no longer a list in Space's row. Space's `note` says the four in a sentence and the first answer's figure prints the same four pairs (`qaPoster.kid.rows`, with "Temple University" for "Temple"), so the page said them four times |
| scalesDrawing.title | "Different scales, same subject" | `/` scales strip label; `/about/` scales label | [x] | Review 12-20: ok on both |
| scalesDrawing.center | "How I see the world" | `/about/` the other end of the scales' label row | [x] | Review 12-20: ok |
| scalesDrawing.middle | "Living" | `/about/` scales key: it is the word of its own row ("All of it is for how people actually live.") | [x] | Said once. Review 12-20: ok |
| scalesDrawing.legend[0..1] | "Studied, worked", "Wanted to be" | `/` scales strip and `/about/` scales table, the legend | [x] | Review 12-20: in the HTML of both pages, but Home hides the legend at 639 px and under (display: none), where the dashed Space row still shows: C10 Fix 12-20: Home shows the legend on a phone too, on a line under the heading |
| scalesDrawing.ways[0..2] | 3 links between scales: `word` (2 of them), `from`, `to`, `next` (1) | `/about/` scales table, lines down its left edge: Experience (Object to Digital), AI (Branding to Space), and a dashed line (Digital to Space) | [x] | Fields: word (2), from (3), to (3), next (1). Review 12-20: ok: "Experience: Object to Digital", "AI: Branding to Space", "Next: Digital to Space" |
| scalesDrawing.key[0..2].label | "What I design", "How I connect them", "Where I'm going" | `/about/` scales key headings | [x] | Review 12-20: ok |
| scalesDrawing.key[0..2].rows[0..n].word | Digital, Branding, Object, Living; Experience, AI; Space (7 rows) | `/about/` scales key, each row's lead word | [x] | Review 12-20: ok |
| scalesDrawing.key[0..2].rows[0..n].text | 7 sentences, 5 with markdown links | `/about/` scales key, each row's sentence | [x] | Links go to the work pages. Review 12-20: ok, all seven links are links to the right pages |
| scalesDrawing.key[0..2].rows[].works | Work names (TypeLab, Clack; NBCUniversal; Light Life; Light Life; Clayco, TypeLab, Clack) | none as a list: each row's sentence (`text`) names the same works and links to them | CUT | Fix 12-20 (C11): Home's strip and About's table now take a scale's works from one source, each work's `category` (Object: Light Life; Branding: TypeLab, Editorial Collection, NBCUniversal; Digital: TypeLab, Light Life, Clack, NBCUniversal), the words the plates carry as tags. These `works` are the examples of their sentences, not a list of a scale's works. [ASK KYURI: are the categories right for both pages?] |
| scalesDrawing.key[2].rows[0].next | "next" flag (the Space row) | `/about/` the Space row in the dashed "going" style | [x] | 1 field. `ways[2].next` is the other one, in the row above. Review 12-20: ok |

### 1.5 Footer and archive

| Field | Holds | Where | Status | Note |
|---|---|---|---|---|
| archive.statement | Empty string | `/archive/` one line under the h1, only when non-empty | [x] | Old code: `build.py` prints it only if set; it is empty. Optional field in the schema. Review 12-20: empty, nothing printed |

### 1.6 qaPoster (the figure for each Q&A answer)

Director's call: each answer on `/about/` gets a small structured figure made from these fields. The answer's own sentence is printed once, from `about.qa[].a`; the `text` fields in `qaPoster` are the same sentences and are not printed again.

| Field | Holds | Where | Status | Note |
|---|---|---|---|---|
| qaPoster.big | "Kyuri" | `/about/` Q&A heading, large | [x] | Review 12-20: ok |
| qaPoster.after | "(Q&A)" | `/about/` Q&A heading, after `big` | [x] | Review 12-20: ok |
| qaPoster.kid.text | Answer 1 sentence | none | CUT | Same sentence as `about.qa[0].a`; shown once there |
| qaPoster.kid.word | "Architect" | none | CUT | The answer opens "An architect.": the word would be said twice |
| qaPoster.kid.caption | "What I wanted to be as a kid" | none | CUT | The question above it asks exactly this |
| qaPoster.kid.rows[0..3] | 4 rows, each a pair (place or time, what) | `/about/` answer 1 figure, as a list | [x] | Same four pairs as `scales[3].touches`, but the second says "Temple University" where `touches` says "Temple": each place prints its own. Review 12-20: ok Fix 12-20: now the only place the four pairs are listed (`scales[3].touches` is cut from the table) |
| qaPoster.kid.end | "I never became one." | none | CUT | It is the answer's own sentence (`about.qa[0].a`), printed there with a dashed underline |
| qaPoster.chicago.text | Answer 2 sentence | none | CUT | Same as `about.qa[1].a` |
| qaPoster.chicago.places[0..1] | 2 pairs: Wrigley Building / Tulips, every May; Aqua / Jeanne Gang | `/about/` answer 2 figure | [x] | Review 12-20: ok |
| qaPoster.chicago.ring | "A fresh start, and the buildings" | none | CUT | The first sentence of `about.qa[1].a`; printing it would say it twice |
| qaPoster.fields.text | Answer 3 sentence | none | CUT | Same as `about.qa[2].a` |
| qaPoster.fields.names[0..2] | Industrial, Graphic, UX | `/about/` answer 3 figure | [x] | Review 12-20: ok |
| qaPoster.fields.middle | "How people actually live" | none | CUT | The answer's last sentence says it ("Different scales, same subject: how people actually live."), printed under the three names |
| qaPoster.fields.under | "Different scales, same subject" | none | CUT | Same: the answer's last sentence |
| qaPoster.ai.title[0..1] | "To rework the design / process itself." | none | CUT | The first words of `about.qa[3].a`, printed there |
| qaPoster.ai.text | Answer 4 sentence | none | CUT | Same as `about.qa[3].a` |
| qaPoster.ai.works[0..1] | 2 pairs: name, image (TypeLab cover.jpg, Clack cover.jpg) | `/about/` answer 4 figure, two small plates linking to the works | [x] | Alt text: each project's `cover.alt`, word for word. Review 12-20: ok: each picture is its work's cover, with `cover.alt` word for word |
| qaPoster.lightLife.title | "Light Life" | none | CUT | The answer's first line names it, as a link |
| qaPoster.lightLife.line | "A lamp for the winter blues." | none | CUT | The answer's first line says it ("Light Life, a lamp for the winter blues.") |
| qaPoster.lightLife.image | pair-small.jpg | `/about/` answer 5 figure image | [ ] | The content has no alt for it: one was drafted from what the picture shows. [ASK KYURI: approve or replace the alt for this image]. Review 12-20: the picture is on the page. Its alt is new words, not the content's ("Two Light Life lamps side by side: brushed-silver rounded-square heads round a white light, one over a ribbed base glowing yellow"): C7, waits for Kyuri |
| qaPoster.lightLife.years[0..2] | 3 pairs: year, sentence | none | CUT | The answer's own lines `qa[4].a[1..3]` are printed, each as a year and its sentence; these are the same lines in short form |
| qaPoster.lightLife.quote[0..1] | "From an object to a screen, / it has grown the way I have." | `/about/` answer 5, closing line | [x] | The same words as `about.qa[4].a[4]`: printed once. Review 12-20: ok, once |
| qaPoster.next.title[0..1] | "Work where digital meets / real lives and real spaces" | none | CUT | The first words of `about.qa[5].a`, printed there |
| qaPoster.next.text | Answer 6 sentence | none | CUT | Same as `about.qa[5].a` |
| qaPoster.next.pills[0..1] | "Anywhere", "I love exploring" | `/about/` answer 6 figure, two pills | [x] | Review 12-20: ok |
| qaPoster.next.end | "Anywhere" | none | CUT | Same word as `pills[0]` |

Old code note for `qaPoster`: `build.py` draws it as a poster that is switched off (`ABOUT_POSTER`). The new site uses it as above.

---

## 2. content/archive.json (15 items, shown on `/archive/` as 15 plates and in the viewer; 3 of them also feed the Home archive teaser)

Every item is one plate on `/archive/`, ordered as in the file. The Home teaser shows the first six in the file's order (four on a phone).

| Field | Holds | Where | Status | Note |
|---|---|---|---|---|
| [0..14].id | 3-digit id ("027", "029", ...) | `/archive/` the viewer's address (`/archive/#027`) and each plate's anchor (`id="piece-027"`, which Home's teaser links to) | [x] | 15. Not printed: the viewer's counter is the piece's place ("03 / 15"). Review 12-20: ok. Opened in Chrome, the viewer's address is `#<id>` for all 15. The plate's own link is `href="#027"`, which names no element: without scripts it leads nowhere (C5) Fix 12-20: the plate's link now leads to the piece's whole picture in the HTML, and the script makes it `#027` (C5) |
| [0..14].src | Image file (jpg or webp; "print" variants for 2) | `/archive/` plate picture and the viewer's large image; Home teaser | [x] | 15. Review 12-20: ok: each compared with its original |
| [0..14].alt | Alt text | `<img alt>` on the plate, the teaser and the viewer | [x] | 15, word for word. Review 12-20: ok, word for word, on 15 plates, 6 teaser plates and, opened in Chrome, 15 viewer pictures |
| [0..14].caption | Title line | `/archive/` plate caption and the viewer caption | [x] | 15. Review 12-20: ok on the plate and in the viewer |
| [0..14].story | One sentence | `/archive/` in the viewer, under the title | [x] | 15. Not under the plates (Kyuri took the story lines off the old archive on 2026-12-14). Without JavaScript the stories cannot be reached. To confirm with her. Review 12-20: ok in the viewer, all 15, opened in Chrome. In the HTML they are only `data-text`: without scripts 0 of 15 can be read (C5) Fix 12-20: each story is also printed in a `<noscript>` under its plate, so it can be read where no script runs (C5). With scripts it is in the viewer only, as before |
| [0..14].date | Year | `/archive/` plate caption (mono) and the viewer | [x] | 15. Review 12-20: ok |
| [0..14].scale | object, page, screen, space | `/archive/` scale tag on the plate (mono capitals) and in the viewer; the head row counts the pieces of each scale | [x] | 15. Shown in the file's own words (Object, Page, Screen, Space). No filter. Review 12-20: ok; "Object 4 · Page 4 · Screen 3 · Space 4" counted |
| [0,3].credit | "Midjourney" | `/archive/` plate caption and viewer, as "Made with Midjourney" | [x] | 2 items (ids 027 and 028). Must show: it says the picture is generated. Review 12-20: ok on the plate and in the viewer, and on no other piece |
| [1,11].focus | Crop position ("22% 50%", "72% 50%") | `/archive/` `object-position` of the plate's crop | [x] | 2 items. Not text, but kept as a layout aid for the crop. Review 12-20: ok (--pos) |
| [7,12].lead | true | none | CUT | Old layout flag (the group's lead tile in the old grid). Every plate is the same 4:5 frame; Home's teaser shows the first six pieces in the file's order |
| [7,12].cell | Alternate picture for the grid | `/archive/` the plate's picture for 015 and 035 (a closer crop); the viewer shows `src`, whole | [x] | 2 items. Review 12-20: ok: the plate shows `cell`, the viewer `src`; the alt is true of both |
| [7,8,14].project | "3D Products", "Lulu Walk", "Palette" | `/archive/` in the viewer, a tag beside the scale | [x] | 3 items. Not on the plates. Review 12-20: ok in the viewer (only `data-tags` in the HTML: C5) |
| [8,14].link.label | "See full project" | `/archive/` in the viewer, a link marked ↗ that leaves the site | [x] | 2 items. It does not open a new tab (house rule: no link does). Not on the plates. Review 12-20: ok in the viewer, with rel=noopener and no target in the markup (only `data-link-label` in the HTML: C5) Fix 12-20: also a link under the plate in the `<noscript>` (C5) |
| [8,14].link.url | Google Drive links | Same links' targets | [x] | 2 items. Review 12-20: ok: the viewer's link has the content's address |
| [4].cycle | ["007"] | none | CUT | The old site swapped 006 and 007 in one cell; Kyuri switched that off on 2026-11-29. 007 is a piece of its own, so both are plates and both are slides in the viewer |

---

## 3. content/projects.json (5 works)

Order (by `order`): 1 TypeLab, 2 Light Life, 3 Clack, 4 Editorial Collection, 5 NBCUniversal. On Home the plates are laid out in the brief's order (TypeLab, Light Life, Clack, Editorial Collection, NBCUniversal).

### 3.1 Fields every work has (5 works unless noted)

| Field | Holds | Where | Status | Note |
|---|---|---|---|---|
| [].order | 1 to 5 | `/` plate order; the "next project" order on each case study | [x] | 5. Review 12-20: ok: 001 to 005 on Home, and each Next card |
| [].title | Work name | `/` plate caption title; `/work/<slug>/` h1, head title, next-project card; header menu | [x] | 5. Review 12-20: ok. Correction: the header menu lists Work, Archive, About, Resume and Email, not the works Fix 12-20: and at display size on the previous work's Next card |
| [].type | Kind of work ("Font design tool", ...) | `/work/<slug>/` At a glance "Type" | [x] | 5. Editorial: "Editorial design". Review 12-20: ok Fix 12-20: At a glance leaves Type out where the hero's subline has just said the same words (TypeLab, whose `oneLiner` is its type, and Editorial, which has no one-liner); there it is said once, as the subline |
| [].ground | "dark" or "paper" | `/work/<slug>/` page ground; Home plate frame colour behind the picture | [x] | 5. Added by the director. Review 12-20: ok on the page (`<html data-ground>`). The Home plate's frame colour was not checked |
| [].plate.alt | Alt for the Home plate picture | `/` plate `<img alt>`, and the next-project card on the previous case study | [x] | 5, word for word. Added by the director. Review 12-20: ok, word for word, each on its own still |
| [].plate.position | `object-position` ("50% 46%", "50% 52%") | `/` plate crop | [x] | 2 works (TypeLab, Light Life). Added by the director. Review 12-20: ok |
| [].motion.src | Plate loop (stage.mp4, editorial-posters.mp4) | `/` plate hover loop; next-project card | [x] | 5. For Editorial the plate picture is `pieces/editorial-stage-left.jpg` and the loop is `editorial-stage.mp4` (brief 6.1); the JSON's `motion.src` is `editorial-posters.mp4`: see the unplaced list. Review 12-20: ok for the four; Editorial's plate plays editorial-stage.mp4 as said. Its own `motion.src` is on no page: C2, in 3.6 Fix 12-20: Editorial's `motion.src` now plays in its hero (C2) |
| [].detail.src | Plate still (stage.jpg) | `/` plate picture; next-project card | [x] | 4 works (not Editorial: it has `detail[]`, see 3.5). Review 12-20: ok |
| [].sheets | true | none | CUT | Old layout flag (sheet-style presentation). The new case studies are one page layout |
| [].category[0..n] | digital, brand, physical | `/` and the case-study heads: scale tags in mono capitals (Digital, Brand, Object); on Home they also light a work's plate when its scale is hovered in the strip | [x] | 5. The strip itself is headed Branding where the tags say Brand. Review 12-20: ok as tags. The strip lighting the plates was not tried Fix 12-20: a scale hovered or focused in the strip now gives its works' plates the whole hover state and underlines their names in the strip; the same categories list the works in About's table |
| [].featured | true | none | CUT | Old flag: whether a work shows on old Home. All five are on the new Home |
| [].grade | "clean", "grain" | none | CUT | Old image-treatment flag (TypeLab, Clack, Editorial) |

### 3.2 TypeLab (`/work/typelab/`)

| Field | Where | Status | Note |
|---|---|---|---|
| slug, title | `/work/typelab/` URL and h1 | [x] | Review 12-20: ok |
| oneLiner ("Font design tool") | `/` plate caption line and next-project card; the case-study hero subline | [x] | Review 12-20: ok. It is also the Type, so the page says it twice Fix 12-20: said once now: At a glance leaves Type out when the one-liner has just said it |
| roles[0] ("Design and build, with Claude Code") | At a glance: Role | [x] | Review 12-20: ok |
| team ("Personal project") | At a glance: Team | [x] | Review 12-20: ok |
| timeline ("2026") | At a glance: Timeline; `/` plate years | [x] | Review 12-20: ok |
| statement ("Don't edit numbers. Design letters.") | Hero statement, and the statement section | [x] | Review 12-20: ok, once, as the section's headline |
| outcome | At a glance: Outcome | [x] | Drafted by the director; to be workshopped with Kyuri. Review 12-20: ok. Still to be workshopped with Kyuri |
| intro | Statement and intro section, paragraph | [x] | Review 12-20: ok; also the description |
| cover.src, cover.alt | `/about/` the AI answer's figure (qaPoster.ai.works), a small plate | [x] | Alt word for word. Not the share picture: that is `og`. Review 12-20: ok on About |
| og.src, og.alt | Head og:image and og:image:alt | [x] | Only TypeLab has `og`. Review 12-20: ok, 1200 x 630 |
| meta.link.label ("typelab.ink"), meta.link.url | Hero: the visit link, and At a glance | [x] | Opens in a new tab. Review 12-20: ok. Correction: it stands in At a glance as "Live", not in the hero, and opens in the same tab (rel=noopener) Fix 12-20: now in the hero, at the other end of the one-liner's line, in the same tab (rel=noopener); not in At a glance |
| hero.type ("stage") | none | CUT | Old flag choosing a hero template. The new hero is one design for all |
| hero.scale (0.95), hero.phoneZoom (1.6) | none | CUT | Old layout numbers for the hero crop |
| hero.alt | `/work/typelab/` hero media `alt` | [x] | Word for word. Review 12-20: ok |
| hero.loops[0].src, .poster | Hero video and its poster | [x] | Review 12-20: ok |
| hero.loops[0].height (1), cropTop (0.06), cropBottom (0.18) | none | CUT | Old crop numbers. Crop in the new hero by CSS |
| blocks[0] cells: items[0..5] | 6 cells: each `src`, `name`, `alt`, plus `poster` on 3 of them (the videos) | Media cells as plates: the name is the caption; `alt` word for word; posters for videos; at most two to a row, three only for phone screens | [x] | 6 items. Names: "Start from 22 typefaces", "Reshape the grid", "Edit points", "Add effects", "Export .otf fonts", "Save to My designs". Review 12-20: ok: six names, six alts word for word, each on its own picture |
| blocks[0].items[0..5].ground | paper or dark for each cell | The plate's frame colour | [x] | 6. Review 12-20: ok |
| blocks[0].items[0..5].fit ("whole", "phone") | Whether the picture is shown whole or as a phone screen | none | CUT | 6. Fix 12-20 (C14): the build never read it. It looks at the picture itself: its shape against the frame's, its `ground`, and whether it stands on the black stage with only stage to lose (then it keeps to a box of its own, whole in the frame). Every cell is half a row; a landscape subject on the stage takes four of six columns beside an upright one on two |
| blocks[1] notes: items[0].label ("Design decisions"), body[0..2] | Notes section: heading and 3 paragraphs | [x] | Review 12-20: ok: each paragraph as its first sentence and the rest |
| blocks[2] video: src, poster, start, autoplay, bar, alt | Video section: file, poster, start frame, "bar" as the caption ("One font from start to finish"), alt word for word | [x] | `autoplay` true: starts on view, muted, unless reduced motion or Save-Data; `start` is the still before it plays. Review 12-20: src, poster, bar and alt are right. `autoplay` and `start` are not used: the film waits for a click ("Play 0:57") on demo-cover.jpg, and demo-start.jpg is on no page: C4 Fix 12-20: `autoplay` and `start` are honoured (C4): the film starts by itself, muted, with controls, when half in view, from demo-start.jpg; with reduced motion, Save-Data or no script it stands on demo-cover.jpg with "Play 0:57" |
| blocks[3] notes: items[0..1] | "Challenge" and "Process": label and body each | Notes section, after the video | [x] | 2 items, each label and body[]. Review 12-20: ok |
| blocks[].type | "cells", "notes", "video" | The order of the sections | [x] | 4 blocks. Block order is kept. Review 12-20: ok, in order |

### 3.3 Light Life (`/work/light-life/`)

| Field | Where | Status | Note |
|---|---|---|---|
| slug, title, oneLiner ("Sleep-rhythm lighting") | URL, h1, `/` plate, next card | [x] | Review 12-20: ok |
| roles[0..2] (Product design, Art direction, App design) | At a glance: Role | [x] | 3 items. Review 12-20: ok |
| team[0..2] (Kyuri Park, CDO; Allison Chu, CEO; Jun Ho Hong, COO) | At a glance: Team | [x] | An array here, a string elsewhere. Review 12-20: ok |
| timeline ("2023 to 2026") | At a glance: Timeline; `/` plate years | [x] | Review 12-20: ok on the page. The plate says "2023 – 2026" (C13) |
| scale ("Object → Screen") | At a glance, next to Type; and the scale tags on the plate | [x] | Only Light Life has it. Not in the brief's At a glance list: placed as a small tag. Review 12-20: ok. Correction: it stands beside "How it grew", not in At a glance or on the plate |
| milestones[0..2].year, .note | 3 milestones (2023, 2024, 2026), each year and note | Case study: drawn as one growing line, below the intro | [x] | 6 fields. Review 12-20: ok, as a list of three under "How it grew" |
| statement, outcome, intro | Hero statement; At a glance: Outcome; Statement and intro section | [x] | Review 12-20: ok. The outcome is still to be workshopped with Kyuri |
| cover.src, cover.alt | none | CUT | The share picture is the stage's still cut to 1200 x 630, with `plate.alt`; the cover (the Light Life poster) and its alt are on no page. Director to confirm |
| meta.link | null | none | CUT | No link: nothing to show |
| hero.type ("video"), hero.loop (true) | none | CUT | Old flags. The hero is a looping video here, which is the case for all |
| hero.src, hero.poster, hero.alt | Hero video, its poster and alt | [x] | Review 12-20: ok. The share picture is this poster (sky.jpg) cut to 1200 x 630, not the stage still; `plate.alt` is true of it |
| blocks[0] cells: ratio ("4 / 5") | The shape of every frame of the block | [x] | Fix 12-20 (C14): used, not cut: Cells.astro reads `ratio` for the frames' shape (4 / 5 where a block has none). From 640 px a frame is no taller than the window has room for with its caption |
| blocks[0].items[0..5] | 6 cells: `src`, `name`, `alt`, `fit`; `ground` on 3 only | Media cells as plates | [x] | `poster` is not present here. Review 12-20: ok |
| blocks[1] notes: items[0..2] | "Who it's for", "The lamp", "The app": label and body each | Notes section | [x] | 3 items. Review 12-20: ok |
| blocks[2] prototype: src, title, lamp, lampTitle, bar, open | The prototype section: iframe loads on click; `title` and `lampTitle` as iframe titles; `bar` ("The app, playing a day") as the caption; `lamp` is the lamp page next to the app; `open` false means closed until clicked | [x] | Bespoke "drag the sun" scrubber is next round; the iframe works now. Review 12-20: ok in Chrome: no iframe until "Load the prototype" is clicked, then two, titled as the content says |
| blocks[3] notes: items[0..1] | "Challenge" and "Process" | Notes section, after the prototype | [x] | 2 items. Review 12-20: ok |

### 3.4 Clack (`/work/clack/`)

| Field | Where | Status | Note |
|---|---|---|---|
| slug, title, oneLiner ("While AI works") | URL, h1, `/` plate, next card | [x] | Review 12-20: ok |
| roles[0..3] (Concept, Interaction design, Visual design, Sound design) | At a glance: Role | [x] | 4 items. Review 12-20: ok |
| team ("Personal project") | At a glance: Team | [x] | The director's call: Clack's team is "Personal project". Review 12-20: ok |
| timeline ("2026"), type ("Browser extension") | At a glance | [x] | Review 12-20: ok |
| statement, outcome, intro | Hero statement; At a glance: Outcome; intro | [x] | Review 12-20: ok. The outcome is still to be workshopped with Kyuri |
| cover.src, cover.alt | `/about/` the AI answer's figure, a small plate | [x] | Alt word for word. The share picture is the stage's still cut to 1200 x 630, with `plate.alt`. Review 12-20: ok on About. The share picture is the hero's poster (stage-page.jpg), cut |
| meta.link.label, meta.link.url (kyuripark9.github.io/Keyboard) | Hero visit link | [x] | Review 12-20: ok, in At a glance as "Live" Fix 12-20: now in the hero, at the other end of the one-liner's line |
| hero.type, hero.loops[0].height | none | CUT | Old flags |
| hero.alt, hero.loops[0].src, .poster | Hero video, poster, alt | [x] | Review 12-20: ok |
| blocks[0] cells: items[0..5] | 6 cells: `src`, `name`, `alt`, `fit`, `ground`; `poster` on 3 | Media cells as plates | [x] | 6 items. Review 12-20: ok Fix 12-20: the three laptops take four of six columns beside the three captures on two (P4) |
| blocks[1] notes: "Design decisions", body[0..3] | Notes section: heading and 4 paragraphs | [x] | Review 12-20: ok |
| blocks[2] video: src, poster, bar, alt, loop | Video section; `bar` ("One wait, from question to answer") as caption; loop true | [x] | No `autoplay` or `start` here. Review 12-20: ok |
| blocks[3] notes: items[0..1] | "Challenge" and "Process" | [x] | Review 12-20: ok |
| (not in the JSON) the playable prototype `assets/prototypes/clack`, `clack-chat` | The bespoke "ten seconds" card is next round | [ ] | The brief mentions it, but no block in `projects.json` points to it: see the unplaced list. Review 12-20: not built. Both folders are in dist (29 files, 21 of them fonts) and no page loads them: C12 |

### 3.5 NBCUniversal (`/work/nbcuniversal/`, locked)

| Field | Where | Status | Note |
|---|---|---|---|
| slug, title, oneLiner ("IP product concepts") | URL, h1, `/` plate (with a LOCKED tag), next card | [x] | Review 12-20: ok |
| type, roles[0..2], team, timeline | At a glance, on the public gate page, as the old site shows them | [x] | Old code: a locked page keeps its title, statement and facts public. Review 12-20: ok. The plate says "2025" (C13) |
| statement | Hero statement on the gate | [x] | Review 12-20: ok; also the description |
| outcome | none | CUT | The work has none (director: the row is simply left out) |
| plate.alt, detail.src, motion.src | `/` plate picture, loop; next card; the share picture (the stage's still, cut) with `plate.alt` | [x] | Review 12-20: ok |
| cover.src, cover.alt | none | CUT | The cover (the globe in front of a theme park entrance) and its alt are on no page. Director to confirm |
| meta.link | none | CUT | null, nothing to link |
| hero.type | none | CUT | Old flag |
| hero.alt, hero.loops[0].src, .poster | Hero media on the gate | [x] | Review 12-20: ok |
| hero.loops[0].height (1.3), hero.loops[0].fade | none | CUT | Old crop number and fade flag |
| locked (true) | `/` and the next card: a LOCKED tag. `/work/nbcuniversal/`: "This work is locked.", one line and "Ask me for the password" (mailto) | [ ] | The password field is not built yet (next round, with the gate, brief 5.4): `lock.js` and `locked/nbcuniversal/` are in the build unchanged but no page loads them, so the sealed sections cannot be opened on the new site today. Review 12-20: the tag, the three lines and the mailto are there. No password field and no page loads lock.js, so the case study cannot be opened: C1 Fix 12-20: still open: the gate is the next round's, by the director's plan; nothing changed here |
| (in the sealed files) | The hero and sections, shown after the password | [ ] | Not in `projects.json`: sealed in `assets/locked/nbcuniversal/`. Not reachable until the gate is built. Review 12-20: the 90 sealed files and lock.js are in dist, byte for byte the originals (33.8 MB), and nothing reaches them: C1 |

### 3.6 Editorial Collection (`/work/editorial/`)

| Field | Where | Status | Note |
|---|---|---|---|
| title, type ("Editorial design") | h1; At a glance: Type; `/` plate | [x] | Review 12-20: ok Fix 12-20: `type` is the hero's subline (the work has no one-liner); At a glance leaves Type out, so it is said once |
| year ("2020–2022") | At a glance: Timeline; `/` plate years | [x] | The other works use `timeline`. Review 12-20: ok in At a glance. The plate and the wall's label say "2020 – 2022" (C13) |
| page ("editorial") | URL slug `/work/editorial/` | [x] | This work has no `slug`: `page` serves as one. Review 12-20: ok |
| order, category, ground | As 3.1 | [x] | Review 12-20: ok |
| plate.alt | `/` plate alt | [x] | Review 12-20: ok; also the share picture's alt |
| alt (top level) | `/work/editorial/` hero image alt and og alt | [x] | Word for word. Review 12-20: it is the name of the hero, but the hero is the open book alone: the two dance festival posters and the exhibition poster it names are not in it. It is not the og alt (that is `plate.alt`); it is the description: C2 Fix 12-20: true of the hero now (C2): the hero shows the posters (still and loop) and the open book in one row, and this is their one name. It is no longer the description |
| motion.src (editorial-posters.mp4), detail[0].src (editorial-posters.jpg) | Hero still and loop | [x] | Review 12-20: on no page. The film is in dist (v/pieces/editorial-posters.a4792d73.mp4, 1.1 MB), used by nothing: C2 Fix 12-20: the first part of the hero (C2): the still, and the loop over it. A collection's `detail` and `motion` stay in the schema for this |
| opener.detail[0..1].src | 2 stills of the book (left, right) | `/work/editorial/` hero's second picture, as a spread | [x] | 2. Review 12-20: ok: they are the hero itself, not its second picture (C2) Fix 12-20: the second part of the hero, beside the posters |
| opener.motion.src | Book loop | Played on focus in the wall | [x] | Review 12-20: ok: it plays in the hero, not in the wall Fix 12-20: plays over the book in the hero |
| opener.grade ("light") | none | CUT | Old image-treatment flag |
| intro.label, intro.body | Statement and intro section | [ ] | [PLACEHOLDER], see the list at the end. Review 12-20: checked: nothing is printed in the production build. Open until Kyuri writes them |
| gallery[0..6].src | 7 works: still for each | `/work/editorial/` poster wall: 7 plates, a full-screen viewer | [x] | 7. Review 12-20: the seven plates are right, each compared with its original. There is no viewer: the wall has the `data-viewer` attributes and the page has no dialog, so nothing opens and `data-full` is loaded by nothing: C3 Fix 12-20: the wall opens in the viewer (C3): opened in Chrome, each of the seven shows whole with its caption and alt, by click and by keyboard; without scripts the plate's link leads to the picture |
| gallery[0..6].caption | Plate caption | [x] | 7. Review 12-20: ok |
| gallery[0..6].alt | Alt text | [x] | 7, word for word. Review 12-20: ok, word for word |
| gallery[].motion | 6 loops | Plays on focus or hover and in the viewer | [x] | 6 (all but editorial-scale). Review 12-20: ok: six loops named on their plates (their playing was not run here). No viewer yet (C3) Fix 12-20: a plate's loop plays while it is hovered or focused (on touch, while in view), and the motion version plays in the viewer |
| gallery[3,6].wide | true | none | CUT | Old layout flag (2 items). Plates have no wide tile; a wide poster simply keeps its shape inside its plate |
| gallery[4].cell, gallery[4].cellMotion | A closer crop of the picture and of its loop | `/work/editorial/` the plate of "Museum of scale, in motion" on the wall; the viewer shows `src` and `motion`, whole | [x] | 1 item. Fix 12-20 (C14): used, not cut |
| gallery[2,4].after.label, .body | 2 notes that sit after a gallery item | Notes in the poster wall, below the item they follow | [ ] | [PLACEHOLDER], 4 fields, see the list at the end. Review 12-20: checked: nothing is printed in the production build. Open until Kyuri writes them |
| sheets | none | CUT | As 3.1 |

---

## 4. Fields added on 2026-12-19, in one place

ground (5 works), outcome (TypeLab, Light Life, Clack: 3), plate.alt (5), plate.position (TypeLab, Light Life), work.positioning, footer.welcome. Each is in the tables above and each is shown on the page named there.

---

## 5. Fields I could not place

1. `home.lead`: cut because the statement and `work.positioning` replace it, but its words ("a designer working where digital meets everyday life") appear nowhere else on the new site. Director to confirm the cut or to give it a home (a hidden line for screen readers, or the Home description).
2. Editorial Collection has no `slug`: the page agent should use `page` ("editorial") as the slug, and the scaffold agent should add `slug` to the schema if routes need it.
3. Editorial Collection `motion.src` is `editorial-posters.mp4`, but the brief's Home plate uses `pieces/editorial-stage-left.jpg` and `editorial-stage.mp4`. The JSON does not name those two files.
4. `category` (digital, brand, physical) and the archive's `scale` (object, page, screen, space) use different words from the scale tags (Object, Branding, Digital, Space). A mapping is needed: physical to Object, brand to Branding, digital to Digital, page to Branding, screen to Digital.
5. Clack's playable prototypes (`assets/prototypes/clack`, `clack-chat`) are in the brief but not in `projects.json`: no block points to them.
6. `qaPoster.lightLife.image` and the two `qaPoster.ai.works` images have no alt text of their own. The project `plate.alt` or `cover.alt` can stand in; [ASK KYURI] if she wants her own.
7. Light Life's `scale` ("Object → Screen") is not in the brief's At a glance list.
8. Some words repeat between `qaPoster` and other fields (`kid.end` and `scales[3].unreached`; `fields.under` and `scalesDrawing.title`; `ai.title` and the start of `qa[3].a`; `lightLife.line` and `qa[4].a[0]`). They are placed, but Phase 6 must check that no page prints one sentence twice.

## 6. Everything marked [PLACEHOLDER ...] in the content (all in Editorial Collection, projects.json lines 502 to 543)

All six are for Kyuri: [ASK KYURI: write the three label-and-sentences pairs]. They are the only placeholders in the JSON.

1. `intro.label`: "[PLACEHOLDER: a short name for the idea your branding starts from]"
2. `intro.body`: "[PLACEHOLDER: two or three sentences, in your words, on how you think about branding]"
3. `gallery[2].after.label`: "[PLACEHOLDER: a short name for your first branding idea]"
4. `gallery[2].after.body`: "[PLACEHOLDER: two or three sentences, in your words, on what you hold to when you brand something]"
5. `gallery[4].after.label`: "[PLACEHOLDER: a short name for your second branding idea]"
6. `gallery[4].after.body`: "[PLACEHOLDER: two or three sentences, in your words, on a second thing you hold to]"

Until she writes them, a production build prints nothing in their places (no statement or intro on `/work/editorial/`, no notes in the wall), and the dev server shows each as a dashed `[ASK KYURI: ...]` note. Once written they appear as a headline and a paragraph in the same places, with no code change.

---

## 7. Checked against the build, 2026-12-20 (integration)

Method: every string in the three JSON files (507 that are words, 110 file paths, URLs and empty strings left aside) was looked for, word for word, in the text and the attributes (alt, aria-label, content, data-*) of the ten built pages in `dist`. Markdown marks were taken off first; whitespace was collapsed. The rows above were not ticked from this: it finds words, it does not look at a page.

456 are on the built site. The 51 that are not:

| What | Count | Why |
|---|---|---|
| `home.lead`, `home.snow[]`, `identity.*` | 14 | CUT, as in 1.1 and 1.2 |
| `work.statement`, second line | 1 | On the page: its last word, POP!, is drawn in dots and named by aria-label, so the line is not one run of text |
| `about.qa[2].a`, `about.qa[5].a` | 2 | On the page in parts, round their figures (see 1.3). `qa[5].a`'s last four words are said by the pills, capitalised and without the full stops |
| `about.qa[4].a[1..3]` | 3 | On the page as a year and a sentence, without the colon |
| `qaPoster.fields.middle`, `qaPoster.lightLife.line`, `qaPoster.next.text` | 3 | CUT, as in 1.6: the answers say the same words (in `qa[4].a[0]` the lamp line begins with a small "a") |
| `cover.alt` of Light Life and NBCUniversal | 2 | The covers are on no page (3.3, 3.5) |
| The six Editorial placeholders | 6 | Nothing is printed in a production build (section 6) |
| Flags and numbers: `grade`, `plate.position`, `blocks[].type`, `blocks[0].ratio`, `hero.type`, `category` "physical", archive `focus` | 20 | Not words. `physical` shows as Object |

Not checked here: NBCUniversal's sealed sections (no gate yet), and the words inside pictures and films.


---

## 8. Checked by program, 2026-12-20 (review)

The build checked is `site/dist` of 01:16:53. Since then only Rive files changed (two `.riv` in `public/rive/` and a loader that only the lab pages import), so no page's HTML is out of date; it was not rebuilt.

Method: every leaf of the three JSON files (668, flags and numbers included) was looked for on the page its row above names: in the text a visitor gets, then in alt, aria-label, title and meta content, then in hidden text and `data-*`. Whitespace, curly quotes, entities and the `[label](url)` and `*emphasis*` marks were taken off first; a string the page splits counts if its parts are there. Each alt was then compared as a picture: the built file against the original the content pairs it with (71 pictures). The archive's viewer, the Q&A and the prototype were opened in Chrome from the production files. The scripts are in the review's scratch folder (`shots/review-parity/`: parity.py, alts.py, alts-pictures.mjs, links.py, leaks.py, head.py, extra.py, runtime.mjs).

Result: 134 rows ticked, 15 left open, each with a note beginning "Review 12-20". The open rows, by finding:

| Finding | Rows left open |
|---|---|
| C1, the NBCUniversal gate | 3.5 `locked`, 3.5 the sealed files |
| C2, the Editorial hero | 3.6 `alt`, 3.6 `motion.src` and `detail[0].src` |
| C3, no viewer on the Editorial wall | 3.6 `gallery[].src` |
| C4, TypeLab's film | 3.2 `blocks[2]` |
| C6, name and role | 1.1 `name`, 1.1 `role` |
| C7, an alt that is not the content's | 1.6 `qaPoster.lightLife.image` |
| C10, the legend on a phone | 1.4 `scalesDrawing.legend` |
| C11, two lists of works | 1.4 `rows[].works` |
| C12, the Clack prototypes | 3.4 the playable prototype |
| C14, a flag the build does not read | 3.2 `fit` |
| waiting for Kyuri | 3.6 `intro`, 3.6 `gallery[2,4].after` |

Ticked, with a finding for the director to confirm: `about.qa[0..3,5].a` (C8), the archive's `story`, `project` and `link` (C5), the plates' years (C13).

Alt text: all 70 places hold the content's alt character for character, and 69 of the 71 pictures are the content's own picture for that alt; the two that are not are the Editorial hero's halves (C2). No `<img>` in dist is without an alt attribute (83 in 17 HTML files).

---

## 9. After the fix round, 2026-12-20

The rows the fix round changed carry a note beginning "Fix 12-20". Ticked by it, each checked on the page in Chrome: 1.1 `name` and `role` (C6), 1.4 `scalesDrawing.legend` (C10), 3.2 `blocks[2]` (C4), 3.6 `alt`, `motion.src` and `detail[0].src` (C2), 3.6 `gallery[].src` (C3). Reconciled with the build (C14): 3.2 `fit` is CUT, 3.3 `ratio` and 3.6 `cell` and `cellMotion` are used. Newly CUT, each with its reason: 1.4 `scales[3].touches` (said by Space's note and by the first answer's figure) and `rows[].works` as a list (C11: both pages now list a scale's works by the works' `category`).

Still open:

| Row | Why |
|---|---|
| 3.5 `locked`, 3.5 the sealed files | The NBCUniversal gate is the next round's (C1). Until it is built the sealed sections cannot be opened on the new site: it blocks launch |
| 3.4 the playable prototype | The Clack card is the next round's (brief 5.4) |
| 1.6 `qaPoster.lightLife.image` | Its alt is drafted, not the content's (C7): waits for Kyuri |
| 3.6 `intro`, 3.6 `gallery[2,4].after` | The six placeholders: wait for Kyuri |

For Kyuri or the director to confirm, built as described in their rows: the sixth answer's last words as pills (C8); the plates' years (C13); the works each scale lists (C11); the archive's stories in the viewer, and under the plates only where no script runs (C5).

Run again on the fix round's build, two of section 8's programs: `parity.py` finds every leaf where its row says, but for the Editorial year on Home's plate (C13, as before); `alts.py` finds all 70 alts word for word, 85 `<img>` and none without an alt attribute, and one alt that is not the content's (C7). The picture comparison, the links and the head checks of section 8 were not run again.

## Design pass, 2026-12-21

Fields no page shows any more, each said elsewhere (DECISIONS.md, the design pass): `scalesDrawing.title` (About's headline says it, from `about.headline`), `scalesDrawing.center`, `.middle`, `.legend`, `.ways`, `.key` (its sentences are `about.paragraphs` now); `qaPoster.big`, `.after`, `.kid.rows`, `.chicago.places`, `.fields.names`, `.ai.works`, `.next.pills`, `.lightLife.image` (each answer is printed whole from `about.qa`); the works' `tags` as visible text (kept as data-tags); `archive[].scale` as visible text. About's contact block is the footer's (`email`, `linkedin`, `github`, `resume`). NBCUniversal has no `statement`.
