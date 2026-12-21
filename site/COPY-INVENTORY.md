# Copy inventory: every piece of text on the site, and where it comes from

Made 2026-12-20 from the production build of the `redesign` branch (`site/dist`, the pages as built, JavaScript off), then matched string by string against `content/*.json` and `site/src/`. A snapshot of that build: write new copy in the last column of the CSV or straight into the sources named, not in this file.

How to read it

- **Source** says where to change the words. `content/site.json › about.story[2].lead` is a field in the content files: change it there and every place that uses it follows (the old site, `build.py`, reads the same files). `site/src/...:line` is text written into a component or page of the new site. "Made by the template" is text put together from other fields (a page title such as "TypeLab — Kyuri Park").
- Text that a screen reader hears but the eye does not (alt text, labels) is listed under each page, after what is seen. It is copy too: it is how the site reads to someone who cannot see it, and to search engines.
- The same words used in several places are listed at each place, with the one field they come from.
- `copy-inventory.csv`, beside this file, has every row below with an empty "New text" column, for a rewrite in a spreadsheet.

In all: 763 rows. 546 come from the content files, 172 are written into the new site's components, 43 are put together by the templates (titles, counts, numbering), 2 are decorative images with no description on purpose. Pages: Home `/`, About `/about/`, Archive `/archive/`, TypeLab case study `/work/typelab/`, Light Life case study `/work/light-life/`, Clack case study `/work/clack/`, NBCUniversal case study (gate) `/work/nbcuniversal/`, Editorial Collection case study `/work/editorial/`, 404 page `/404.html`, and `/contact/`.

Contents: on every page (header, phone menu, footer) · each page in turn · text only a script shows · content fields no page shows · inside the prototypes.

## On every page: header, phone menu and footer

As on Home. Pages where any of it differs say so under their own heading.

### Before the header (skip link) and the menu panel

| # | Where | Element | Text | Source |
|---|---|---|---|---|
| 1 | page | Link | Skip to content | site/src/layouts/Base.astro:85 |
| 2 | page | Paragraph | LinkedIn ↗ GitHub ↗ | site/src/components/Menu.astro:48 |

Heard, not seen: alt text, labels, tooltips, and text a script shows

| # | On | Kind | Text | Source |
|---|---|---|---|---|
| 1 | div in page | Screen-reader label | Menu | site/src/components/Menu.astro:23 |

### Header

| # | Where | Element | Text | Source |
|---|---|---|---|---|
| 1 | nav .hd-nav | Link | Work (5) | site/src/components/Header.astro:28 |
| 2 | nav .hd-nav | Link | Archive (15) | site/src/components/Header.astro:29 |
| 3 | nav .hd-nav | Link | About | site/src/components/Header.astro:34 |
| 4 | nav .hd-nav | Link | Resume ↗ | site/src/components/Header.astro:36 |
| 5 | page | Button | Menu | site/src/components/Header.astro:39 |

Heard, not seen: alt text, labels, tooltips, and text a script shows

| # | On | Kind | Text | Source |
|---|---|---|---|---|
| 1 | nav in page | Screen-reader label | Work and archive | site/src/components/Header.astro:27 |
| 2 | a → / in page | Screen-reader label | Kyuri Park, home | content/site.json › name + words in the template (site/src/components/Header.astro:31) |
| 3 | nav in page | Screen-reader label | About and resume | site/src/components/Header.astro:34 |

### Menu (phone)

| # | Where | Element | Text | Source |
|---|---|---|---|---|
| 1 | nav › list | List item | Work (5) | site/src/components/Menu.astro:15 |
| 2 | nav › list | List item | Archive (15) | site/src/components/Menu.astro:16 |
| 3 | nav › list | List item | About | site/src/components/Menu.astro:17 |
| 4 | nav › list | List item | Resume ↗ | site/src/components/Footer.astro:38 |
| 5 | nav › list | List item | Email ↗ | site/src/components/Menu.astro:19 |

Heard, not seen: alt text, labels, tooltips, and text a script shows

| # | On | Kind | Text | Source |
|---|---|---|---|---|
| 1 | nav in page | Screen-reader label | Main | site/src/components/Menu.astro:24 |

### Footer

| # | Where | Element | Text | Source |
|---|---|---|---|---|
| 1 | page | Paragraph | When a magpie sings, a welcome guest is coming. | content/site.json › footer.welcome |
| 2 | page | Link | kyuripark9@gmail.com Copy | content/site.json › email + words in the template (site/src/components/Footer.astro:30) |
| 3 | list-links | List item | LinkedIn ↗ | site/src/components/Footer.astro:36 |
| 4 | list-links | List item | GitHub ↗ | site/src/components/Footer.astro:37 |
| 5 | list-links | List item | Resume ↗ | site/src/components/Footer.astro:38 |
| 6 | page | Paragraph | Kyuri Park · Product Designer | content/site.json › role + content/site.json › name |
| 7 | page | Button | Sound off | site/src/components/Footer.astro:43 |

Heard, not seen: alt text, labels, tooltips, and text a script shows

| # | On | Kind | Text | Source |
|---|---|---|---|---|
| 1 | a in page | Shown by a script (data-copy) | kyuripark9@gmail.com | content/site.json › email |

## Home — `/`

Tab and sharing (what a browser tab, a search result and a shared link show)

| Field | Text | Source |
|---|---|---|
| Browser tab title | Kyuri Park — Product Designer | content/site.json › title |
| meta description | Kyuri Park designs where digital meets everyday life. | content/site.json › description |
| meta og:site_name | Kyuri Park | content/site.json › name |
| meta og:title | Kyuri Park — Product Designer | content/site.json › title |
| meta og:description | Kyuri Park designs where digital meets everyday life. | content/site.json › description |
| meta og:image:alt | Kyuri Park, Product Designer | content/site.json › ogImage.alt |
| meta twitter:title | Kyuri Park — Product Designer | content/site.json › title |
| meta twitter:description | Kyuri Park designs where digital meets everyday life. | content/site.json › description |
| meta twitter:image:alt | Kyuri Park, Product Designer | content/site.json › ogImage.alt |
| Search-engine data (JSON-LD) | (structured data: name, job title, links) | site/src/layouts or pages (JSON-LD) |

On the page, in reading order

| # | Where | Element | Text | Source |
|---|---|---|---|---|
| 1 | page | Link | Skip to the work ↓ | site/src/components/about/Story.astro:61 |
| 2 | section chapter "magpie" | Heading 1 | Hi, I'm Kyuri. I grew up in a village full of magpies. | content/site.json › about.story[0].lead |
| 3 | section chapter "magpie" ("Hi, I'm Kyuri. I grew up in a village full of ma") | Paragraph | Kkachiul, Korea | content/site.json › about.story[0].text[0] |
| 4 | section chapter "magpie" ("Hi, I'm Kyuri. I grew up in a village full of ma") | Paragraph | Back home, they bring good luck. | content/site.json › about.story[0].text[1] |
| 5 | section chapter "persimmon" | Paragraph | Every fall, we left the last persimmons on the tree for them. | content/site.json › about.story[1].lead |
| 6 | section chapter "persimmon" | Paragraph | Something sweet, saved for someone else. That's how I design. | content/site.json › about.story[1].text |
| 7 | section chapter "pop" | Heading 2 | I'll make your products | content/site.json › about.story[2].lead (the same words are also in content/site.json › work.pop) |
| 8 | section chapter "pop" ("I'll make your products") › figure .plate | Paragraph | Kyuri Park | content/site.json › name |
| 9 | section chapter "pop" ("I'll make your products") › figure .plate | Caption | Kyuri Park Product Designer | content/site.json › role + content/site.json › name |
| 10 | section chapter "pop" ("I'll make your products") | Paragraph | Product designer in Chicago. Apps, brands and objects, where digital meets everyday life. | content/site.json › work.positioning |
| 11 | section chapter "pop" ("I'll make your products") | Paragraph | See my work → About me → | content/site.json › about.story[2].text + words in the template (site/src/components/about/Story.astro:101) |
| 12 | section #work | Heading 2 | Selected work | site/src/pages/index.astro:54 |
| 13 | section #work ("Selected work") | Text (span) | 2020 – 2026 | numbered or counted by the template |
| 14 | section #work ("Selected work") › article .plate ("TypeLab→") | Button — hidden until a script shows it | Pause | site/src/scripts/about/story.ts:149 |
| 15 | section #work ("Selected work") › article .plate ("TypeLab→") | Text (span.plate-num.t-num) | 001 | site/src/scripts/site/sound.ts:82 |
| 16 | section #work ("Selected work") › article .plate | Heading 3 | TypeLab → | the works' titles (content/projects.json › each one's title), listed by the template |
| 17 | section #work ("Selected work") › article .plate ("TypeLab→") | Text (span.plate-meta.t-num) | 2026 | numbered or counted by the template |
| 18 | section #work ("Selected work") › article .plate ("TypeLab→") | Paragraph | Font design tool Digital · Brand | content/projects.json › TypeLab › oneLiner + content/site.json › scales[2].aboutName + words in the template (site/src/lib/scales.ts:8) |
| 19 | section #work ("Selected work") › article .plate ("Light Life→") | Button — hidden until a script shows it | Pause | site/src/scripts/about/story.ts:149 |
| 20 | section #work ("Selected work") › article .plate ("Light Life→") | Text (span.plate-num.t-num) | 002 | site/src/scripts/about/story.ts:415 |
| 21 | section #work ("Selected work") › article .plate | Heading 3 | Light Life → | the works' titles (content/projects.json › each one's title), listed by the template |
| 22 | section #work ("Selected work") › article .plate ("Light Life→") | Text (span.plate-meta.t-num) | 2023 – 2026 | numbered or counted by the template |
| 23 | section #work ("Selected work") › article .plate ("Light Life→") | Paragraph | Sleep-rhythm lighting Object · Digital | content/projects.json › Light Life › oneLiner + content/site.json › scales[2].aboutName + content/site.json › scales[0].name |
| 24 | section #work ("Selected work") › article .plate ("Clack→") | Button — hidden until a script shows it | Pause | site/src/scripts/about/story.ts:149 |
| 25 | section #work ("Selected work") › article .plate ("Clack→") | Text (span.plate-num.t-num) | 003 | site/src/scripts/about/story.ts:317 |
| 26 | section #work ("Selected work") › article .plate | Heading 3 | Clack → | the works' titles (content/projects.json › each one's title), listed by the template |
| 27 | section #work ("Selected work") › article .plate ("Clack→") | Text (span.plate-meta.t-num) | 2026 | numbered or counted by the template |
| 28 | section #work ("Selected work") › article .plate ("Clack→") | Paragraph | While AI works Digital | content/projects.json › Clack › oneLiner + content/site.json › scales[2].aboutName |
| 29 | section #work ("Selected work") › article .plate ("Editorial Collection(7)→") | Button — hidden until a script shows it | Pause | site/src/scripts/about/story.ts:149 |
| 30 | section #work ("Selected work") › article .plate ("Editorial Collection(7)→") | Text (span.plate-num.t-num) | 004 | site/src/scripts/about/story.ts:132 |
| 31 | section #work ("Selected work") › article .plate | Heading 3 | Editorial Collection (7) → | content/projects.json › Editorial Collection › title |
| 32 | section #work ("Selected work") › article .plate ("Editorial Collection(7)→") | Text (span.plate-meta.t-num) | 2020 – 2022 | numbered or counted by the template |
| 33 | section #work ("Selected work") › article .plate ("Editorial Collection(7)→") | Paragraph | Editorial design Brand | content/projects.json › Editorial Collection › type + words in the template (site/src/lib/scales.ts:8) |
| 34 | section #work ("Selected work") › article .plate ("NBCUniversal→") | Button — hidden until a script shows it | Pause | site/src/scripts/about/story.ts:149 |
| 35 | section #work ("Selected work") › article .plate ("NBCUniversal→") | Text (span.plate-num.t-num) | 005 | numbered or counted by the template |
| 36 | section #work ("Selected work") › article .plate | Heading 3 | NBCUniversal → | the works' titles (content/projects.json › each one's title), listed by the template |
| 37 | section #work ("Selected work") › article .plate ("NBCUniversal→") | Text (span.plate-meta.t-num) | 2025 | numbered or counted by the template |
| 38 | section #work ("Selected work") › article .plate ("NBCUniversal→") | Paragraph | IP product concepts Locked Digital · Brand | content/projects.json › NBCUniversal › oneLiner + content/site.json › scales[2].aboutName + words in the template (site/src/components/work/Hero.astro:60) |
| 39 | section .home-scales | Heading 2 | Different scales, same subject | content/site.json › scalesDrawing.title (the same words are also in content/site.json › qaPoster.fields.under) |
| 40 | section .home-scales ("Different scales, same subject") | Text (span) | Studied, worked | content/site.json › scalesDrawing.legend[0] |
| 41 | section .home-scales ("Different scales, same subject") | Text (span) | Wanted to be | content/site.json › scalesDrawing.legend[1] |
| 42 | section .home-scales ("Different scales, same subject") › list | Heading 3 | Object (1) | content/site.json › scalesDrawing.ways[0].from |
| 43 | section .home-scales ("Different scales, same subject") › list | Paragraph | Industrial design | content/site.json › scales[0].field |
| 44 | section .home-scales ("Different scales, same subject") › list | Paragraph | 3D products, mobility, and home goods, in Korea. | content/site.json › scales[0].note |
| 45 | section .home-scales ("Different scales, same subject") › list | Paragraph | Light Life | content/site.json › scalesDrawing.key[0].rows[2].works[0] (the same words are also in content/site.json › scalesDrawing.key[1].rows[0].works[0]) |
| 46 | section .home-scales ("Different scales, same subject") › list | Heading 3 | Branding (3) | content/site.json › scalesDrawing.key[0].rows[1].word |
| 47 | section .home-scales ("Different scales, same subject") › list | Paragraph | Graphic design | content/site.json › scales[1].field |
| 48 | section .home-scales ("Different scales, same subject") › list | Paragraph | Posters and books, in Korea. | content/site.json › scales[1].note |
| 49 | section .home-scales ("Different scales, same subject") › list | Paragraph | TypeLab Editorial Collection NBCUniversal | the works' titles (content/projects.json › each one's title), listed by the template |
| 50 | section .home-scales ("Different scales, same subject") › list | Heading 3 | Digital (4) | content/site.json › scales[2].aboutName |
| 51 | section .home-scales ("Different scales, same subject") › list | Paragraph | UX design | content/site.json › scales[2].field |
| 52 | section .home-scales ("Different scales, same subject") › list | Paragraph | Apps in Korea, then an M.S. in HCI at DePaul. | content/site.json › scales[2].note |
| 53 | section .home-scales ("Different scales, same subject") › list | Paragraph | TypeLab Light Life Clack NBCUniversal | the works' titles (content/projects.json › each one's title), listed by the template |
| 54 | section .home-scales ("Different scales, same subject") › list | Heading 3 | Space | content/site.json › scales[3].name (the same words are also in content/site.json › scalesDrawing.ways[1].to) |
| 55 | section .home-scales ("Different scales, same subject") › list | Paragraph | Architecture | content/site.json › scales[3].field |
| 56 | section .home-scales ("Different scales, same subject") › list | Paragraph | What I wanted to be as a kid: classes at Temple, spatial UX at Philly Fashion Week, the Clayco rebrand. I never became one. | content/site.json › scales[3].note + content/site.json › scales[3].unreached |
| 57 | section .section | Heading 2 | Archive (15) | site/src/pages/index.astro:110 |
| 58 | section .section ("Archive (15)") | Link | See all → | site/src/pages/index.astro:111 |
| 59 | section .section ("Archive (15)") › article .plate | Paragraph | Where I grew up → | content/archive.json › [0].caption |
| 60 | section .section ("Archive (15)") › article .plate | Text (span.plate-meta.t-num) | 2026 | numbered or counted by the template |
| 61 | section .section ("Archive (15)") › article .plate | Paragraph | Meerkat home camera → | content/archive.json › [1].caption |
| 62 | section .section ("Archive (15)") › article .plate | Text (span.plate-meta.t-num) | 2020 | numbered or counted by the template |
| 63 | section .section ("Archive (15)") › article .plate | Paragraph | Light and shade → | content/archive.json › [2].caption |
| 64 | section .section ("Archive (15)") › article .plate | Text (span.plate-meta.t-num) | 2023 | numbered or counted by the template |
| 65 | section .section ("Archive (15)") › article .plate | Paragraph | Hanbok, restyled → | content/archive.json › [3].caption |
| 66 | section .section ("Archive (15)") › article .plate | Text (span.plate-meta.t-num) | 2026 | numbered or counted by the template |
| 67 | section .section ("Archive (15)") › article .plate | Paragraph | Philadelphia Sketchbook → | content/archive.json › [4].caption |
| 68 | section .section ("Archive (15)") › article .plate | Text (span.plate-meta.t-num) | 2023 | numbered or counted by the template |
| 69 | section .section ("Archive (15)") › article .plate | Paragraph | Where water falls → | content/archive.json › [5].caption |
| 70 | section .section ("Archive (15)") › article .plate | Text (span.plate-meta.t-num) | 2023 | numbered or counted by the template |

Heard, not seen: alt text, labels, tooltips, and text a script shows

| # | On | Kind | Text | Source |
|---|---|---|---|---|
| 1 | svg in section chapter "pop" ("I'll make your products") | Screen-reader label | POP! | content/site.json › about.story[2].said |
| 2 | img in section chapter "pop" ("I'll make your products") › figure .plate | Image alt text | Kyuri Park in a black-and-white photo, blurred by movement | content/site.json › about.portraitAlt |
| 3 | img in section #work ("Selected work") › article .plate ("TypeLab→") | Image alt text | TypeLab's letter editor on an iMac, on black | content/projects.json › TypeLab › plate.alt |
| 4 | img in section #work ("Selected work") › article .plate ("Light Life→") | Image alt text | The Light Life lamp, lit, against a pale sky | content/projects.json › Light Life › plate.alt |
| 5 | img in section #work ("Selected work") › article .plate ("Clack→") | Image alt text | Clack on a laptop, on black | content/projects.json › Clack › plate.alt |
| 6 | img in section #work ("Selected work") › article .plate ("Editorial Collection(7)→") | Image alt text | An exhibition poster hung on a concrete wall | content/projects.json › Editorial Collection › plate.alt |
| 7 | img in section #work ("Selected work") › article .plate ("NBCUniversal→") | Image alt text | The Universal globe, lit in the dark | content/projects.json › NBCUniversal › plate.alt |
| 8 | img in section .section ("Archive (15)") › article .plate | Image alt text | A magpie on the tip of a bare persimmon branch, a black silhouette against a gray overcast sky, two persimmons blurred below; made with Midjourney | content/archive.json › [0].alt |
| 9 | img in section .section ("Archive (15)") › article .plate | Image alt text | A close view of a robot meerkat sitting upright in profile, its head cut off by the top of the frame, a near-black silhouette against a light gray sky, the gears and links inside its body glowing coral, their light bleeding into the black, its tail running out of the frame on the right; made with Midjourney | content/archive.json › [1].alt |
| 10 | img in section .section ("Archive (15)") › article .plate | Image alt text | A landscape photo of a sunlit field and a white car far off, seen from the shade of dark trees, printed whole on tracing paper, five sheets of it stacked neatly on a lightbox glowing white, their edges showing as fine gray lines round the top sheet, the prints underneath showing faintly through its white border | content/archive.json › [2].alt |
| 11 | img in section .section ("Archive (15)") › article .plate | Image alt text | A figure in a pale blue hanbok with pink ruffles and long-stemmed roses, a tall black gat with a pink ruffled brim over the eyes, standing on a green lawn under a blue sky; made with Midjourney | content/archive.json › [3].alt |
| 12 | img in section .section ("Archive (15)") › article .plate | Image alt text | A pad of purple, peach and yellow pastel marks, its pastels lying on it, on a sunlit sidewalk crossed by a fence's shadow, blue sneakers at the bottom | content/archive.json › [4].alt |
| 13 | img in section .section ("Archive (15)") › article .plate | Image alt text | A photo of a waterfall falling under a stone footbridge in a green forest, printed on tracing paper, five sheets of it stacked neatly on a lightbox glowing white, their edges showing as fine gray lines round the top sheet, the prints underneath showing faintly through its white border | content/archive.json › [5].alt |
| 14 | article in section #work ("Selected work") | Cursor label on hover (×5) | view | site/src/components/about/Story.astro:77 |
| 15 | article in section .section ("Archive (15)") | Cursor label on hover (×6) | view | site/src/components/about/Story.astro:77 |

## About — `/about/`

Tab and sharing (what a browser tab, a search result and a shared link show)

| Field | Text | Source |
|---|---|---|
| Browser tab title | About — Kyuri Park | content/site.json › name + words in the template (site/src/components/about/Story.astro:101) |
| meta description | An app, a brand, or an object: different scales, same subject. I connect them, and use AI to rework the design process itself. | content/site.json › about.paragraphs[0..1] |
| meta og:site_name | Kyuri Park | content/site.json › name |
| meta og:title | About — Kyuri Park | content/site.json › name + words in the template (site/src/components/about/Story.astro:101) |
| meta og:description | An app, a brand, or an object: different scales, same subject. I connect them, and use AI to rework the design process itself. | content/site.json › about.paragraphs[0..1] |
| meta og:image:alt | Kyuri Park, Product Designer | content/site.json › ogImage.alt |
| meta twitter:title | About — Kyuri Park | content/site.json › name + words in the template (site/src/components/about/Story.astro:101) |
| meta twitter:description | An app, a brand, or an object: different scales, same subject. I connect them, and use AI to rework the design process itself. | content/site.json › about.paragraphs[0..1] |
| meta twitter:image:alt | Kyuri Park, Product Designer | content/site.json › ogImage.alt |

On the page, in reading order

| # | Where | Element | Text | Source |
|---|---|---|---|---|
| 1 | section .who | Heading 1 | Kyuri designs where digital meets everyday life | content/site.json › about.headline[0..2] |
| 2 | section .who ("Kyuri designs where digital meets everyday life") | Paragraph | An app, a brand, or an object: different scales, same subject. | content/site.json › about.paragraphs[0] |
| 3 | section .who ("Kyuri designs where digital meets everyday life") | Paragraph | I connect them, and use AI to rework the design process itself. | content/site.json › about.paragraphs[1] |
| 4 | section .who ("Kyuri designs where digital meets everyday life") › figure .plate | Paragraph | Kyuri Park | content/site.json › name |
| 5 | section .who ("Kyuri designs where digital meets everyday life") › figure .plate | Caption | Kyuri Park Product Designer | content/site.json › role + content/site.json › name |
| 6 | section .section | Heading 2 | Different scales, same subject | content/site.json › scalesDrawing.title (the same words are also in content/site.json › qaPoster.fields.under) |
| 7 | section .section ("Different scales, same subject") | Text (span) | How I see the world | content/site.json › scalesDrawing.center |
| 8 | section .section ("Different scales, same subject") › list-rows | Heading 3 | Object | content/site.json › scalesDrawing.ways[0].from (the same words are also in content/site.json › scalesDrawing.key[0].rows[2].word) |
| 9 | section .section ("Different scales, same subject") › list-rows | Paragraph | Industrial design | content/site.json › scales[0].field |
| 10 | section .section ("Different scales, same subject") › list-rows | Paragraph | 3D products, mobility, and home goods, in Korea. | content/site.json › scales[0].note |
| 11 | section .section ("Different scales, same subject") › list-rows | Paragraph | Light Life | content/site.json › scalesDrawing.key[0].rows[2].works[0] (the same words are also in content/site.json › scalesDrawing.key[1].rows[0].works[0]) |
| 12 | section .section ("Different scales, same subject") › list-rows | Heading 3 | Branding | content/site.json › scalesDrawing.key[0].rows[1].word (the same words are also in content/site.json › scalesDrawing.ways[1].from) |
| 13 | section .section ("Different scales, same subject") › list-rows | Paragraph | Graphic design | content/site.json › scales[1].field |
| 14 | section .section ("Different scales, same subject") › list-rows | Paragraph | Posters and books, in Korea. | content/site.json › scales[1].note |
| 15 | section .section ("Different scales, same subject") › list-rows | Paragraph | TypeLab Editorial Collection NBCUniversal | the works' titles (content/projects.json › each one's title), listed by the template |
| 16 | section .section ("Different scales, same subject") › list-rows | Heading 3 | Digital | content/site.json › scales[2].aboutName (the same words are also in content/site.json › scalesDrawing.ways[0].to) |
| 17 | section .section ("Different scales, same subject") › list-rows | Paragraph | UX design | content/site.json › scales[2].field |
| 18 | section .section ("Different scales, same subject") › list-rows | Paragraph | Apps in Korea, then an M.S. in HCI at DePaul. | content/site.json › scales[2].note |
| 19 | section .section ("Different scales, same subject") › list-rows | Paragraph | TypeLab Light Life Clack NBCUniversal | the works' titles (content/projects.json › each one's title), listed by the template |
| 20 | section .section ("Different scales, same subject") › list-rows | Heading 3 | Space | content/site.json › scales[3].name (the same words are also in content/site.json › scalesDrawing.ways[1].to) |
| 21 | section .section ("Different scales, same subject") › list-rows | Paragraph | Architecture | content/site.json › scales[3].field |
| 22 | section .section ("Different scales, same subject") › list-rows | Paragraph | What I wanted to be as a kid: classes at Temple, spatial UX at Philly Fashion Week, the Clayco rebrand. | content/site.json › scales[3].note |
| 23 | section .section ("Different scales, same subject") › list-rows | Paragraph | I never became one. | content/site.json › scales[3].unreached (the same words are also in content/site.json › qaPoster.kid.end) |
| 24 | section .section ("Different scales, same subject") › list-ways | List item | Experience | content/site.json › scalesDrawing.ways[0].word (the same words are also in content/site.json › scalesDrawing.key[1].rows[0].word) |
| 25 | section .section ("Different scales, same subject") › list-ways | Text (span.sr-only) — screen readers only | : Object to Digital | content/site.json › scalesDrawing.ways[0].to + content/site.json › scalesDrawing.ways[0].from |
| 26 | section .section ("Different scales, same subject") › list-ways | List item | AI | content/site.json › scalesDrawing.ways[1].word (the same words are also in content/site.json › scalesDrawing.key[1].rows[1].word) |
| 27 | section .section ("Different scales, same subject") › list-ways | Text (span.sr-only) — screen readers only | : Branding to Space | content/site.json › scalesDrawing.ways[1].from + content/site.json › scalesDrawing.ways[1].to |
| 28 | section .section ("Different scales, same subject") › list-ways | Text (span.sr-only) — screen readers only | Next: Digital to Space | content/site.json › scalesDrawing.ways[0].to + content/site.json › scalesDrawing.ways[1].to + words in the template (site/src/components/about/Scales.astro:63) |
| 29 | section .section ("Different scales, same subject") | Paragraph | Studied, worked Wanted to be | content/site.json › scalesDrawing.legend[0..1] |
| 30 | section .section ("Different scales, same subject") | Heading 3 | What I design | content/site.json › scalesDrawing.key[0].label |
| 31 | section .section ("Different scales, same subject") › list-rows | Term | Digital | content/site.json › scalesDrawing.key[0].rows[0].word (the same words are also in content/site.json › scalesDrawing.ways[0].to) |
| 32 | section .section ("Different scales, same subject") › list-rows | Value | I design apps and web tools, like TypeLab, a font design playground, and Clack, a browser extension; | content/site.json › scalesDrawing.key[0].rows[0].text |
| 33 | section .section ("Different scales, same subject") › list-rows | Term | Branding | content/site.json › scalesDrawing.key[0].rows[1].word (the same words are also in content/site.json › scalesDrawing.ways[1].from) |
| 34 | section .section ("Different scales, same subject") › list-rows | Value | brands, like the Clayco rebrand and IP product concepts for NBCUniversal; | content/site.json › scalesDrawing.key[0].rows[1].text |
| 35 | section .section ("Different scales, same subject") › list-rows | Term | Object | content/site.json › scalesDrawing.key[0].rows[2].word (the same words are also in content/site.json › scalesDrawing.ways[0].from) |
| 36 | section .section ("Different scales, same subject") › list-rows | Value | and objects, like the Light Life lamp. | content/site.json › scalesDrawing.key[0].rows[2].text |
| 37 | section .section ("Different scales, same subject") › list-rows | Term | Living | content/site.json › scalesDrawing.key[0].rows[3].word (the same words are also in content/site.json › scalesDrawing.middle) |
| 38 | section .section ("Different scales, same subject") › list-rows | Value | All of it is for how people actually live. | content/site.json › scalesDrawing.key[0].rows[3].text |
| 39 | section .section ("Different scales, same subject") | Heading 3 | How I connect them | content/site.json › scalesDrawing.key[1].label |
| 40 | section .section ("Different scales, same subject") › list-rows | Term | Experience | content/site.json › scalesDrawing.key[1].rows[0].word (the same words are also in content/site.json › scalesDrawing.ways[0].word) |
| 41 | section .section ("Different scales, same subject") › list-rows | Value | Because I work at every scale, I can design one experience across them: Light Life's app suggests the light you need, and its lamp gives it. | content/site.json › scalesDrawing.key[1].rows[0].text |
| 42 | section .section ("Different scales, same subject") › list-rows | Term | AI | content/site.json › scalesDrawing.key[1].rows[1].word (the same words are also in content/site.json › scalesDrawing.ways[1].word) |
| 43 | section .section ("Different scales, same subject") › list-rows | Value | I use AI at Clayco and in my own projects, like TypeLab and Clack. | content/site.json › scalesDrawing.key[1].rows[1].text |
| 44 | section .section ("Different scales, same subject") | Heading 3 | Where I'm going | content/site.json › scalesDrawing.key[2].label |
| 45 | section .section ("Different scales, same subject") › list-rows | Term | Space | content/site.json › scalesDrawing.key[2].rows[0].word (the same words are also in content/site.json › scalesDrawing.ways[1].to) |
| 46 | section .section ("Different scales, same subject") › list-rows | Value | I want to work where digital meets real spaces. | content/site.json › scalesDrawing.key[2].rows[0].text |
| 47 | section .section | Heading 2 | Kyuri (Q&A) | content/site.json › qaPoster.big + content/site.json › qaPoster.after |
| 48 | section .section ("Kyuri (Q&A)") | Button | What did you want to be as a kid? | content/site.json › about.qa[0].q |
| 49 | section .section ("Kyuri (Q&A)") | Paragraph | An architect. I grew up poring over buildings in magazines, and at Temple University I took architecture classes and interned in spatial UX at Philly Fashion Week. I never became one. Instead, I ended up working on the rebrand of Clayco, an architecture and construction company. | content/site.json › about.qa[0].a |
| 50 | section .section ("Kyuri (Q&A)") › list-fig | Term | As a kid | content/site.json › scales[3].touches[0].at (the same words are also in content/site.json › qaPoster.kid.rows[0][0]) |
| 51 | section .section ("Kyuri (Q&A)") › list-fig | Value | Buildings in magazines | content/site.json › scales[3].touches[0].what (the same words are also in content/site.json › qaPoster.kid.rows[0][1]) |
| 52 | section .section ("Kyuri (Q&A)") › list-fig | Term | Temple University | content/site.json › qaPoster.kid.rows[1][0] |
| 53 | section .section ("Kyuri (Q&A)") › list-fig | Value | Architecture classes | content/site.json › qaPoster.kid.rows[1][1] (the same words are also in content/site.json › scales[3].touches[1].what) |
| 54 | section .section ("Kyuri (Q&A)") › list-fig | Term | Philly Fashion Week | content/site.json › qaPoster.kid.rows[2][0] (the same words are also in content/site.json › scales[3].touches[2].at) |
| 55 | section .section ("Kyuri (Q&A)") › list-fig | Value | Spatial UX | content/site.json › qaPoster.kid.rows[2][1] (the same words are also in content/site.json › scales[3].touches[2].what) |
| 56 | section .section ("Kyuri (Q&A)") › list-fig | Term | Clayco | content/site.json › qaPoster.kid.rows[3][0] (the same words are also in content/site.json › scales[3].touches[3].at) |
| 57 | section .section ("Kyuri (Q&A)") › list-fig | Value | The rebrand | content/site.json › qaPoster.kid.rows[3][1] (the same words are also in content/site.json › scales[3].touches[3].what) |
| 58 | section .section ("Kyuri (Q&A)") | Button | What brought you to Chicago? | content/site.json › about.qa[1].q |
| 59 | section .section ("Kyuri (Q&A)") | Paragraph | A fresh start, and the buildings. I came for an M.S. in HCI at DePaul and fell in love with the city. My favorites: the tulips in front of the Wrigley Building every May, and Jeanne Gang's Aqua tower. | content/site.json › about.qa[1].a |
| 60 | section .section ("Kyuri (Q&A)") › list-fig | Term | Wrigley Building | content/site.json › qaPoster.chicago.places[0][0] |
| 61 | section .section ("Kyuri (Q&A)") › list-fig | Value | Tulips, every May | content/site.json › qaPoster.chicago.places[0][1] |
| 62 | section .section ("Kyuri (Q&A)") › list-fig | Term | Aqua | content/site.json › qaPoster.chicago.places[1][0] |
| 63 | section .section ("Kyuri (Q&A)") › list-fig | Value | Jeanne Gang | content/site.json › qaPoster.chicago.places[1][1] |
| 64 | section .section ("Kyuri (Q&A)") | Button | Industrial, graphic, UX: isn't that a lot? | content/site.json › about.qa[2].q |
| 65 | section .section ("Kyuri (Q&A)") | Paragraph | In Korea I studied industrial and graphic design: 3D products, mobility, and home goods, then apps, posters, and books. Grad school added research and storytelling. | content/site.json › qaPoster.fields.text |
| 66 | section .section ("Kyuri (Q&A)") › list | List item | Industrial | content/site.json › qaPoster.fields.names[0] |
| 67 | section .section ("Kyuri (Q&A)") › list | List item | Graphic | content/site.json › qaPoster.fields.names[1] |
| 68 | section .section ("Kyuri (Q&A)") › list | List item | UX | content/site.json › qaPoster.fields.names[2] |
| 69 | section .section ("Kyuri (Q&A)") | Paragraph | Different scales, same subject: how people actually live. | part of content/site.json › about.qa[2].a |
| 70 | section .section ("Kyuri (Q&A)") | Button | How do you actually use AI? | content/site.json › about.qa[3].q |
| 71 | section .section ("Kyuri (Q&A)") | Paragraph | To rework the design process itself. At Clayco, we used AI and new tools to make the early stages of a rebrand faster and cleverer. I've kept testing that in my own projects, like TypeLab and Clack. | content/site.json › about.qa[3].a |
| 72 | section .section ("Kyuri (Q&A)") › article .plate | Paragraph | TypeLab → | the works' titles (content/projects.json › each one's title), listed by the template |
| 73 | section .section ("Kyuri (Q&A)") › article .plate | Text (span.plate-meta.t-num) | 2026 | numbered or counted by the template |
| 74 | section .section ("Kyuri (Q&A)") › article .plate | Paragraph | Clack → | the works' titles (content/projects.json › each one's title), listed by the template |
| 75 | section .section ("Kyuri (Q&A)") › article .plate | Text (span.plate-meta.t-num) | 2026 | numbered or counted by the template |
| 76 | section .section ("Kyuri (Q&A)") | Button | What's the oldest project you're still working on? | content/site.json › about.qa[4].q |
| 77 | section .section ("Kyuri (Q&A)") | Paragraph | Light Life, a lamp for the winter blues. | content/site.json › about.qa[4].a[0] |
| 78 | section .section ("Kyuri (Q&A)") › list-rows | Term | 2023 | numbered or counted by the template |
| 79 | section .section ("Kyuri (Q&A)") › list-rows | Value | My team won a business competition with it at Temple University. | part of content/site.json › about.qa[4].a[1] |
| 80 | section .section ("Kyuri (Q&A)") › list-rows | Term | 2024 | numbered or counted by the template |
| 81 | section .section ("Kyuri (Q&A)") › list-rows | Value | I redesigned the lamp and its website for my graduation show at Sejong University. | part of content/site.json › about.qa[4].a[2] |
| 82 | section .section ("Kyuri (Q&A)") › list-rows | Term | 2026 | numbered or counted by the template |
| 83 | section .section ("Kyuri (Q&A)") › list-rows | Value | I rebuilt its app: tell it your day and your city, and it suggests the light you need. | part of content/site.json › about.qa[4].a[3] |
| 84 | section .section ("Kyuri (Q&A)") | Paragraph | From an object to a screen, it has grown the way I have. | content/site.json › about.qa[4].a[4] (the same words are also in content/site.json › qaPoster.lightLife.quote[0..1]) |
| 85 | section .section ("Kyuri (Q&A)") | Button | What are you looking for next? | content/site.json › about.qa[5].q |
| 86 | section .section ("Kyuri (Q&A)") | Paragraph | Work where digital meets real lives and real spaces, using everything I've picked up along the way: industrial design, graphic design, and a love of architecture. As for where: | part of content/site.json › about.qa[5].a |
| 87 | section .section ("Kyuri (Q&A)") › list-fig | List item | Anywhere | content/site.json › qaPoster.next.pills[0] (the same words are also in content/site.json › qaPoster.next.end) |
| 88 | section .section ("Kyuri (Q&A)") › list-fig | List item | I love exploring | content/site.json › qaPoster.next.pills[1] |
| 89 | section .reach | Heading 2 | Contact | site/src/pages/about/index.astro:19 |
| 90 | section .reach ("Contact") › list | List item | Resume Kyuri-Park-Resume.pdf ↗ | put together by the template from other fields |
| 91 | section .reach ("Contact") › list | List item | Email kyuripark9@gmail.com | content/site.json › email + words in the template (site/src/pages/about/index.astro:21) |
| 92 | section .reach ("Contact") › list | List item | LinkedIn linkedin.com/in/kyuri-park-739151274 ↗ | put together by the template from other fields |
| 93 | section .reach ("Contact") › list | List item | GitHub github.com/kyuripark9 ↗ | put together by the template from other fields |

Heard, not seen: alt text, labels, tooltips, and text a script shows

| # | On | Kind | Text | Source |
|---|---|---|---|---|
| 1 | img in section .who ("Kyuri designs where digital meets everyday life") › figure .plate | Image alt text | Kyuri Park in a black-and-white photo, blurred by movement | content/site.json › about.portraitAlt |
| 2 | img in section .section ("Kyuri (Q&A)") › article .plate | Image alt text | TypeLab's letter editor in Points mode: a serif R drawn as an outline with its points | content/projects.json › TypeLab › cover.alt |
| 3 | img in section .section ("Kyuri (Q&A)") › article .plate | Image alt text | Clack's Cyanotype: white halftone dots exposed on cobalt blue where the cursor passed | content/projects.json › Clack › cover.alt |
| 4 | img in section .section ("Kyuri (Q&A)") | Image alt text | Two Light Life lamps side by side: brushed-silver rounded-square heads round a white light, one over a ribbed base glowing yellow | site/src/components/about/Qa.astro:28 |
| 5 | article in section .section ("Kyuri (Q&A)") | Cursor label on hover (×2) | view | site/src/components/about/DotFigure.astro:85 |

## Archive — `/archive/`

Tab and sharing (what a browser tab, a search result and a shared link show)

| Field | Text | Source |
|---|---|---|
| Browser tab title | Archive — Kyuri Park | content/site.json › name + words in the template (site/src/components/Header.astro:29) |
| meta description | 15 photographs and experiments by Kyuri Park, 2020 to 2026, across four scales: object, page, screen and space. | site/src/pages/archive/index.astro:26 |
| meta og:site_name | Kyuri Park | content/site.json › name |
| meta og:title | Archive — Kyuri Park | content/site.json › name + words in the template (site/src/components/Header.astro:29) |
| meta og:description | 15 photographs and experiments by Kyuri Park, 2020 to 2026, across four scales: object, page, screen and space. | site/src/pages/archive/index.astro:26 |
| meta og:image:alt | Kyuri Park, Product Designer | content/site.json › ogImage.alt |
| meta twitter:title | Archive — Kyuri Park | content/site.json › name + words in the template (site/src/components/Header.astro:29) |
| meta twitter:description | 15 photographs and experiments by Kyuri Park, 2020 to 2026, across four scales: object, page, screen and space. | site/src/pages/archive/index.astro:26 |
| meta twitter:image:alt | Kyuri Park, Product Designer | content/site.json › ogImage.alt |

On the page, in reading order

| # | Where | Element | Text | Source |
|---|---|---|---|---|
| 1 | page | Heading 1 | Archive (15) | site/src/pages/archive/index.astro:59 |
| 2 | page | Paragraph | Object 4 · Page 4 · Screen 3 · Space 4 | content/site.json › scales[0].name + content/site.json › scales[2].name + content/site.json › scales[3].name + content/site.json › scales[1].name + words in the template (site/src) |
| 3 | page | Text (span) | 2020 – 2026 | numbered or counted by the template |
| 4 | list › article .plate | Paragraph | Where I grew up → | content/archive.json › [0].caption |
| 5 | list | List item | Where I grew up → 2026 Made with Midjourney Space Kkachiul, my hometown, is a village of magpies. | content/archive.json › [0].story + content/archive.json › [0].caption + content/archive.json › [0].credit + content/site.json › scales[3].name + words in the template (site/src) |
| 6 | list › article .plate | Paragraph | Made with Midjourney Space | content/archive.json › [0].credit + content/site.json › scales[3].name + words in the template (site/src/pages/archive/index.astro:32) |
| 7 | list | Paragraph — only without JavaScript | Kkachiul, my hometown, is a village of magpies. | content/archive.json › [0].story |
| 8 | list › article .plate | Paragraph | Meerkat home camera → | content/archive.json › [1].caption |
| 9 | list | List item | Meerkat home camera → 2020 Object Every joint worked out in Rhino and KeyShot. | content/archive.json › [1].story + content/archive.json › [1].caption + content/site.json › scales[0].name + words in the template (site/src) |
| 10 | list › article .plate | Paragraph | Object | content/site.json › scales[0].name (the same words are also in content/site.json › scalesDrawing.ways[0].from) |
| 11 | list | Paragraph — only without JavaScript | Every joint worked out in Rhino and KeyShot. | content/archive.json › [1].story |
| 12 | list › article .plate | Paragraph | Light and shade → | content/archive.json › [2].caption |
| 13 | list | List item | Light and shade → 2023 Space Shot in a Philadelphia park, framed like a film still. | content/archive.json › [2].story + content/archive.json › [2].caption + content/site.json › scales[3].name + words in the template (site/src) |
| 14 | list › article .plate | Paragraph | Space | content/site.json › scales[3].name (the same words are also in content/site.json › scalesDrawing.ways[1].to) |
| 15 | list | Paragraph — only without JavaScript | Shot in a Philadelphia park, framed like a film still. | content/archive.json › [2].story |
| 16 | list › article .plate | Paragraph | Hanbok, restyled → | content/archive.json › [3].caption |
| 17 | list | List item | Hanbok, restyled → 2026 Made with Midjourney Object A hanbok with Western ruffles: fitting in, standing out. | content/archive.json › [3].story + content/archive.json › [3].caption + content/archive.json › [3].credit + content/site.json › scales[0].name + words in the template (site/src) |
| 18 | list › article .plate | Paragraph | Made with Midjourney Object | content/archive.json › [0].credit + content/site.json › scales[0].name + words in the template (site/src/pages/archive/index.astro:32) |
| 19 | list | Paragraph — only without JavaScript | A hanbok with Western ruffles: fitting in, standing out. | content/archive.json › [3].story |
| 20 | list › article .plate | Paragraph | Philadelphia Sketchbook → | content/archive.json › [4].caption |
| 21 | list | List item | Philadelphia Sketchbook → 2023 Page A wild lawn in pastel, from a class that sketched the city. | content/archive.json › [4].story + content/archive.json › [4].caption + content/site.json › scales[1].name + words in the template (site/src) |
| 22 | list › article .plate | Paragraph | Page | content/site.json › scales[1].name |
| 23 | list | Paragraph — only without JavaScript | A wild lawn in pastel, from a class that sketched the city. | content/archive.json › [4].story |
| 24 | list › article .plate | Paragraph | Where water falls → | content/archive.json › [5].caption |
| 25 | list | List item | Where water falls → 2023 Space Multnomah Falls in the rain, on a solo trip. | content/archive.json › [5].story + content/archive.json › [5].caption + content/site.json › scales[3].name + words in the template (site/src) |
| 26 | list › article .plate | Paragraph | Space | content/site.json › scales[3].name (the same words are also in content/site.json › scalesDrawing.ways[1].to) |
| 27 | list | Paragraph — only without JavaScript | Multnomah Falls in the rain, on a solo trip. | content/archive.json › [5].story |
| 28 | list › article .plate | Paragraph | Self-checkout UX, rethought → | content/archive.json › [6].caption |
| 29 | list | List item | Self-checkout UX, rethought → 2025 Screen From research to redesign: calling staff for help, made simple. | content/archive.json › [6].story + content/archive.json › [6].caption + content/site.json › scales[2].name + words in the template (site/src) |
| 30 | list › article .plate | Paragraph | Screen | content/site.json › scales[2].name |
| 31 | list | Paragraph — only without JavaScript | From research to redesign: calling staff for help, made simple. | content/archive.json › [6].story |
| 32 | list › article .plate | Paragraph | Delivery, in rotation → | content/archive.json › [7].caption |
| 33 | list | List item | Delivery, in rotation → 2021 Object ROTA Copter: a drone whose frame turns to keep parcels safe. | content/archive.json › [7].story + content/archive.json › [7].caption + content/site.json › scales[0].name + words in the template (site/src) |
| 34 | list › article .plate | Paragraph | Object | content/site.json › scales[0].name (the same words are also in content/site.json › scalesDrawing.ways[0].from) |
| 35 | list | Paragraph — only without JavaScript | ROTA Copter: a drone whose frame turns to keep parcels safe. | content/archive.json › [7].story |
| 36 | list › article .plate | Paragraph | Lulu Walk, out with the dog → | content/archive.json › [8].caption |
| 37 | list | List item | Lulu Walk, out with the dog → 2022 Screen An app for dogs and the people who walk them. See full project ↗ | content/archive.json › [8].story + content/archive.json › [8].caption + content/archive.json › [8].link.label + content/site.json › scales[2].name + words in the template (site/src) |
| 38 | list › article .plate | Paragraph | Screen | content/site.json › scales[2].name |
| 39 | list | Paragraph — only without JavaScript | An app for dogs and the people who walk them. | content/archive.json › [8].story |
| 40 | list | Paragraph — only without JavaScript | See full project ↗ | content/archive.json › [8].link.label |
| 41 | list › article .plate | Paragraph | Seals, in pencil → | content/archive.json › [9].caption |
| 42 | list | List item | Seals, in pencil → 2023 Page Sketched on a California beach as the waves broke. | content/archive.json › [9].story + content/archive.json › [9].caption + content/site.json › scales[1].name + words in the template (site/src) |
| 43 | list › article .plate | Paragraph | Page | content/site.json › scales[1].name |
| 44 | list | Paragraph — only without JavaScript | Sketched on a California beach as the waves broke. | content/archive.json › [9].story |
| 45 | list › article .plate | Paragraph | A brave little dragon → | content/archive.json › [10].caption |
| 46 | list | List item | A brave little dragon → 2022 Page Yongcheoni, Bucheon University’s mascot, redesigned. | content/archive.json › [10].story + content/archive.json › [10].caption + content/site.json › scales[1].name + words in the template (site/src) |
| 47 | list › article .plate | Paragraph | Page | content/site.json › scales[1].name |
| 48 | list | Paragraph — only without JavaScript | Yongcheoni, Bucheon University’s mascot, redesigned. | content/archive.json › [10].story |
| 49 | list › article .plate | Paragraph | A blind of light → | content/archive.json › [11].caption |
| 50 | list | List item | A blind of light → 2021 Object SLIND lights the room, then disinfects it when you leave. | content/archive.json › [11].story + content/archive.json › [11].caption + content/site.json › scales[0].name + words in the template (site/src) |
| 51 | list › article .plate | Paragraph | Object | content/site.json › scales[0].name (the same words are also in content/site.json › scalesDrawing.ways[0].from) |
| 52 | list | Paragraph — only without JavaScript | SLIND lights the room, then disinfects it when you leave. | content/archive.json › [11].story |
| 53 | list › article .plate | Paragraph | Layered, a winning architecture pavilion → | content/archive.json › [12].caption |
| 54 | list | List item | Layered, a winning architecture pavilion → 2023 Space First in class at Temple, presented at a seminar. | content/archive.json › [12].story + content/archive.json › [12].caption + content/site.json › scales[3].name + words in the template (site/src) |
| 55 | list › article .plate | Paragraph | Space | content/site.json › scales[3].name (the same words are also in content/site.json › scalesDrawing.ways[1].to) |
| 56 | list | Paragraph — only without JavaScript | First in class at Temple, presented at a seminar. | content/archive.json › [12].story |
| 57 | list › article .plate | Paragraph | A Designer’s Anatomy → | content/archive.json › [13].caption |
| 58 | list | List item | A Designer’s Anatomy → 2024 Page My path to design: red for passion, blue for growth. | content/archive.json › [13].story + content/archive.json › [13].caption + content/site.json › scales[1].name + words in the template (site/src) |
| 59 | list › article .plate | Paragraph | Page | content/site.json › scales[1].name |
| 60 | list | Paragraph — only without JavaScript | My path to design: red for passion, blue for growth. | content/archive.json › [13].story |
| 61 | list › article .plate | Paragraph | Palette, artists connected → | content/archive.json › [14].caption |
| 62 | list | List item | Palette, artists connected → 2024 Screen An app for finding collaborators and creating together. See full project ↗ | content/archive.json › [14].story + content/archive.json › [14].caption + content/archive.json › [14].link.label + content/site.json › scales[2].name + words in the template (site/src) |
| 63 | list › article .plate | Paragraph | Screen | content/site.json › scales[2].name |
| 64 | list | Paragraph — only without JavaScript | An app for finding collaborators and creating together. | content/archive.json › [14].story |
| 65 | list | Paragraph — only without JavaScript | See full project ↗ | content/archive.json › [14].link.label |
| 66 | dialog .vw | Button | Close | site/src/components/archive/Viewer.astro:39 |
| 67 | dialog .vw | Button | ← Previous | site/src/components/archive/Viewer.astro:55 |
| 68 | dialog .vw | Button | Next → | site/src/components/archive/Viewer.astro:56 |

Heard, not seen: alt text, labels, tooltips, and text a script shows

| # | On | Kind | Text | Source |
|---|---|---|---|---|
| 1 | img in list › article .plate | Image alt text | A magpie on the tip of a bare persimmon branch, a black silhouette against a gray overcast sky, two persimmons blurred below; made with Midjourney | content/archive.json › [0].alt |
| 2 | img in list › article .plate | Image alt text | A close view of a robot meerkat sitting upright in profile, its head cut off by the top of the frame, a near-black silhouette against a light gray sky, the gears and links inside its body glowing coral, their light bleeding into the black, its tail running out of the frame on the right; made with Midjourney | content/archive.json › [1].alt |
| 3 | img in list › article .plate | Image alt text | A landscape photo of a sunlit field and a white car far off, seen from the shade of dark trees, printed whole on tracing paper, five sheets of it stacked neatly on a lightbox glowing white, their edges showing as fine gray lines round the top sheet, the prints underneath showing faintly through its white border | content/archive.json › [2].alt |
| 4 | img in list › article .plate | Image alt text | A figure in a pale blue hanbok with pink ruffles and long-stemmed roses, a tall black gat with a pink ruffled brim over the eyes, standing on a green lawn under a blue sky; made with Midjourney | content/archive.json › [3].alt |
| 5 | img in list › article .plate | Image alt text | A pad of purple, peach and yellow pastel marks, its pastels lying on it, on a sunlit sidewalk crossed by a fence's shadow, blue sneakers at the bottom | content/archive.json › [4].alt |
| 6 | img in list › article .plate | Image alt text | A photo of a waterfall falling under a stone footbridge in a green forest, printed on tracing paper, five sheets of it stacked neatly on a lightbox glowing white, their edges showing as fine gray lines round the top sheet, the prints underneath showing faintly through its white border | content/archive.json › [5].alt |
| 7 | img in list › article .plate | Image alt text | A self-checkout screen on a tablet set on top of a large black chrome ring, against a light gray backdrop: a welcome line, the items scanned (potato, yogurt) with their quantities and prices, coupons, taxes and fees, the total, and a red Pay Now button | content/archive.json › [6].alt |
| 8 | img in list › article .plate | Image alt text | A render of ROTA Copter, a small near-black delivery drone, its propellers spinning, blurred inside the gold rings that glow warm round them, with a smaller view of it above | content/archive.json › [7].alt |
| 9 | img in list › article .plate | Image alt text | Lulu Walk's orange start screen on a phone, lying on the ground by a dog's paws | content/archive.json › [8].alt |
| 10 | img in list › article .plate | Image alt text | A blue pencil drawing of the sea, a wave breaking and two seals on a rock, on a single flat sheet of drawing paper, held up against an overcast sea with waves breaking | content/archive.json › [9].alt |
| 11 | img in list › article .plate | Image alt text | Three charms of Yongcheoni, a round cream dragon character with orange patches, hanging from a large wire key ring with a screw lock, its top out of the frame, seen close in a studio on a sweep black above and white below, a cool blue-gray between, in a coarse grain: in front, leaning out to the left, the dragon flying on orange wings as a hard enamel charm, its colors glossy enamel between raised black-nickel lines, a raised, rounded black-nickel rim round it, the studio's light glaring across its head; behind it, hanging straight down, a nameplate of worn, scratched stainless steel, YONGCHEONI printed on it in glossy black, fat overlapping bubble letters made of cloud puffs, the steel cut round them; at the back, peeking out to the right of the nameplate, a plump round polished chrome cloud on a short chain of three chunky oval links | content/archive.json › [10].alt |
| 12 | img in list › article .plate | Image alt text | A dim blue bedroom at dawn: SLIND's lit white bars standing in the window, one more leaning on the wall beside it, misty hills through the glass, pale pink light falling across a rug in stripes, an unmade low bed with a knit throw, a side table with a mug and an open book; made with Midjourney | content/archive.json › [11].alt |
| 13 | img in list › article .plate | Image alt text | A model of a small open pavilion in wood veneer and paper on a paper base, its roof of curved slats, a slatted wall on the left lit warm orange from inside, benches and tables under the roof, a figure cut from card beside it for scale, on a black backdrop; image made with Midjourney from a photo of the model | content/archive.json › [12].alt |
| 14 | img in list › article .plate | Image alt text | A poster titled A Designer's Anatomy, in red, blue and pink, printed on tracing paper, five sheets of it stacked neatly on black, their edges just showing round the top sheet, the ones underneath upside down or face down, showing faintly through it | content/archive.json › [13].alt |
| 15 | img in list › article .plate | Image alt text | Palette's calendar, What's On? for October 2024 at Coco House, on a phone lying on a tufted brown leather sofa in a hard light from the upper right, the phone's shadow falling down to the left and the sofa's folds into black | content/archive.json › [14].alt |
| 16 | li in list | Shown by a script (data-caption) | Where I grew up | content/archive.json › [0].caption |
| 17 | li in list | Shown by a script (data-text) | Kkachiul, my hometown, is a village of magpies. | content/archive.json › [0].story |
| 18 | li in list | Shown by a script (data-note) (×2) | Made with Midjourney | content/archive.json › [0].credit + words in the template (site/src/pages/archive/index.astro:32) |
| 19 | article in list | Cursor label on hover (×15) | view | site/src/components/archive/Viewer.astro:62 |
| 20 | li in list | Shown by a script (data-caption) | Meerkat home camera | content/archive.json › [1].caption |
| 21 | li in list | Shown by a script (data-text) | Every joint worked out in Rhino and KeyShot. | content/archive.json › [1].story |
| 22 | li in list | Shown by a script (data-caption) | Light and shade | content/archive.json › [2].caption |
| 23 | li in list | Shown by a script (data-text) | Shot in a Philadelphia park, framed like a film still. | content/archive.json › [2].story |
| 24 | li in list | Shown by a script (data-caption) | Hanbok, restyled | content/archive.json › [3].caption |
| 25 | li in list | Shown by a script (data-text) | A hanbok with Western ruffles: fitting in, standing out. | content/archive.json › [3].story |
| 26 | li in list | Shown by a script (data-caption) | Philadelphia Sketchbook | content/archive.json › [4].caption |
| 27 | li in list | Shown by a script (data-text) | A wild lawn in pastel, from a class that sketched the city. | content/archive.json › [4].story |
| 28 | li in list | Shown by a script (data-caption) | Where water falls | content/archive.json › [5].caption |
| 29 | li in list | Shown by a script (data-text) | Multnomah Falls in the rain, on a solo trip. | content/archive.json › [5].story |
| 30 | li in list | Shown by a script (data-caption) | Self-checkout UX, rethought | content/archive.json › [6].caption |
| 31 | li in list | Shown by a script (data-text) | From research to redesign: calling staff for help, made simple. | content/archive.json › [6].story |
| 32 | li in list | Shown by a script (data-caption) | Delivery, in rotation | content/archive.json › [7].caption |
| 33 | li in list | Shown by a script (data-text) | ROTA Copter: a drone whose frame turns to keep parcels safe. | content/archive.json › [7].story |
| 34 | li in list | Shown by a script (data-caption) | Lulu Walk, out with the dog | content/archive.json › [8].caption |
| 35 | li in list | Shown by a script (data-text) | An app for dogs and the people who walk them. | content/archive.json › [8].story |
| 36 | li in list | Shown by a script (data-link-label) (×2) | See full project | content/archive.json › [8].link.label (the same words are also in content/archive.json › [14].link.label) |
| 37 | li in list | Shown by a script (data-caption) | Seals, in pencil | content/archive.json › [9].caption |
| 38 | li in list | Shown by a script (data-text) | Sketched on a California beach as the waves broke. | content/archive.json › [9].story |
| 39 | li in list | Shown by a script (data-caption) | A brave little dragon | content/archive.json › [10].caption |
| 40 | li in list | Shown by a script (data-text) | Yongcheoni, Bucheon University’s mascot, redesigned. | content/archive.json › [10].story |
| 41 | li in list | Shown by a script (data-caption) | A blind of light | content/archive.json › [11].caption |
| 42 | li in list | Shown by a script (data-text) | SLIND lights the room, then disinfects it when you leave. | content/archive.json › [11].story |
| 43 | li in list | Shown by a script (data-caption) | Layered, a winning architecture pavilion | content/archive.json › [12].caption |
| 44 | li in list | Shown by a script (data-text) | First in class at Temple, presented at a seminar. | content/archive.json › [12].story |
| 45 | li in list | Shown by a script (data-caption) | A Designer’s Anatomy | content/archive.json › [13].caption |
| 46 | li in list | Shown by a script (data-text) | My path to design: red for passion, blue for growth. | content/archive.json › [13].story |
| 47 | li in list | Shown by a script (data-caption) | Palette, artists connected | content/archive.json › [14].caption |
| 48 | li in list | Shown by a script (data-text) | An app for finding collaborators and creating together. | content/archive.json › [14].story |

## TypeLab case study — `/work/typelab/`

Tab and sharing (what a browser tab, a search result and a shared link show)

| Field | Text | Source |
|---|---|---|
| Browser tab title | TypeLab — Kyuri Park | content/site.json › name + content/projects.json › TypeLab › title |
| meta description | A font design tool in the browser: start from one of 22 typefaces, reshape the letters with sliders or point by point, and watch the whole font change as you go. | part of content/projects.json › TypeLab › intro |
| meta og:site_name | Kyuri Park | content/site.json › name |
| meta og:title | TypeLab — Kyuri Park | content/site.json › name + content/projects.json › TypeLab › title |
| meta og:description | A font design tool in the browser: start from one of 22 typefaces, reshape the letters with sliders or point by point, and watch the whole font change as you go. | part of content/projects.json › TypeLab › intro |
| meta og:image:alt | TypeLab on a desktop screen and on a phone, on black: DM Serif Display's h on its construction grid | content/projects.json › TypeLab › og.alt |
| meta twitter:title | TypeLab — Kyuri Park | content/site.json › name + content/projects.json › TypeLab › title |
| meta twitter:description | A font design tool in the browser: start from one of 22 typefaces, reshape the letters with sliders or point by point, and watch the whole font change as you go. | part of content/projects.json › TypeLab › intro |
| meta twitter:image:alt | TypeLab on a desktop screen and on a phone, on black: DM Serif Display's h on its construction grid | content/projects.json › TypeLab › og.alt |

On the page, in reading order

| # | Where | Element | Text | Source |
|---|---|---|---|---|
| 1 | article .cs ("TypeLab") | Paragraph | 001 Digital · Brand | site/src/lib/content.ts:10 |
| 2 | article .cs | Heading 1 | TypeLab | content/projects.json › TypeLab › title (the same words are also in content/site.json › scalesDrawing.key[0].rows[0].works[0]) |
| 3 | article .cs ("TypeLab") | Paragraph | Font design tool | content/projects.json › TypeLab › type (the same words are also in content/projects.json › TypeLab › oneLiner) |
| 4 | article .cs ("TypeLab") | Link | typelab.ink ↗ | content/projects.json › TypeLab › meta.link.label |
| 5 | article .cs ("TypeLab") | Button — hidden until a script shows it | Pause | site/src/components/work/Hero.astro:125 |
| 6 | article .cs ("TypeLab") › section .cs-glance | Heading 2 — screen readers only | At a glance | site/src/components/work/Glance.astro:26 |
| 7 | section .cs-glance ("At a glance") › list-facts | Term | Role | site/src/components/bespoke/TypeLab.astro:86 |
| 8 | section .cs-glance ("At a glance") › list-facts | Value | Design and build, with Claude Code | content/projects.json › TypeLab › roles[0] |
| 9 | section .cs-glance ("At a glance") › list-facts | Term | Team | site/src/components/work/Glance.astro:18 |
| 10 | section .cs-glance ("At a glance") › list-facts | Value | Personal project | content/projects.json › TypeLab › team (the same words are also in content/projects.json › Clack › team) |
| 11 | section .cs-glance ("At a glance") › list-facts | Term | Timeline | site/src/components/work/Glance.astro:19 |
| 12 | section .cs-glance ("At a glance") › list-facts | Value | 2026 | numbered or counted by the template |
| 13 | section .cs-glance ("At a glance") › list-facts | Term | Outcome | site/src/components/work/Glance.astro:22 |
| 14 | section .cs-glance ("At a glance") › list-facts | Value | Designed and built in one month with Claude Code. In testing, broken designs fell from 149 to 1. | content/projects.json › TypeLab › outcome |
| 15 | article .cs ("TypeLab") › section .section | Heading 2 | Don't edit numbers. Design letters. | content/projects.json › TypeLab › statement |
| 16 | article .cs ("TypeLab") › section .section ("Don't edit numbers. Design letters.") | Paragraph | A font design tool in the browser: start from one of 22 typefaces, reshape the letters with sliders or point by point, and watch the whole font change as you go. When it’s ready, export a real font you can install. | content/projects.json › TypeLab › intro |
| 17 | article .cs ("TypeLab") › section .section | Heading 2 | Try it | site/src/components/bespoke/TypeLab.astro:59 |
| 18 | article .cs ("TypeLab") › section .section ("Try it") | Field label | Construction lines | site/src/components/bespoke/TypeLab.astro:60 |
| 19 | article .cs ("TypeLab") › section .section ("Try it") | Paragraph | Ascender Cap height x-height Baseline Descender TypeLab | put together by the template from other fields |
| 20 | article .cs ("TypeLab") › section .section ("Try it") | Paragraph | Start from | site/src/components/bespoke/TypeLab.astro:88 |
| 21 | article .cs ("TypeLab") › section .section ("Try it") | Field label | Bodoni Moda | site/src/components/bespoke/typelab/faces.ts:74 |
| 22 | article .cs ("TypeLab") › section .section ("Try it") | Field label | Switzer | site/src/components/bespoke/typelab/faces.ts:119 |
| 23 | article .cs ("TypeLab") › section .section ("Try it") | Field label | Your word | site/src/components/bespoke/TypeLab.astro:98 |
| 24 | article .cs ("TypeLab") › section .section ("Try it") | Field label | Weight | site/src/components/bespoke/TypeLab.astro:33 |
| 25 | article .cs ("TypeLab") › section .section ("Try it") | Paragraph | Regular Black | site/src/components/bespoke/typelab/faces.ts:86 |
| 26 | article .cs ("TypeLab") › section .section ("Try it") | Text (span.sr-only) — screen readers only | to | put together by the template from other fields |
| 27 | article .cs ("TypeLab") › section .section ("Try it") | Field label | Contrast | site/src/components/bespoke/typelab/faces.ts:100 |
| 28 | article .cs ("TypeLab") › section .section ("Try it") | Paragraph | Low High | site/src/components/bespoke/typelab/faces.ts:105 |
| 29 | article .cs ("TypeLab") › section .section ("Try it") | Text (span.sr-only) — screen readers only | to | put together by the template from other fields |
| 30 | article .cs ("TypeLab") › section .section | Heading 2 | A closer look (6) | site/src/components/work/Cells.astro:140 |
| 31 | section .section ("A closer look (6)") › figure .plate | Paragraph | Start from 22 typefaces | content/projects.json › TypeLab › blocks[0].items[0].name |
| 32 | section .section ("A closer look (6)") › figure .plate | Caption | Start from 22 typefaces 1 / 6 | content/projects.json › TypeLab › blocks[0].items[0].name |
| 33 | section .section ("A closer look (6)") › figure .plate | Button — hidden until a script shows it | Pause | site/src/components/work/Hero.astro:125 |
| 34 | section .section ("A closer look (6)") › figure .plate | Paragraph | Reshape the grid | content/projects.json › TypeLab › blocks[0].items[1].name |
| 35 | section .section ("A closer look (6)") › figure .plate | Caption | Reshape the grid 2 / 6 | content/projects.json › TypeLab › blocks[0].items[1].name |
| 36 | section .section ("A closer look (6)") › figure .plate | Button — hidden until a script shows it | Pause | site/src/components/work/Hero.astro:125 |
| 37 | section .section ("A closer look (6)") › figure .plate | Paragraph | Edit points | content/projects.json › TypeLab › blocks[0].items[2].name |
| 38 | section .section ("A closer look (6)") › figure .plate | Caption | Edit points 3 / 6 | content/projects.json › TypeLab › blocks[0].items[2].name |
| 39 | section .section ("A closer look (6)") › figure .plate | Paragraph | Add effects | content/projects.json › TypeLab › blocks[0].items[3].name |
| 40 | section .section ("A closer look (6)") › figure .plate | Caption | Add effects 4 / 6 | content/projects.json › TypeLab › blocks[0].items[3].name |
| 41 | section .section ("A closer look (6)") › figure .plate | Button — hidden until a script shows it | Pause | site/src/components/work/Hero.astro:125 |
| 42 | section .section ("A closer look (6)") › figure .plate | Paragraph | Export .otf fonts | content/projects.json › TypeLab › blocks[0].items[4].name |
| 43 | section .section ("A closer look (6)") › figure .plate | Caption | Export .otf fonts 5 / 6 | content/projects.json › TypeLab › blocks[0].items[4].name |
| 44 | section .section ("A closer look (6)") › figure .plate | Paragraph | Save to My designs | content/projects.json › TypeLab › blocks[0].items[5].name |
| 45 | section .section ("A closer look (6)") › figure .plate | Caption | Save to My designs 6 / 6 | content/projects.json › TypeLab › blocks[0].items[5].name |
| 46 | article .cs ("TypeLab") › section .section | Heading 2 | Design decisions (3) | content/projects.json › TypeLab › blocks[1].items[0].label |
| 47 | section .section ("Design decisions (3)") › list-points | List item | 01 No blank page. The hardest part of starting a typeface is finding a coherent first direction, so you start from one of 22 finished typefaces. | content/projects.json › TypeLab › blocks[1].items[0].body[0] |
| 48 | section .section ("Design decisions (3)") › list-points | Heading 3 | No blank page. | part of content/projects.json › TypeLab › blocks[1].items[0].body[0] |
| 49 | section .section ("Design decisions (3)") › list-points | Paragraph | The hardest part of starting a typeface is finding a coherent first direction, so you start from one of 22 finished typefaces. | part of content/projects.json › TypeLab › blocks[1].items[0].body[0] |
| 50 | section .section ("Design decisions (3)") › list-points | List item | 02 Words, not numbers. Each control is named for what it changes, like Weight, Width or Slant, and one slider reshapes the whole alphabet at once. | content/projects.json › TypeLab › blocks[1].items[0].body[1] |
| 51 | section .section ("Design decisions (3)") › list-points | Heading 3 | Words, not numbers. | part of content/projects.json › TypeLab › blocks[1].items[0].body[1] |
| 52 | section .section ("Design decisions (3)") › list-points | Paragraph | Each control is named for what it changes, like Weight, Width or Slant, and one slider reshapes the whole alphabet at once. | part of content/projects.json › TypeLab › blocks[1].items[0].body[1] |
| 53 | section .section ("Design decisions (3)") › list-points | List item | 03 One grid for every letter. Drag a line or circle of a letter’s construction grid, and every letter built on it follows, so the font stays coherent. | content/projects.json › TypeLab › blocks[1].items[0].body[2] |
| 54 | section .section ("Design decisions (3)") › list-points | Heading 3 | One grid for every letter. | part of content/projects.json › TypeLab › blocks[1].items[0].body[2] |
| 55 | section .section ("Design decisions (3)") › list-points | Paragraph | Drag a line or circle of a letter’s construction grid, and every letter built on it follows, so the font stays coherent. | part of content/projects.json › TypeLab › blocks[1].items[0].body[2] |
| 56 | section .section › figure .plate | Button — hidden until a script shows it | Play 0:57 | site/src/scripts/bespoke/typelab/walk.ts:156 |
| 57 | section .section › figure .plate | Paragraph | One font from start to finish | content/projects.json › TypeLab › blocks[2].bar |
| 58 | article .cs ("TypeLab") › section .section | Heading 2 | Challenge | content/projects.json › TypeLab › blocks[3].items[0].label (the same words are also in content/projects.json › Clack › blocks[3].items[0].label) |
| 59 | article .cs ("TypeLab") › section .section ("Challenge") | Paragraph | When I had to design a typeface at Clayco, I researched first, then drew it letter by letter. I wanted an easier way to try out the font I had in mind and see how it looks, so I started TypeLab on my own. | content/projects.json › TypeLab › blocks[3].items[0].body |
| 60 | article .cs ("TypeLab") › section .section ("Challenge") | Heading 2 | Process | content/projects.json › TypeLab › blocks[3].items[1].label (the same words are also in content/projects.json › Clack › blocks[3].items[1].label) |
| 61 | article .cs ("TypeLab") › section .section ("Challenge") | Paragraph | I designed and built it in one month with Claude Code: almost 1,000 GitHub contributions. | content/projects.json › TypeLab › blocks[3].items[1].body[0] |
| 62 | article .cs ("TypeLab") › section .section ("Challenge") | Paragraph | Each test round tried 5,000 random mixes of settings, and broken designs went from 149 in the first round to 1 in the twelfth. | content/projects.json › TypeLab › blocks[3].items[1].body[1] |
| 63 | article .cs ("TypeLab") › section .section | Heading 2 | Next 002 / 005 | site/src/components/work/Next.astro:33 |
| 64 | article .cs ("TypeLab") › section .section ("Next 002 / 005") | Link | All work → | site/src/components/work/Next.astro:34 |
| 65 | section .section ("Next 002 / 005") › article .cs-next | Heading 3 | Light Life → | the works' titles (content/projects.json › each one's title), listed by the template |
| 66 | section .section ("Next 002 / 005") › article .cs-next ("Light Life→") | Paragraph | Sleep-rhythm lighting | content/projects.json › Light Life › oneLiner |
| 67 | section .section ("Next 002 / 005") › article .cs-next ("Light Life→") | Paragraph | Object · Digital 2023 – 2026 | content/site.json › scales[2].aboutName + content/site.json › scales[0].name + words in the template (site/src) |
| 68 | section .section ("Next 002 / 005") › article .cs-next ("Light Life→") | Button — hidden until a script shows it | Pause | site/src/components/work/Hero.astro:125 |

Heard, not seen: alt text, labels, tooltips, and text a script shows

| # | On | Kind | Text | Source |
|---|---|---|---|---|
| 1 | img in article .cs ("TypeLab") | Image alt text | TypeLab on a desktop screen, on a black stage: DM Serif Display's h on its construction grid, its x-height line dragged down and back up, every lowercase letter growing and shrinking with it | content/projects.json › TypeLab › hero.alt |
| 2 | div in article .cs ("TypeLab") › section .section ("Try it") | Screen-reader label | The specimen's settings | site/src/components/bespoke/TypeLab.astro:86 |
| 3 | img in section .section ("A closer look (6)") › figure .plate | Image alt text | Start from 22 original typefaces. TypeLab's whole window: the serif starting styles, each card setting Design everything in its own letters, Didone picked | content/projects.json › TypeLab › blocks[0].items[0].alt |
| 4 | img in section .section ("A closer look (6)") › figure .plate | Image alt text | Redraw any letter on its construction grid. On a phone, DM Serif Display's o on its construction grid, the oval of its outer curve held by a finger and resized, from 100% out to 112% and in to 88%, the o growing and shrinking with it, in the row of letters too | content/projects.json › TypeLab › blocks[0].items[1].alt |
| 5 | img in section .section ("A closer look (6)") › figure .plate | Image alt text | Edit points in one letter or all. TypeLab's whole window: Didone's Q in Points with Only Q on, the point at the top of its bowl dragged up, the bowl rising to a peak, and back down | content/projects.json › TypeLab › blocks[0].items[2].alt |
| 6 | img in section .section ("A closer look (6)") › figure .plate | Image alt text | Add effects like halftone and pixels. On a phone, the sample Amibes Display in Wood Type, its fill set to Pixels | content/projects.json › TypeLab › blocks[0].items[3].alt |
| 7 | img in section .section ("A closer look (6)") › figure .plate | Image alt text | Export real .otf fonts. TypeLab's whole window: Amibes Display's Export window, its name over its styles, Light, Regular, Italic and Bold picked beside SemiBold, then Download 5 fonts pressed | content/projects.json › TypeLab › blocks[0].items[4].alt |
| 8 | img in section .section ("A closer look (6)") › figure .plate | Image alt text | Keep your fonts in one library. On a phone, My designs with twelve saved fonts as cards, Ink Trap Display and Extended at the top | content/projects.json › TypeLab › blocks[0].items[5].alt |
| 9 | img in section .section › figure .plate | Image alt text (×2) | (empty: decorative) | decorative on purpose |
| 10 | video in section .section › figure .plate | Screen-reader label | A one-minute screen recording: one font made in TypeLab, from picking a starting style to installing it on a laptop | content/projects.json › TypeLab › blocks[2].alt |
| 11 | img in section .section ("Next 002 / 005") › article .cs-next ("Light Life→") | Image alt text | The Light Life lamp, lit, against a pale sky | content/projects.json › Light Life › plate.alt |
| 12 | div in section .section › figure .plate | Cursor label on hover | play | site/src/components/bespoke/TypeLab.astro:48 |
| 13 | article in article .cs ("TypeLab") › section .section ("Next 002 / 005") | Cursor label on hover | view | site/src/components/work/Hero.astro:41 |

## Light Life case study — `/work/light-life/`

Tab and sharing (what a browser tab, a search result and a shared link show)

| Field | Text | Source |
|---|---|---|
| Browser tab title | Light Life — Kyuri Park | content/projects.json › Light Life › title + content/site.json › name |
| meta description | Many people struggle to wake up or wind down due to seasonal changes, jet lag, or limited daylight exposure. | part of content/projects.json › Light Life › intro |
| meta og:site_name | Kyuri Park | content/site.json › name |
| meta og:title | Light Life — Kyuri Park | content/projects.json › Light Life › title + content/site.json › name |
| meta og:description | Many people struggle to wake up or wind down due to seasonal changes, jet lag, or limited daylight exposure. | part of content/projects.json › Light Life › intro |
| meta og:image:alt | The Light Life lamp, lit, against a pale sky | content/projects.json › Light Life › plate.alt |
| meta twitter:title | Light Life — Kyuri Park | content/projects.json › Light Life › title + content/site.json › name |
| meta twitter:description | Many people struggle to wake up or wind down due to seasonal changes, jet lag, or limited daylight exposure. | part of content/projects.json › Light Life › intro |
| meta twitter:image:alt | The Light Life lamp, lit, against a pale sky | content/projects.json › Light Life › plate.alt |

On the page, in reading order

| # | Where | Element | Text | Source |
|---|---|---|---|---|
| 1 | article .cs ("Light Life") | Paragraph | 002 Object · Digital | content/site.json › scales[2].aboutName + content/site.json › scales[0].name + words in the template (site/src) |
| 2 | article .cs | Heading 1 | Light Life | content/projects.json › Light Life › title (the same words are also in content/site.json › scalesDrawing.key[0].rows[2].works[0]) |
| 3 | article .cs ("Light Life") | Paragraph | Sleep-rhythm lighting | content/projects.json › Light Life › oneLiner |
| 4 | article .cs ("Light Life") | Button — hidden until a script shows it | Pause | site/src/components/work/Hero.astro:125 |
| 5 | article .cs ("Light Life") › section .cs-glance | Heading 2 — screen readers only | At a glance | site/src/components/work/Glance.astro:26 |
| 6 | section .cs-glance ("At a glance") › list-facts | Term | Role | site/src/components/work/Glance.astro:17 |
| 7 | section .cs-glance ("At a glance") › list-facts | Value | Product design | content/projects.json › Light Life › roles[0] |
| 8 | section .cs-glance ("At a glance") › list-facts | Value | Art direction | content/projects.json › Light Life › roles[1] |
| 9 | section .cs-glance ("At a glance") › list-facts | Value | App design | content/projects.json › Light Life › roles[2] |
| 10 | section .cs-glance ("At a glance") › list-facts | Term | Team | site/src/components/work/Glance.astro:18 |
| 11 | section .cs-glance ("At a glance") › list-facts | Value | Kyuri Park, CDO | content/projects.json › Light Life › team[0] |
| 12 | section .cs-glance ("At a glance") › list-facts | Value | Allison Chu, CEO | content/projects.json › Light Life › team[1] |
| 13 | section .cs-glance ("At a glance") › list-facts | Value | Jun Ho Hong, COO | content/projects.json › Light Life › team[2] |
| 14 | section .cs-glance ("At a glance") › list-facts | Term | Timeline | site/src/components/work/Glance.astro:19 |
| 15 | section .cs-glance ("At a glance") › list-facts | Value | 2023 to 2026 | content/projects.json › Light Life › timeline |
| 16 | section .cs-glance ("At a glance") › list-facts | Term | Type | site/src/components/work/Aside.astro:5 |
| 17 | section .cs-glance ("At a glance") › list-facts | Value | Lamp and app | content/projects.json › Light Life › type |
| 18 | section .cs-glance ("At a glance") › list-facts | Term | Outcome | site/src/components/work/Glance.astro:22 |
| 19 | section .cs-glance ("At a glance") › list-facts | Value | Won a business competition at Temple University in 2023, then shown at Sejong University's graduation show in 2024. | content/projects.json › Light Life › outcome |
| 20 | article .cs ("Light Life") › section .section | Heading 2 | Lighting designed to restore natural sleep rhythms. | content/projects.json › Light Life › statement |
| 21 | article .cs ("Light Life") › section .section ("Lighting designed to restore natural sleep rhyth") | Paragraph | Many people struggle to wake up or wind down due to seasonal changes, jet lag, or limited daylight exposure. Light Life addresses this by recreating the rhythm of sunlight indoors. | content/projects.json › Light Life › intro |
| 22 | article .cs ("Light Life") › section .section | Heading 2 | A day of light | site/src/components/bespoke/LightLife.astro:91 |
| 23 | article .cs ("Light Life") › section .section ("A day of light") | Text (span) | 6:00 AM – 11:00 PM | put together by the template from other fields |
| 24 | article .cs ("Light Life") › section .section ("A day of light") | Paragraph | Drag the sun across a day. The lamp and its app follow. | site/src/components/bespoke/LightLife.astro:98 |
| 25 | article .cs ("Light Life") › section .section ("A day of light") | Paragraph | 12:00 PM | put together by the template from other fields |
| 26 | article .cs ("Light Life") › section .section ("A day of light") | Text in a drawing | 6 | numbered or counted by the template |
| 27 | article .cs ("Light Life") › section .section ("A day of light") | Text in a drawing | 9 | numbered or counted by the template |
| 28 | article .cs ("Light Life") › section .section ("A day of light") | Text in a drawing | 12 | numbered or counted by the template |
| 29 | article .cs ("Light Life") › section .section ("A day of light") | Text in a drawing | 3 | numbered or counted by the template |
| 30 | article .cs ("Light Life") › section .section ("A day of light") | Text in a drawing | 6 | numbered or counted by the template |
| 31 | article .cs ("Light Life") › section .section ("A day of light") | Text in a drawing | 9 | numbered or counted by the template |
| 32 | article .cs ("Light Life") › section .section ("A day of light") | Text in a drawing | 11 | numbered or counted by the template |
| 33 | article .cs ("Light Life") › section .section ("A day of light") | Paragraph | The app, playing a day | content/projects.json › Light Life › blocks[2].bar |
| 34 | article .cs ("Light Life") › section .section ("A day of light") | Button — hidden until a script shows it | Load the prototype | site/src/components/bespoke/LightLife.astro:166 |
| 35 | article .cs ("Light Life") › section .section | Heading 2 | How it grew | site/src/components/work/Milestones.astro:30 |
| 36 | article .cs ("Light Life") › section .section ("How it grew") | Text (span) | Object → Screen | content/projects.json › Light Life › scale |
| 37 | section .section ("How it grew") › list-miles | List item | 2023 Lamp · business competition win, Temple University | content/projects.json › Light Life › milestones[0].note + words in the template (site/src) |
| 38 | section .section ("How it grew") › list-miles | Paragraph | Lamp · business competition win, Temple University | content/projects.json › Light Life › milestones[0].note |
| 39 | section .section ("How it grew") › list-miles | List item | 2024 Lamp and website redesign · graduation show, Sejong University | content/projects.json › Light Life › milestones[1].note + words in the template (site/src) |
| 40 | section .section ("How it grew") › list-miles | Paragraph | Lamp and website redesign · graduation show, Sejong University | content/projects.json › Light Life › milestones[1].note |
| 41 | section .section ("How it grew") › list-miles | List item | 2026 App rebuilt | content/projects.json › Light Life › milestones[2].note + words in the template (site/src) |
| 42 | section .section ("How it grew") › list-miles | Paragraph | App rebuilt | content/projects.json › Light Life › milestones[2].note |
| 43 | article .cs ("Light Life") › section .section | Heading 2 | A closer look (6) | site/src/components/work/Cells.astro:140 |
| 44 | section .section ("A closer look (6)") › figure .plate | Paragraph | 2024 · The lamp, in three of its lights | content/projects.json › Light Life › blocks[0].items[0].name |
| 45 | section .section ("A closer look (6)") › figure .plate | Caption | 2024 · The lamp, in three of its lights 1 / 6 | content/projects.json › Light Life › blocks[0].items[0].name |
| 46 | section .section ("A closer look (6)") › figure .plate | Paragraph | 2026 · Routines: a work day at home | content/projects.json › Light Life › blocks[0].items[1].name |
| 47 | section .section ("A closer look (6)") › figure .plate | Caption | 2026 · Routines: a work day at home 2 / 6 | content/projects.json › Light Life › blocks[0].items[1].name |
| 48 | section .section ("A closer look (6)") › figure .plate | Paragraph | 2024 · The lamp, for the graduation show | content/projects.json › Light Life › blocks[0].items[2].name |
| 49 | section .section ("A closer look (6)") › figure .plate | Caption | 2024 · The lamp, for the graduation show 3 / 6 | content/projects.json › Light Life › blocks[0].items[2].name |
| 50 | section .section ("A closer look (6)") › figure .plate | Paragraph | 2026 · Sunlight health: light goals and sleep | content/projects.json › Light Life › blocks[0].items[3].name |
| 51 | section .section ("A closer look (6)") › figure .plate | Caption | 2026 · Sunlight health: light goals and sleep 4 / 6 | content/projects.json › Light Life › blocks[0].items[3].name |
| 52 | section .section ("A closer look (6)") › figure .plate | Paragraph | 2024 · Stack the suns to expand the light | content/projects.json › Light Life › blocks[0].items[4].name |
| 53 | section .section ("A closer look (6)") › figure .plate | Caption | 2024 · Stack the suns to expand the light 5 / 6 | content/projects.json › Light Life › blocks[0].items[4].name |
| 54 | section .section ("A closer look (6)") › figure .plate | Paragraph | 2026 · Your own light, from a place and a time | content/projects.json › Light Life › blocks[0].items[5].name |
| 55 | section .section ("A closer look (6)") › figure .plate | Caption | 2026 · Your own light, from a place and a time 6 / 6 | content/projects.json › Light Life › blocks[0].items[5].name |
| 56 | article .cs ("Light Life") › section .section | Heading 2 | Who it's for | content/projects.json › Light Life › blocks[1].items[0].label |
| 57 | article .cs ("Light Life") › section .section ("Who it's for") | Paragraph | People aged 18 to 35, patients, and parents. | content/projects.json › Light Life › blocks[1].items[0].body |
| 58 | article .cs ("Light Life") › section .section ("Who it's for") | Heading 2 | The lamp | content/projects.json › Light Life › blocks[1].items[1].label |
| 59 | article .cs ("Light Life") › section .section ("Who it's for") | Paragraph | Link it to your time zone, flip it to stack the suns and expand the light, and rotate it to color your space. | content/projects.json › Light Life › blocks[1].items[1].body |
| 60 | article .cs ("Light Life") › section .section ("Who it's for") | Heading 2 | The app | content/projects.json › Light Life › blocks[1].items[2].label |
| 61 | article .cs ("Light Life") › section .section ("Who it's for") | Paragraph | Tell it your day and your city, and it suggests the light you need. | content/projects.json › Light Life › blocks[1].items[2].body[0] |
| 62 | article .cs ("Light Life") › section .section ("Who it's for") | Paragraph | The lamp's sunlight faces you, so you get the daylight your body needs, even indoors. | content/projects.json › Light Life › blocks[1].items[2].body[1] |
| 63 | article .cs ("Light Life") › section .section ("Who it's for") | Paragraph | Its color light turns toward any wall, bringing color and life into your room, whatever the weather or the hour. | content/projects.json › Light Life › blocks[1].items[2].body[2] |
| 64 | article .cs ("Light Life") › section .section | Heading 2 | Challenge | content/projects.json › Light Life › blocks[3].items[0].label (the same words are also in content/projects.json › TypeLab › blocks[3].items[0].label) |
| 65 | article .cs ("Light Life") › section .section ("Challenge") | Paragraph | Light Life started in 2023 as a team of three entering a business competition at Temple University. We won with a lamp that brings the rhythm of sunlight indoors and a tablet app to control it. The challenge was to take it past the pitch: a lamp and an app that someone could understand and use on their own. | content/projects.json › Light Life › blocks[3].items[0].body |
| 66 | article .cs ("Light Life") › section .section ("Challenge") | Heading 2 | Process | content/projects.json › Light Life › blocks[3].items[1].label (the same words are also in content/projects.json › TypeLab › blocks[3].items[1].label) |
| 67 | article .cs ("Light Life") › section .section ("Challenge") | Paragraph | As the team's CDO, I led the design of the lamp and its app. | content/projects.json › Light Life › blocks[3].items[1].body[0] |
| 68 | article .cs ("Light Life") › section .section ("Challenge") | Paragraph | In 2024, I redesigned the lamp and its website for my graduation show at Sejong University. | content/projects.json › Light Life › blocks[3].items[1].body[1] |
| 69 | article .cs ("Light Life") › section .section ("Challenge") | Paragraph | In 2026, I redesigned the app for the phone: one screen that shows the light you need now and plays your day, drawn in the lamp's own shape, and the tablet's routines, sunlight health and custom lights redrawn in the same system. | content/projects.json › Light Life › blocks[3].items[1].body[2] |
| 70 | article .cs ("Light Life") › section .section ("Challenge") | Paragraph | From an object to a screen, it has grown the way I have. | content/projects.json › Light Life › blocks[3].items[1].body[3] (the same words are also in content/site.json › qaPoster.lightLife.quote[0..1]) |
| 71 | article .cs ("Light Life") › section .section | Heading 2 | Next 003 / 005 | site/src/components/work/Next.astro:33 |
| 72 | article .cs ("Light Life") › section .section ("Next 003 / 005") | Link | All work → | site/src/components/work/Next.astro:34 |
| 73 | section .section ("Next 003 / 005") › article .cs-next | Heading 3 | Clack → | the works' titles (content/projects.json › each one's title), listed by the template |
| 74 | section .section ("Next 003 / 005") › article .cs-next ("Clack→") | Paragraph | While AI works | content/projects.json › Clack › oneLiner |
| 75 | section .section ("Next 003 / 005") › article .cs-next ("Clack→") | Paragraph | Digital 2026 | content/site.json › scales[2].aboutName + words in the template (site/src) |
| 76 | section .section ("Next 003 / 005") › article .cs-next ("Clack→") | Button — hidden until a script shows it | Pause | site/src/components/work/Hero.astro:125 |

Heard, not seen: alt text, labels, tooltips, and text a script shows

| # | On | Kind | Text | Source |
|---|---|---|---|---|
| 1 | img in article .cs ("Light Life") | Image alt text | The Light Life lamp in a blue sky over its own shadow: its light goes out, its head turns up and back, its base flashes, its color comes in, and it lights again | content/projects.json › Light Life › hero.alt |
| 2 | img in article .cs ("Light Life") › section .section ("A day of light") | Image alt text | The Light Life lamp, lit as the app beside it sets it | content/projects.json › Light Life › blocks[2].lampTitle |
| 3 | img in article .cs ("Light Life") › section .section ("A day of light") | Image alt text | Light Life app prototype | content/projects.json › Light Life › blocks[2].title |
| 4 | div in article .cs ("Light Life") › section .section ("A day of light") | Screen-reader label | Time of day | site/src/components/bespoke/LightLife.astro:128 |
| 5 | img in section .section ("A closer look (6)") › figure .plate | Image alt text | Three Light Life lamps side by side: a white light over a yellow base, a white light over a blue base, and one with its head tipped back over an orange base | content/projects.json › Light Life › blocks[0].items[0].alt |
| 6 | img in section .section ("A closer look (6)") › figure .plate | Image alt text | The Light Life app on a phone on black: the routine Work days at home, Monday to Wednesday, the day from 7:00 AM to 11:00 PM drawn down the screen as close bars of its light, gray for the sunlight and the scene's color after it, each scene named where it begins: Harbor morning, Leaf light, Honey hour, Pink dusk and Deep sleep | content/projects.json › Light Life › blocks[0].items[1].alt |
| 7 | img in section .section ("A closer look (6)") › figure .plate | Image alt text | The 2024 Light Life lamp from the side: a brushed-silver rounded-square head round a white light, over a ribbed base glowing yellow | content/projects.json › Light Life › blocks[0].items[2].alt |
| 8 | img in section .section ("A closer look (6)") › figure .plate | Image alt text | The Light Life app on a phone on black: Sunlight health for Sep 23 to 30, a daily light goal of 82, up 40%, over the day's light as close bars to 6:12 PM, a weekly light goal of 75, 7h 39m in bed, and the tip that strong light before bedtime can disrupt your sleep | content/projects.json › Light Life › blocks[0].items[3].alt |
| 9 | img in section .section ("A closer look (6)") › figure .plate | Image alt text | Two Light Life lamps, one stacked on the other, one lit white and yellow, the other pale blue | content/projects.json › Light Life › blocks[0].items[4].alt |
| 10 | img in section .section ("A closer look (6)") › figure .plate | Image alt text | The Light Life app on a phone on black: Holiday in Hawaii, a light made from a sentence, the light of a sunny June afternoon in Honolulu from 2:05 to 8:05 PM, and the lamp it makes, its head at 6,000 lux and its base in Golden hour | content/projects.json › Light Life › blocks[0].items[5].alt |
| 11 | img in section .section ("Next 003 / 005") › article .cs-next ("Clack→") | Image alt text | Clack on a laptop, on black | content/projects.json › Clack › plate.alt |
| 12 | div in article .cs ("Light Life") › section .section ("A day of light") | Shown by a script (data-ll-title) | The Light Life lamp, lit as the app beside it sets it | content/projects.json › Light Life › blocks[2].lampTitle |
| 13 | div in article .cs ("Light Life") › section .section ("A day of light") | Shown by a script (data-ll-title) | Light Life app prototype | content/projects.json › Light Life › blocks[2].title |
| 14 | p in article .cs ("Light Life") › section .section ("A day of light") | Shown by a script (data-failed) | The prototype did not load. | site/src/components/bespoke/LightLife.astro:163 |
| 15 | button in article .cs ("Light Life") › section .section ("A day of light") | Shown by a script (data-wait) | Loading… | site/src/components/bespoke/Clack.astro:111 |
| 16 | article in article .cs ("Light Life") › section .section ("Next 003 / 005") | Cursor label on hover | view | site/src/components/work/Hero.astro:41 |

## Clack case study — `/work/clack/`

Tab and sharing (what a browser tab, a search result and a shared link show)

| Field | Text | Source |
|---|---|---|
| Browser tab title | Clack — Kyuri Park | content/site.json › name + content/projects.json › Clack › title |
| meta description | While an AI writes an answer, it's easy to drift off to another tab and lose your focus. | part of content/projects.json › Clack › intro |
| meta og:site_name | Kyuri Park | content/site.json › name |
| meta og:title | Clack — Kyuri Park | content/site.json › name + content/projects.json › Clack › title |
| meta og:description | While an AI writes an answer, it's easy to drift off to another tab and lose your focus. | part of content/projects.json › Clack › intro |
| meta og:image:alt | Clack on a laptop, on black | content/projects.json › Clack › plate.alt |
| meta twitter:title | Clack — Kyuri Park | content/site.json › name + content/projects.json › Clack › title |
| meta twitter:description | While an AI writes an answer, it's easy to drift off to another tab and lose your focus. | part of content/projects.json › Clack › intro |
| meta twitter:image:alt | Clack on a laptop, on black | content/projects.json › Clack › plate.alt |

On the page, in reading order

| # | Where | Element | Text | Source |
|---|---|---|---|---|
| 1 | article .cs ("Clack") | Paragraph | 003 Digital | content/site.json › scales[2].aboutName + words in the template (site/src/scripts/about/story.ts:317) |
| 2 | article .cs | Heading 1 | Clack | content/projects.json › Clack › title (the same words are also in content/site.json › scalesDrawing.key[0].rows[0].works[1]) |
| 3 | article .cs ("Clack") | Paragraph | While AI works | content/projects.json › Clack › oneLiner |
| 4 | article .cs ("Clack") | Link | kyuripark9.github.io/Keyboard ↗ | content/projects.json › Clack › meta.link.label |
| 5 | article .cs ("Clack") | Button — hidden until a script shows it | Pause | site/src/components/work/Hero.astro:125 |
| 6 | article .cs ("Clack") › section .cs-glance | Heading 2 — screen readers only | At a glance | site/src/components/work/Glance.astro:26 |
| 7 | section .cs-glance ("At a glance") › list-facts | Term | Role | site/src/components/bespoke/Clack.astro:108 |
| 8 | section .cs-glance ("At a glance") › list-facts | Value | Concept | content/projects.json › Clack › roles[0] |
| 9 | section .cs-glance ("At a glance") › list-facts | Value | Interaction design | content/projects.json › Clack › roles[1] |
| 10 | section .cs-glance ("At a glance") › list-facts | Value | Visual design | content/projects.json › Clack › roles[2] |
| 11 | section .cs-glance ("At a glance") › list-facts | Value | Sound design | content/projects.json › Clack › roles[3] |
| 12 | section .cs-glance ("At a glance") › list-facts | Term | Team | site/src/components/work/Glance.astro:18 |
| 13 | section .cs-glance ("At a glance") › list-facts | Value | Personal project | content/projects.json › Clack › team (the same words are also in content/projects.json › TypeLab › team) |
| 14 | section .cs-glance ("At a glance") › list-facts | Term | Timeline | site/src/components/work/Glance.astro:19 |
| 15 | section .cs-glance ("At a glance") › list-facts | Value | 2026 | numbered or counted by the template |
| 16 | section .cs-glance ("At a glance") › list-facts | Term | Type | site/src/components/bespoke/Clack.astro:34 |
| 17 | section .cs-glance ("At a glance") › list-facts | Value | Browser extension | content/projects.json › Clack › type |
| 18 | section .cs-glance ("At a glance") › list-facts | Term | Outcome | site/src/components/work/Glance.astro:22 |
| 19 | section .cs-glance ("At a glance") › list-facts | Value | On the Chrome Web Store since November 2026. | content/projects.json › Clack › outcome |
| 20 | article .cs ("Clack") › section .section | Heading 2 | Back to work the moment your agent is done. | content/projects.json › Clack › statement |
| 21 | article .cs ("Clack") › section .section ("Back to work the moment your agent is done.") | Paragraph | While an AI writes an answer, it's easy to drift off to another tab and lose your focus. Clack holds you beside the chat, in the browser's side panel, with sound and touch: every move of your cursor clicks, pops or squishes. The moment the answer is ready, the picture fades to gray and the sound stops, so you go straight back to work. | content/projects.json › Clack › intro |
| 22 | article .cs ("Clack") › section .section | Heading 2 | The idea in ten seconds | site/src/components/bespoke/Clack.astro:80 |
| 23 | article .cs ("Clack") › section .section ("The idea in ten seconds") | Paragraph | While AI writes, you play. When AI is done, it turns gray and lets you go. | content/projects.json › Clack › blocks[0].items[2].name + content/projects.json › Clack › blocks[0].items[0].name |
| 24 | article .cs ("Clack") › section .section ("The idea in ten seconds") | Button — hidden until a script shows it | Play | site/src/components/bespoke/Clack.astro:50 |
| 25 | article .cs ("Clack") › section .section ("The idea in ten seconds") | Paragraph — hidden until a script shows it | With sound. | site/src/components/bespoke/Clack.astro:110 |
| 26 | article .cs ("Clack") › section .section ("The idea in ten seconds") | Button — hidden until a script shows it | Mute | site/src/components/bespoke/Clack.astro:84 |
| 27 | article .cs ("Clack") › section .section ("The idea in ten seconds") | Button — hidden until a script shows it | Stop | site/src/components/bespoke/Clack.astro:118 |
| 28 | article .cs ("Clack") › section .section ("The idea in ten seconds") | Button — hidden until a script shows it | Play again | site/src/components/bespoke/Clack.astro:119 |
| 29 | article .cs ("Clack") › section .section ("The idea in ten seconds") | Paragraph | Move your cursor across it, or type. Esc stops. It lets go, even if you keep playing. | site/src/components/bespoke/Clack.astro:125 |
| 30 | article .cs ("Clack") › section .section | Heading 2 | A closer look (6) | site/src/components/work/Cells.astro:140 |
| 31 | section .section ("A closer look (6)") › figure .plate | Paragraph | While AI writes, you play | content/projects.json › Clack › blocks[0].items[0].name |
| 32 | section .section ("A closer look (6)") › figure .plate | Caption | While AI writes, you play 1 / 6 | content/projects.json › Clack › blocks[0].items[0].name |
| 33 | section .section ("A closer look (6)") › figure .plate | Button — hidden until a script shows it | Pause | site/src/components/work/Hero.astro:125 |
| 34 | section .section ("A closer look (6)") › figure .plate | Paragraph | Clack opens in the side panel, beside the chat | content/projects.json › Clack › blocks[0].items[1].name |
| 35 | section .section ("A closer look (6)") › figure .plate | Caption | Clack opens in the side panel, beside the chat 2 / 6 | content/projects.json › Clack › blocks[0].items[1].name |
| 36 | section .section ("A closer look (6)") › figure .plate | Paragraph | When AI is done, it turns gray and lets you go | content/projects.json › Clack › blocks[0].items[2].name |
| 37 | section .section ("A closer look (6)") › figure .plate | Caption | When AI is done, it turns gray and lets you go 3 / 6 | content/projects.json › Clack › blocks[0].items[2].name |
| 38 | section .section ("A closer look (6)") › figure .plate | Button — hidden until a script shows it | Pause | site/src/components/work/Hero.astro:125 |
| 39 | section .section ("A closer look (6)") › figure .plate | Paragraph | At first a Mac app, in the menu bar beside Claude Code | content/projects.json › Clack › blocks[0].items[3].name |
| 40 | section .section ("A closer look (6)") › figure .plate | Caption | At first a Mac app, in the menu bar beside Claude Code 4 / 6 | content/projects.json › Clack › blocks[0].items[3].name |
| 41 | section .section ("A closer look (6)") › figure .plate | Paragraph | Back at work, it shows how fast you went | content/projects.json › Clack › blocks[0].items[4].name |
| 42 | section .section ("A closer look (6)") › figure .plate | Caption | Back at work, it shows how fast you went 5 / 6 | content/projects.json › Clack › blocks[0].items[4].name |
| 43 | section .section ("A closer look (6)") › figure .plate | Button — hidden until a script shows it | Pause | site/src/components/work/Hero.astro:125 |
| 44 | section .section ("A closer look (6)") › figure .plate | Paragraph | Ten materials, each with its own sound and picture | content/projects.json › Clack › blocks[0].items[5].name |
| 45 | section .section ("A closer look (6)") › figure .plate | Caption | Ten materials, each with its own sound and picture 6 / 6 | content/projects.json › Clack › blocks[0].items[5].name |
| 46 | article .cs ("Clack") › section .section | Heading 2 | Design decisions (4) | content/projects.json › Clack › blocks[1].items[0].label |
| 47 | section .section ("Design decisions (4)") › list-points | List item | 01 Sound and touch hold your focus. Every move clicks, pops or squishes and draws its own picture, like a material under your hand, so your hands and ears have something to do and your focus stays put instead of drifting off. | content/projects.json › Clack › blocks[1].items[0].body[0] |
| 48 | section .section ("Design decisions (4)") › list-points | Heading 3 | Sound and touch hold your focus. | part of content/projects.json › Clack › blocks[1].items[0].body[0] |
| 49 | section .section ("Design decisions (4)") › list-points | Paragraph | Every move clicks, pops or squishes and draws its own picture, like a material under your hand, so your hands and ears have something to do and your focus stays put instead of drifting off. | part of content/projects.json › Clack › blocks[1].items[0].body[0] |
| 50 | section .section ("Design decisions (4)") › list-points | List item | 02 Beside the chat, not in another tab. Clack sits in the browser's side panel next to claude.ai or ChatGPT and watches only the chat's stop button, so it knows the moment an answer starts and ends, without reading a word of it. | content/projects.json › Clack › blocks[1].items[0].body[1] |
| 51 | section .section ("Design decisions (4)") › list-points | Heading 3 | Beside the chat, not in another tab. | part of content/projects.json › Clack › blocks[1].items[0].body[1] |
| 52 | section .section ("Design decisions (4)") › list-points | Paragraph | Clack sits in the browser's side panel next to claude.ai or ChatGPT and watches only the chat's stop button, so it knows the moment an answer starts and ends, without reading a word of it. | part of content/projects.json › Clack › blocks[1].items[0].body[1] |
| 53 | section .section ("Design decisions (4)") › list-points | List item | 03 It lets go, even if you keep playing. When the answer is ready, the picture fades to gray and the sound stops on a clock, not on your strokes, so playing on can't hold you there. | content/projects.json › Clack › blocks[1].items[0].body[2] |
| 54 | section .section ("Design decisions (4)") › list-points | Heading 3 | It lets go, even if you keep playing. | part of content/projects.json › Clack › blocks[1].items[0].body[2] |
| 55 | section .section ("Design decisions (4)") › list-points | Paragraph | When the answer is ready, the picture fades to gray and the sound stops on a clock, not on your strokes, so playing on can't hold you there. | part of content/projects.json › Clack › blocks[1].items[0].body[2] |
| 56 | section .section ("Design decisions (4)") › list-points | List item | 04 Nothing to win. No goals, no score and no streak, so nothing keeps you there. The only numbers are a quiet count of your clacks and how fast you went back. | content/projects.json › Clack › blocks[1].items[0].body[3] |
| 57 | section .section ("Design decisions (4)") › list-points | Heading 3 | Nothing to win. | part of content/projects.json › Clack › blocks[1].items[0].body[3] |
| 58 | section .section ("Design decisions (4)") › list-points | Paragraph | No goals, no score and no streak, so nothing keeps you there. The only numbers are a quiet count of your clacks and how fast you went back. | part of content/projects.json › Clack › blocks[1].items[0].body[3] |
| 59 | section .section › figure .plate | Button — hidden until a script shows it | Pause | site/src/components/work/Hero.astro:125 |
| 60 | section .section › figure .plate | Paragraph | One wait, from question to answer | content/projects.json › Clack › blocks[2].bar |
| 61 | section .section › figure .plate | Caption | One wait, from question to answer Loop | content/projects.json › Clack › blocks[2].bar + words in the template (site/src/components/work/Film.astro:21) |
| 62 | article .cs ("Clack") › section .section | Heading 2 | Challenge | content/projects.json › Clack › blocks[3].items[0].label (the same words are also in content/projects.json › TypeLab › blocks[3].items[0].label) |
| 63 | article .cs ("Clack") › section .section ("Challenge") | Paragraph | While an AI writes an answer, all you can do is wait. It's easy to fill that wait by scrolling, and by the time you come back, your focus is somewhere else and the answer has been sitting there, ready. | content/projects.json › Clack › blocks[3].items[0].body |
| 64 | article .cs ("Clack") › section .section ("Challenge") | Heading 2 | Process | content/projects.json › Clack › blocks[3].items[1].label (the same words are also in content/projects.json › TypeLab › blocks[3].items[1].label) |
| 65 | article .cs ("Clack") › section .section ("Challenge") | Paragraph | It began in October 2026 as a keyboard on the screen that clicked under a passing cursor. Three days later it learned to wait with an AI agent, first from the Mac's menu bar, then in the browser's side panel. It's been on the Chrome Web Store since November 2026. | content/projects.json › Clack › blocks[3].items[1].body[0] |
| 66 | article .cs ("Clack") › section .section ("Challenge") | Paragraph | I designed and built it with Claude Code, in 233 commits. Seventeen materials were built, played and cut on the way to these ten. | content/projects.json › Clack › blocks[3].items[1].body[1] |
| 67 | article .cs ("Clack") › section .section | Heading 2 | Next 004 / 005 | site/src/components/work/Next.astro:33 |
| 68 | article .cs ("Clack") › section .section ("Next 004 / 005") | Link | All work → | site/src/components/work/Next.astro:34 |
| 69 | section .section ("Next 004 / 005") › article .cs-next | Heading 3 | Editorial Collection (7) → | content/projects.json › Editorial Collection › title |
| 70 | section .section ("Next 004 / 005") › article .cs-next ("Editorial Collection(7)→") | Paragraph | Editorial design | content/projects.json › Editorial Collection › type |
| 71 | section .section ("Next 004 / 005") › article .cs-next ("Editorial Collection(7)→") | Paragraph | Brand 2020 – 2022 | site/src/lib/content.ts:10 |
| 72 | section .section ("Next 004 / 005") › article .cs-next ("Editorial Collection(7)→") | Button — hidden until a script shows it | Pause | site/src/components/work/Hero.astro:125 |

Heard, not seen: alt text, labels, tooltips, and text a script shows

| # | On | Kind | Text | Source |
|---|---|---|---|---|
| 1 | img in article .cs ("Clack") | Image alt text | Clack on a laptop on a black stage: the cursor sweeping across Cyanotype, white halftone dots coming up on the blue where it passes | content/projects.json › Clack › hero.alt |
| 2 | img in article .cs ("Clack") › section .section ("The idea in ten seconds") | Image alt text | Clack's Cyanotype before a stroke: patches of white halftone dots on cobalt blue | site/src/components/bespoke/Clack.astro:96 |
| 3 | img in section .section ("A closer look (6)") › figure .plate | Image alt text | Clack alone: one straight cut rising across Soap Cutting's pink, the pointer at its head, CLAUDE.AI WRITING · 0:07 under it | content/projects.json › Clack › blocks[0].items[0].alt |
| 4 | img in section .section ("A closer look (6)") › figure .plate | Image alt text | A MacBook on black: claude.ai writing an answer in Chrome; the pointer clicks Clack's ring in the toolbar, the side panel slides in at the window's right with Clack in it and is played while the answer is written; when it's done Clack fades to gray, is shut, and the pointer goes back to the answer | content/projects.json › Clack › blocks[0].items[1].alt |
| 5 | img in section .section ("A closer look (6)") › figure .plate | Image alt text | Clack gone gray: Sugar Slime raked in five rows, its color let go, CLACK LET GO · YOUR ANSWER IS WAITING under it | content/projects.json › Clack › blocks[0].items[2].alt |
| 6 | img in section .section ("A closer look (6)") › figure .plate | Image alt text | A MacBook on black: Claude Code at work in Terminal; the pointer clicks Clack's ring in the menu bar, its window opens under the ring with Chewy Jellies in it and is played; when Claude Code is done the ring fills its dot and Clack fades to gray, the ring is clicked again, and the pointer goes back to Terminal | content/projects.json › Clack › blocks[0].items[3].alt |
| 7 | img in section .section ("A closer look (6)") › figure .plate | Image alt text | The next question sent: Clack in color again, a ring of holes burned open in Thocky Keys, BACK IN 6S under it | content/projects.json › Clack › blocks[0].items[4].alt |
| 8 | img in section .section ("A closer look (6)") › figure .plate | Image alt text | A MacBook on black filled with Clack's web version: a stroke across each of its ten materials in turn, 01 Crunchy Slime to 10 Sugar Slime | content/projects.json › Clack › blocks[0].items[5].alt |
| 9 | img in section .section › figure .plate | Image alt text | A 22-second loop in Chrome on a Mac: a question typed into claude.ai, What should I do while you write?, and Clack waking in the side panel; the pointer plays in Clack while the answer, about Clack, is written beside it; the answer done, Clack's picture fades to gray, ANSWER READY · GO BACK; the pointer goes back to the chat, reads, sends the next question, Does it read my chats?, and Clack, waiting again, says BACK IN 6S | content/projects.json › Clack › blocks[2].alt |
| 10 | img in section .section ("Next 004 / 005") › article .cs-next ("Editorial Collection(7)→") | Image alt text | An exhibition poster hung on a concrete wall | content/projects.json › Editorial Collection › plate.alt |
| 11 | button in article .cs ("Clack") › section .section ("The idea in ten seconds") | Cursor label on hover | play | site/src/components/bespoke/Clack.astro:50 |
| 12 | span in article .cs ("Clack") › section .section ("The idea in ten seconds") | Shown by a script (data-rest) | With sound. | site/src/components/bespoke/Clack.astro:110 |
| 13 | span in article .cs ("Clack") › section .section ("The idea in ten seconds") | Shown by a script (data-load) | Loading… | site/src/components/bespoke/Clack.astro:111 |
| 14 | span in article .cs ("Clack") › section .section ("The idea in ten seconds") | Shown by a script (data-live) | Claude is writing… | site/src/components/bespoke/Clack.astro:112 |
| 15 | span in article .cs ("Clack") › section .section ("The idea in ten seconds") | Shown by a script (data-gone) | Your answer is waiting. | site/src/components/bespoke/Clack.astro:113 |
| 16 | span in article .cs ("Clack") › section .section ("The idea in ten seconds") | Shown by a script (data-touch) | Drag a finger across it. The arrows change the material. | site/src/components/bespoke/Clack.astro:124 |
| 17 | article in article .cs ("Clack") › section .section ("Next 004 / 005") | Cursor label on hover | view | site/src/components/work/Hero.astro:41 |

## NBCUniversal case study (gate) — `/work/nbcuniversal/`

Tab and sharing (what a browser tab, a search result and a shared link show)

| Field | Text | Source |
|---|---|---|
| Browser tab title | NBCUniversal — Kyuri Park | content/projects.json › NBCUniversal › title + content/site.json › name |
| meta description | Translating market insights into collaborative brand experiences. | content/projects.json › NBCUniversal › statement |
| meta og:site_name | Kyuri Park | content/site.json › name |
| meta og:title | NBCUniversal — Kyuri Park | content/projects.json › NBCUniversal › title + content/site.json › name |
| meta og:description | Translating market insights into collaborative brand experiences. | content/projects.json › NBCUniversal › statement |
| meta og:image:alt | The Universal globe, lit in the dark | content/projects.json › NBCUniversal › plate.alt |
| meta twitter:title | NBCUniversal — Kyuri Park | content/projects.json › NBCUniversal › title + content/site.json › name |
| meta twitter:description | Translating market insights into collaborative brand experiences. | content/projects.json › NBCUniversal › statement |
| meta twitter:image:alt | The Universal globe, lit in the dark | content/projects.json › NBCUniversal › plate.alt |

On the page, in reading order

| # | Where | Element | Text | Source |
|---|---|---|---|---|
| 1 | article .cs ("NBCUniversal") | Paragraph | 005 Digital · Brand | site/src/lib/content.ts:10 |
| 2 | article .cs | Heading 1 | NBCUniversal | content/projects.json › NBCUniversal › title (the same words are also in content/site.json › scalesDrawing.key[0].rows[1].works[0]) |
| 3 | article .cs ("NBCUniversal") | Paragraph | IP product concepts Locked | content/projects.json › NBCUniversal › oneLiner + words in the template (site/src/components/work/Hero.astro:60) |
| 4 | article .cs ("NBCUniversal") | Button — hidden until a script shows it | Pause | site/src/components/work/Hero.astro:125 |
| 5 | article .cs ("NBCUniversal") › section .cs-glance | Heading 2 — screen readers only | At a glance | site/src/components/work/Glance.astro:26 |
| 6 | section .cs-glance ("At a glance") › list-facts | Term | Role | site/src/components/work/Glance.astro:17 |
| 7 | section .cs-glance ("At a glance") › list-facts | Value | Trend research | content/projects.json › NBCUniversal › roles[0] |
| 8 | section .cs-glance ("At a glance") › list-facts | Value | IP product concepts | content/projects.json › NBCUniversal › roles[1] (the same words are also in content/projects.json › NBCUniversal › oneLiner) |
| 9 | section .cs-glance ("At a glance") › list-facts | Value | Collaboration visuals | content/projects.json › NBCUniversal › roles[2] |
| 10 | section .cs-glance ("At a glance") › list-facts | Term | Team | site/src/components/work/Glance.astro:18 |
| 11 | section .cs-glance ("At a glance") › list-facts | Value | UP&E PD: Jinkyung Kim | content/projects.json › NBCUniversal › team |
| 12 | section .cs-glance ("At a glance") › list-facts | Term | Timeline | site/src/components/work/Glance.astro:19 |
| 13 | section .cs-glance ("At a glance") › list-facts | Value | 2025, Seoul | content/projects.json › NBCUniversal › timeline |
| 14 | section .cs-glance ("At a glance") › list-facts | Term | Type | site/src/components/work/Aside.astro:5 |
| 15 | section .cs-glance ("At a glance") › list-facts | Value | Product design internship | content/projects.json › NBCUniversal › type |
| 16 | article .cs ("NBCUniversal") › section .section | Heading 2 | Translating market insights into collaborative brand experiences. | content/projects.json › NBCUniversal › statement |
| 17 | article .cs ("NBCUniversal") › section .section | Heading 2 | On request | site/src/components/work/LockSlot.astro:56 |
| 18 | article .cs ("NBCUniversal") › section .section ("On request") | Text (span) | Locked | site/src/components/work/Hero.astro:60 |
| 19 | article .cs ("NBCUniversal") › section .section ("On request") | Paragraph | I share this work on request. | site/src/components/work/LockSlot.astro:61 |
| 20 | article .cs ("NBCUniversal") › section .section ("On request") | Paragraph | Ask me for the password | site/src/components/work/LockSlot.astro:62 |
| 21 | section .section ("On request") › form .lock-form | Field label — hidden until a script shows it | Password | site/src/components/work/LockSlot.astro:41 |
| 22 | section .section ("On request") › form .lock-form | Button — hidden until a script shows it | Open | site/src/components/work/Hero.astro:64 |
| 23 | article .cs ("NBCUniversal") › dialog .vw | Button | Close | site/src/components/work/Cells.astro:140 |
| 24 | article .cs ("NBCUniversal") › dialog .vw | Button | ← Previous | site/src/components/archive/Viewer.astro:55 |
| 25 | article .cs ("NBCUniversal") › dialog .vw | Button | Next → | site/src/components/work/Next.astro:33 |
| 26 | article .cs ("NBCUniversal") › section .section | Heading 2 | Next 001 / 005 | site/src/components/work/Next.astro:33 |
| 27 | article .cs ("NBCUniversal") › section .section ("Next 001 / 005") | Link | All work → | site/src/components/work/Next.astro:34 |
| 28 | section .section ("Next 001 / 005") › article .cs-next | Heading 3 | TypeLab → | the works' titles (content/projects.json › each one's title), listed by the template |
| 29 | section .section ("Next 001 / 005") › article .cs-next ("TypeLab→") | Paragraph | Font design tool | content/projects.json › TypeLab › oneLiner (the same words are also in content/projects.json › TypeLab › type) |
| 30 | section .section ("Next 001 / 005") › article .cs-next ("TypeLab→") | Paragraph | Digital · Brand 2026 | site/src/lib/content.ts:10 |
| 31 | section .section ("Next 001 / 005") › article .cs-next ("TypeLab→") | Button — hidden until a script shows it | Pause | site/src/components/work/Hero.astro:125 |

Heard, not seen: alt text, labels, tooltips, and text a script shows

| # | On | Kind | Text | Source |
|---|---|---|---|---|
| 1 | img in article .cs ("NBCUniversal") | Image alt text | A steel globe turning on a black stage, the word UNIVERSAL in steel letters round its middle | content/projects.json › NBCUniversal › hero.alt |
| 2 | img in section .section ("Next 001 / 005") › article .cs-next ("TypeLab→") | Image alt text | TypeLab's letter editor on an iMac, on black | content/projects.json › TypeLab › plate.alt |
| 3 | article in article .cs ("NBCUniversal") › section .section ("Next 001 / 005") | Cursor label on hover | view | site/src/components/work/Hero.astro:41 |

## Editorial Collection case study — `/work/editorial/`

Tab and sharing (what a browser tab, a search result and a shared link show)

| Field | Text | Source |
|---|---|---|
| Browser tab title | Editorial Collection — Kyuri Park | content/projects.json › Editorial Collection › title + content/site.json › name |
| meta description | Editorial design: 7 works, 2020–2022. | content/projects.json › Editorial Collection › type + content/projects.json › Editorial Collection › year + words in the template (site/src/components/work/Wall.astro:85) |
| meta og:site_name | Kyuri Park | content/site.json › name |
| meta og:title | Editorial Collection — Kyuri Park | content/projects.json › Editorial Collection › title + content/site.json › name |
| meta og:description | Editorial design: 7 works, 2020–2022. | content/projects.json › Editorial Collection › type + content/projects.json › Editorial Collection › year + words in the template (site/src/components/work/Wall.astro:85) |
| meta og:image:alt | An exhibition poster hung on a concrete wall | content/projects.json › Editorial Collection › plate.alt |
| meta twitter:title | Editorial Collection — Kyuri Park | content/projects.json › Editorial Collection › title + content/site.json › name |
| meta twitter:description | Editorial design: 7 works, 2020–2022. | content/projects.json › Editorial Collection › type + content/projects.json › Editorial Collection › year + words in the template (site/src/components/work/Wall.astro:85) |
| meta twitter:image:alt | An exhibition poster hung on a concrete wall | content/projects.json › Editorial Collection › plate.alt |

On the page, in reading order

| # | Where | Element | Text | Source |
|---|---|---|---|---|
| 1 | article .cs ("Editorial Collection(7)") | Paragraph | 004 Brand | site/src/lib/content.ts:10 |
| 2 | article .cs | Heading 1 | Editorial Collection (7) | content/projects.json › Editorial Collection › title |
| 3 | article .cs ("Editorial Collection(7)") | Paragraph | Editorial design | content/projects.json › Editorial Collection › type |
| 4 | article .cs ("Editorial Collection(7)") | Button — hidden until a script shows it | Pause | site/src/components/work/Hero.astro:125 |
| 5 | article .cs ("Editorial Collection(7)") › section .cs-glance | Heading 2 — screen readers only | At a glance | site/src/components/work/Glance.astro:26 |
| 6 | section .cs-glance ("At a glance") › list-facts | Term | Timeline | site/src/components/work/Glance.astro:19 |
| 7 | section .cs-glance ("At a glance") › list-facts | Value | 2020–2022 | content/projects.json › Editorial Collection › year |
| 8 | article .cs ("Editorial Collection(7)") › section .section | Heading 2 | Works (7) | site/src/components/work/Wall.astro:85 |
| 9 | article .cs ("Editorial Collection(7)") › section .section ("Works (7)") | Text (span) | 2020 – 2022 | numbered or counted by the template |
| 10 | section .section ("Works (7)") › article .plate | Button — hidden until a script shows it | Pause | site/src/components/work/Hero.astro:125 |
| 11 | section .section ("Works (7)") › article .plate | Paragraph | A dance festival poster → | content/projects.json › Editorial Collection › gallery[0].caption |
| 12 | section .section ("Works (7)") › article .plate | Text (span.plate-meta.t-num) | 1 / 7 | site/src/components/about/Chapter.astro:65 |
| 13 | section .section ("Works (7)") › article .plate | Button — hidden until a script shows it | Pause | site/src/components/work/Hero.astro:125 |
| 14 | section .section ("Works (7)") › article .plate | Paragraph | An exhibition poster → | content/projects.json › Editorial Collection › gallery[1].caption |
| 15 | section .section ("Works (7)") › article .plate | Text (span.plate-meta.t-num) | 2 / 7 | numbered or counted by the template |
| 16 | section .section ("Works (7)") › article .plate | Button — hidden until a script shows it | Pause | site/src/components/work/Hero.astro:125 |
| 17 | section .section ("Works (7)") › article .plate | Paragraph | The dance festival's poster in yellow → | content/projects.json › Editorial Collection › gallery[2].caption |
| 18 | section .section ("Works (7)") › article .plate | Text (span.plate-meta.t-num) | 3 / 7 | numbered or counted by the template |
| 19 | section .section ("Works (7)") › article .plate | Paragraph | Two posters, museum of scale → | content/projects.json › Editorial Collection › gallery[3].caption |
| 20 | section .section ("Works (7)") › article .plate | Text (span.plate-meta.t-num) | 4 / 7 | numbered or counted by the template |
| 21 | section .section ("Works (7)") › article .plate | Button — hidden until a script shows it | Pause | site/src/components/work/Hero.astro:125 |
| 22 | section .section ("Works (7)") › article .plate | Paragraph | Museum of scale, in motion → | content/projects.json › Editorial Collection › gallery[4].caption |
| 23 | section .section ("Works (7)") › article .plate | Text (span.plate-meta.t-num) | 5 / 7 | numbered or counted by the template |
| 24 | section .section ("Works (7)") › article .plate | Button — hidden until a script shows it | Pause | site/src/components/work/Hero.astro:125 |
| 25 | section .section ("Works (7)") › article .plate | Paragraph | Mock & Proper → | content/projects.json › Editorial Collection › gallery[5].caption |
| 26 | section .section ("Works (7)") › article .plate | Text (span.plate-meta.t-num) | 6 / 7 | numbered or counted by the template |
| 27 | section .section ("Works (7)") › article .plate | Button — hidden until a script shows it | Pause | site/src/components/work/Hero.astro:125 |
| 28 | section .section ("Works (7)") › article .plate | Paragraph | A pattern book → | content/projects.json › Editorial Collection › gallery[6].caption |
| 29 | section .section ("Works (7)") › article .plate | Text (span.plate-meta.t-num) | 7 / 7 | numbered or counted by the template |
| 30 | article .cs ("Editorial Collection(7)") › section .section | Heading 2 | Next 005 / 005 | site/src/components/work/Next.astro:33 |
| 31 | article .cs ("Editorial Collection(7)") › section .section ("Next 005 / 005") | Link | All work → | site/src/components/work/Next.astro:34 |
| 32 | section .section ("Next 005 / 005") › article .cs-next | Heading 3 | NBCUniversal → | the works' titles (content/projects.json › each one's title), listed by the template |
| 33 | section .section ("Next 005 / 005") › article .cs-next ("NBCUniversal→") | Paragraph | IP product concepts Locked | content/projects.json › NBCUniversal › oneLiner + words in the template (site/src/components/work/Hero.astro:60) |
| 34 | section .section ("Next 005 / 005") › article .cs-next ("NBCUniversal→") | Paragraph | Digital · Brand 2025 | site/src/lib/content.ts:10 |
| 35 | section .section ("Next 005 / 005") › article .cs-next ("NBCUniversal→") | Button — hidden until a script shows it | Pause | site/src/components/work/Hero.astro:125 |
| 36 | dialog .vw | Button | Close | site/src/components/work/Cells.astro:140 |
| 37 | dialog .vw | Button | ← Previous | site/src/components/archive/Viewer.astro:55 |
| 38 | dialog .vw | Button | Next → | site/src/components/work/Next.astro:33 |

Heard, not seen: alt text, labels, tooltips, and text a script shows

| # | On | Kind | Text | Source |
|---|---|---|---|---|
| 1 | div in article .cs ("Editorial Collection(7)") | Screen-reader label | Editorial work: two dance festival posters, an exhibition poster, a typeface's letters, and a letter drawn on its construction grid | content/projects.json › Editorial Collection › alt |
| 2 | img in article .cs ("Editorial Collection(7)") | Image alt text (×3) | (empty: decorative) | decorative on purpose |
| 3 | img in section .section ("Works (7)") › article .plate | Image alt text | The festival poster in red over blue, whole, on black, its large Chinese characters lit like neon | content/projects.json › Editorial Collection › gallery[0].alt |
| 4 | img in section .section ("Works (7)") › article .plate | Image alt text | An exhibition poster for Regine Schumann at MMCA Seoul, glowing pink and red | content/projects.json › Editorial Collection › gallery[1].alt |
| 5 | img in section .section ("Works (7)") › article .plate | Image alt text | The festival's yellow poster, whole, on black, its name, Just Jerk, in large blue letters drawn back in layers | content/projects.json › Editorial Collection › gallery[2].alt |
| 6 | img in section .section ("Works (7)") › article .plate | Image alt text | Two posters hung on a concrete wall: stacked black shapes with a blue dot, and white looping lines on black | content/projects.json › Editorial Collection › gallery[3].alt |
| 7 | img in section .section ("Works (7)") › article .plate | Image alt text | White shapes in a row on black, each with a blue dot, squeezing and stretching | content/projects.json › Editorial Collection › gallery[4].alt |
| 8 | img in section .section ("Works (7)") › article .plate | Image alt text | Mock & Proper, its red wordmark and ribbon over five photos in turn: a smile over a glass, bottles on a long table, a couple in silver under the words Impeccably Improper, two glasses raised, and drinks among fruit | content/projects.json › Editorial Collection › gallery[5].alt |
| 9 | img in section .section ("Works (7)") › article .plate | Image alt text | A landscape book lying open on black, a spread at a time: dense patterns of white line bundles on blue, a thick blue stroke across white pages, a short white leaf bound in the fold of a blue spread, lying on the left, then turned over to the right, the words for trust and anger in Chinese characters at its top and a short story in Korean under them, a small motif on white, a repeating pattern on blue, a thick blue stroke curving across white pages, white lines on blue, and a blue pattern on white | content/projects.json › Editorial Collection › gallery[6].alt |
| 10 | img in section .section ("Next 005 / 005") › article .cs-next ("NBCUniversal→") | Image alt text | The Universal globe, lit in the dark | content/projects.json › NBCUniversal › plate.alt |
| 11 | div in article .cs ("Editorial Collection(7)") › section .section ("Works (7)") | Shown by a script (data-viewer-label) | Editorial Collection | content/projects.json › Editorial Collection › title |
| 12 | div in article .cs ("Editorial Collection(7)") › section .section ("Works (7)") | Shown by a script (data-caption) | A dance festival poster | content/projects.json › Editorial Collection › gallery[0].caption |
| 13 | article in article .cs ("Editorial Collection(7)") › section .section ("Works (7)") | Cursor label on hover (×8) | view | site/src/components/work/Hero.astro:41 |
| 14 | div in article .cs ("Editorial Collection(7)") › section .section ("Works (7)") | Shown by a script (data-caption) | An exhibition poster | content/projects.json › Editorial Collection › gallery[1].caption |
| 15 | div in article .cs ("Editorial Collection(7)") › section .section ("Works (7)") | Shown by a script (data-caption) | The dance festival's poster in yellow | content/projects.json › Editorial Collection › gallery[2].caption |
| 16 | div in article .cs ("Editorial Collection(7)") › section .section ("Works (7)") | Shown by a script (data-caption) | Two posters, museum of scale | content/projects.json › Editorial Collection › gallery[3].caption |
| 17 | div in article .cs ("Editorial Collection(7)") › section .section ("Works (7)") | Shown by a script (data-caption) | Museum of scale, in motion | content/projects.json › Editorial Collection › gallery[4].caption |
| 18 | div in article .cs ("Editorial Collection(7)") › section .section ("Works (7)") | Shown by a script (data-caption) | Mock & Proper | content/projects.json › Editorial Collection › gallery[5].caption |
| 19 | div in article .cs ("Editorial Collection(7)") › section .section ("Works (7)") | Shown by a script (data-caption) | A pattern book | content/projects.json › Editorial Collection › gallery[6].caption |

## 404 page — `/404.html`

Tab and sharing (what a browser tab, a search result and a shared link show)

| Field | Text | Source |
|---|---|---|
| Browser tab title | Page not found — Kyuri Park | content/site.json › name + content/site.json › scales[1].name + words in the template (site/src/pages/404.astro:12) |
| meta description | This page flew off. | site/src/pages/404.astro:12 |
| meta og:site_name | Kyuri Park | content/site.json › name |
| meta og:title | Page not found — Kyuri Park | content/site.json › name + content/site.json › scales[1].name + words in the template (site/src/pages/404.astro:12) |
| meta og:description | This page flew off. | site/src/pages/404.astro:12 |
| meta og:image:alt | Kyuri Park, Product Designer | content/site.json › ogImage.alt |
| meta twitter:title | Page not found — Kyuri Park | content/site.json › name + content/site.json › scales[1].name + words in the template (site/src/pages/404.astro:12) |
| meta twitter:description | This page flew off. | site/src/pages/404.astro:12 |
| meta twitter:image:alt | Kyuri Park, Product Designer | content/site.json › ogImage.alt |

On the page, in reading order

| # | Where | Element | Text | Source |
|---|---|---|---|---|
| 1 | section .chap ("This page flew off.") | Paragraph | 404 | site/src/pages/404.astro:14 |
| 2 | section .chap | Heading 1 | This page flew off. | site/src/pages/404.astro:12 |
| 3 | section .chap ("This page flew off.") | Paragraph | The address may be old or mistyped. The work is where it was. | site/src/pages/404.astro:18 |
| 4 | section .chap ("This page flew off.") | Paragraph | See my work → | site/src/pages/404.astro:19 (the same words are also in content/site.json › about.story[2].text) |

## /contact/ (sends the visitor on to About › Contact)

| Field | Text | Source |
|---|---|---|
| Browser tab title | Contact — Kyuri Park | made by the template |
| meta description | Kyuri Park designs where digital meets everyday life. | content/site.json › description |
| Link (seen only if the redirect does not happen) | Go to Contact → | site/src/pages/contact/index.astro:34 |

## Text only a script shows

Not in the pages as built: a script writes it when something happens. Where the words are kept in the page (in a `data-` attribute), they are also listed under that page, as "Shown by a script".

| Page | Where | What | Text | Source |
|---|---|---|---|---|
| Every page | Header, phone menu button | Button text while the menu is open | Close | site/src/scripts/site/menu.ts:38 (shut: "Menu") |
| Every page | Footer, the email | Toast after the email is clicked and copied | Email copied. | site/src/scripts/site/footer.ts:46 |
| Every page | Footer, the sound button | Its state word | on / off | site/src/scripts/site/footer.ts:72 |
| Every page | Over a picture or a video, the round cursor | The word in the cursor (shown in capitals) | view / play | each picture's data-cursor (site/src/components/Plate.astro and the work pages); site/src/scripts/site/cursor.ts |
| Home, case studies | Video plates | Their button | Pause / Play | site/src/scripts/site/media.ts:191 |
| Home | The story, last chapter | Her line, typed out letter by letter, then "..." | I'll make your products... | content/site.json › about.story[2].lead, typed by site/src/scripts/about/story.ts (the "..." is added by the script) |
| Archive | The viewer (a picture opened) | Its count and caption | <n> of <total>: <caption> | site/src/scripts/archive/viewer.ts:349; the caption is each picture's data-caption (listed under Archive) |
| Archive | The viewer | Its link, when a picture has no label of its own | See more | site/src/scripts/archive/viewer.ts:343 |
| Archive | The viewer | Its name for screen readers, when a picture has no caption | Viewer | site/src/scripts/archive/viewer.ts:348 |
| Archive | The viewer, a film | Its button | Play / Pause | site/src/scripts/archive/viewer.ts:206 |
| NBCUniversal | After the right password | Said to screen readers as the page opens | The case study is open. | site/src/scripts/bespoke/nbcu/gate.ts:60 |
| Light Life | The lamp and its app | The clock under the sky | a time, e.g. 5:40 PM | site/src/scripts/bespoke/light-life/index.ts:287 |
| Light Life | Load the prototype | The button while loading; the status when it is live, or failed | its data-wait, data-live, data-failed (listed under Light Life) | site/src/scripts/bespoke/light-life/index.ts:435-465 |
| Clack | The toy beside the chat | The hint on a phone; the status while it waits; when the answer has come | its data-touch, data-live, data-gone (listed under Clack) | site/src/scripts/bespoke/clack/index.ts:71-99 |
| TypeLab | The specimen | The sample text, until the visitor types their own | its data-tl (listed under TypeLab) | site/src/scripts/bespoke/typelab/specimen.ts:163 |

## In the content files, but on no page of the new site

Nothing to rewrite for the new site here, unless you want these words back. The old site (`build.py`) still reads the same files, and some of these are its own.

| Field | Text | Why it is not shown |
|---|---|---|
| content/site.json › linkedin | https://www.linkedin.com/in/kyuri-park-739151274/ | Read by the new site, but not shown as text. |
| content/site.json › github | https://github.com/kyuripark9 | Read by the new site, but not shown as text. |
| content/site.json › home.lead | I'm Kyuri, a designer working where digital meets everyday life. | The old Home and work screen: the new Home opens with the story instead. |
| content/site.json › home.snowName | Kyuri | The old Home and work screen: the new Home opens with the story instead. |
| content/site.json › home.snow[0] | First snow in Chicago. | The old Home and work screen: the new Home opens with the story instead. |
| content/site.json › home.snow[1] | Brush it aside. My work is just below. | The old Home and work screen: the new Home opens with the story instead. |
| content/site.json › home.snow[2] | Happy holidays! | The old Home and work screen: the new Home opens with the story instead. |
| content/site.json › work.statement | Hi, I'm Kyuri. / I'll make your products POP! | The old Home and work screen: the new Home opens with the story instead. |
| content/site.json › work.pop | I'll make your products | The old Home and work screen: the new Home opens with the story instead. |
| content/site.json › scales[1].aboutName | Branding | The scales show these words from another field, or not at all. |
| content/site.json › scales[3].touches[1].at | Temple | The scales show these words from another field, or not at all. |
| content/site.json › scales[3].touches[1].what | Architecture classes | The scales show these words from another field, or not at all. |
| content/site.json › scales[3].touches[2].at | Philly Fashion Week | The scales show these words from another field, or not at all. |
| content/site.json › scales[3].touches[2].what | Spatial UX | The scales show these words from another field, or not at all. |
| content/site.json › scales[3].touches[3].at | Clayco | The scales show these words from another field, or not at all. |
| content/site.json › scales[3].touches[3].what | The rebrand | The scales show these words from another field, or not at all. |
| content/site.json › scalesDrawing.middle | Living | The scales show these words from another field, or not at all. |
| content/site.json › scalesDrawing.ways[2].from | Digital | The scales show these words from another field, or not at all. |
| content/site.json › scalesDrawing.ways[2].to | Space | The scales show these words from another field, or not at all. |
| content/site.json › scalesDrawing.key[0].rows[0].works[0] | TypeLab | The scales show these words from another field, or not at all. |
| content/site.json › scalesDrawing.key[0].rows[0].works[1] | Clack | The scales show these words from another field, or not at all. |
| content/site.json › scalesDrawing.key[0].rows[1].works[0] | NBCUniversal | The scales show these words from another field, or not at all. |
| content/site.json › scalesDrawing.key[1].rows[0].works[0] | Light Life | The scales show these words from another field, or not at all. |
| content/site.json › scalesDrawing.key[1].rows[1].works[0] | Clayco | The scales show these words from another field, or not at all. |
| content/site.json › scalesDrawing.key[1].rows[1].works[1] | TypeLab | The scales show these words from another field, or not at all. |
| content/site.json › scalesDrawing.key[1].rows[1].works[2] | Clack | The scales show these words from another field, or not at all. |
| content/site.json › identity.title | Identity | The old site's identity sheet: cut from the redesign. |
| content/site.json › identity.ring | Where digital meets everyday life | The old site's identity sheet: cut from the redesign. |
| content/site.json › identity.logoNote | Two suns: digital and everyday life. Where their rays cross, they meet. | The old site's identity sheet: cut from the redesign. |
| content/site.json › identity.drawingNote | Drawn as an architect draws, on tracing paper: the architect I wanted to be as a kid. | The old site's identity sheet: cut from the redesign. |
| content/site.json › identity.pages[0].name | Work | The old site's identity sheet: cut from the redesign. |
| content/site.json › identity.pages[0].traces[0].name | Header | The old site's identity sheet: cut from the redesign. |
| content/site.json › identity.pages[0].traces[0].note | The logo between two lines | The old site's identity sheet: cut from the redesign. |
| content/site.json › identity.pages[0].traces[1].name | Sentence | The old site's identity sheet: cut from the redesign. |
| content/site.json › identity.pages[0].traces[1].note | Source Serif Display, the first words in italic | The old site's identity sheet: cut from the redesign. |
| content/site.json › identity.pages[0].traces[2].name | Grid | The old site's identity sheet: cut from the redesign. |
| content/site.json › identity.pages[0].traces[2].note | Construction lines, a + where they cross | The old site's identity sheet: cut from the redesign. |
| content/site.json › identity.pages[1].name | Archive | The old site's identity sheet: cut from the redesign. |
| content/site.json › identity.pages[2].name | Light Life | The old site's identity sheet: cut from the redesign. |
| content/site.json › qaPoster.kid.text | I grew up poring over buildings in magazines, and at Temple University I took architecture classes and interned in spatial UX at Philly Fashion Week. | The old site's Q&A poster: the new About tells the Q&A from about.qa. |
| content/site.json › qaPoster.kid.word | Architect | The old site's Q&A poster: the new About tells the Q&A from about.qa. |
| content/site.json › qaPoster.kid.caption | What I wanted to be as a kid | The old site's Q&A poster: the new About tells the Q&A from about.qa. |
| content/site.json › qaPoster.kid.rows[0][0] | As a kid | The old site's Q&A poster: the new About tells the Q&A from about.qa. |
| content/site.json › qaPoster.kid.rows[0][1] | Buildings in magazines | The old site's Q&A poster: the new About tells the Q&A from about.qa. |
| content/site.json › qaPoster.kid.end | I never became one. | The old site's Q&A poster: the new About tells the Q&A from about.qa. |
| content/site.json › qaPoster.chicago.text | A fresh start, and the buildings. I came for an M.S. in HCI at DePaul and fell in love with the city. | The old site's Q&A poster: the new About tells the Q&A from about.qa. |
| content/site.json › qaPoster.chicago.ring | A fresh start, and the buildings | The old site's Q&A poster: the new About tells the Q&A from about.qa. |
| content/site.json › qaPoster.fields.middle | How people actually live | The old site's Q&A poster: the new About tells the Q&A from about.qa. |
| content/site.json › qaPoster.fields.under | Different scales, same subject | The old site's Q&A poster: the new About tells the Q&A from about.qa. |
| content/site.json › qaPoster.ai.title[0] | To rework the design | The old site's Q&A poster: the new About tells the Q&A from about.qa. |
| content/site.json › qaPoster.ai.title[1] | process itself. | The old site's Q&A poster: the new About tells the Q&A from about.qa. |
| content/site.json › qaPoster.ai.text | At Clayco, we used AI and new tools to make the early stages of a rebrand faster and cleverer. I've kept testing that in my own projects, like TypeLab and Clack. | The old site's Q&A poster: the new About tells the Q&A from about.qa. |
| content/site.json › qaPoster.ai.works[0][0] | TypeLab | The old site's Q&A poster: the new About tells the Q&A from about.qa. |
| content/site.json › qaPoster.ai.works[1][0] | Clack | The old site's Q&A poster: the new About tells the Q&A from about.qa. |
| content/site.json › qaPoster.lightLife.title | Light Life | The old site's Q&A poster: the new About tells the Q&A from about.qa. |
| content/site.json › qaPoster.lightLife.line | A lamp for the winter blues. | The old site's Q&A poster: the new About tells the Q&A from about.qa. |
| content/site.json › qaPoster.lightLife.years[0][1] | My team won a business competition with it at Temple University | The old site's Q&A poster: the new About tells the Q&A from about.qa. |
| content/site.json › qaPoster.lightLife.years[1][1] | I redesigned the lamp and its website for my graduation show at Sejong University | The old site's Q&A poster: the new About tells the Q&A from about.qa. |
| content/site.json › qaPoster.lightLife.years[2][1] | I rebuilt its app | The old site's Q&A poster: the new About tells the Q&A from about.qa. |
| content/site.json › qaPoster.lightLife.quote[0] | From an object to a screen, | The old site's Q&A poster: the new About tells the Q&A from about.qa. |
| content/site.json › qaPoster.lightLife.quote[1] | it has grown the way I have. | The old site's Q&A poster: the new About tells the Q&A from about.qa. |
| content/site.json › qaPoster.next.title[0] | Work where digital meets | The old site's Q&A poster: the new About tells the Q&A from about.qa. |
| content/site.json › qaPoster.next.title[1] | real lives and real spaces | The old site's Q&A poster: the new About tells the Q&A from about.qa. |
| content/site.json › qaPoster.next.text | Using everything I've picked up along the way: industrial design, graphic design, and a love of architecture. As for where: anywhere. I love exploring. | The old site's Q&A poster: the new About tells the Q&A from about.qa. |
| content/site.json › qaPoster.next.end | Anywhere | The old site's Q&A poster: the new About tells the Q&A from about.qa. |
| content/projects.json › [2].cover.alt | The Universal globe in front of a theme park entrance | This cover is not shown: its plate has its own picture and description. |
| content/projects.json › [3].cover.alt | Light Life poster: the name in a warm yellow glow on black | This cover is not shown: its plate has its own picture and description. |
| content/projects.json › [4].intro.label | [PLACEHOLDER: a short name for the idea your branding starts from] | A placeholder for Kyuri to write. Shown only in development until written. |
| content/projects.json › [4].intro.body | [PLACEHOLDER: two or three sentences, in your words, on how you think about branding] | A placeholder for Kyuri to write. Shown only in development until written. |
| content/projects.json › [4].gallery[2].after.label | [PLACEHOLDER: a short name for your first branding idea] | A placeholder for Kyuri to write. Shown only in development until written. |
| content/projects.json › [4].gallery[2].after.body | [PLACEHOLDER: two or three sentences, in your words, on what you hold to when you brand something] | A placeholder for Kyuri to write. Shown only in development until written. |
| content/projects.json › [4].gallery[4].after.label | [PLACEHOLDER: a short name for your second branding idea] | A placeholder for Kyuri to write. Shown only in development until written. |
| content/projects.json › [4].gallery[4].after.body | [PLACEHOLDER: two or three sentences, in your words, on a second thing you hold to] | A placeholder for Kyuri to write. Shown only in development until written. |
| content/archive.json › [7].project | 3D Products | The archive shows each piece by its title and story, not this field. |
| content/archive.json › [8].project | Lulu Walk | The archive shows each piece by its title and story, not this field. |
| content/archive.json › [14].project | Palette | The archive shows each piece by its title and story, not this field. |

## Inside the prototypes

The case studies load these when a visitor asks ("Load the prototype"). Their words are part of Kyuri's prototypes, written into the files in `site/public/prototypes/`, and some are drawn by their own scripts. Listed here as written in the HTML, in order.

**public/prototypes/clack/index.html** (105 pieces)

- Clack
- clack
- clacks
- Why
- Idea
- Materials
- Process
- Details
- Close
- esc
- Case study · Interactive sound toy
- Ten satisfying materials to pop, squish and crunch with nothing but a cursor. A small web toy for the moments when your hands want something to do.
- Role
- Concept, interaction, visual and sound design
- Built with
- HTML Canvas and the Web Audio API
- Plays on
- Mouse, trackpad, touch and keyboard
- Year
- 01 — Why
- Hands want something to do
- We pop bubble wrap, squeeze slime and watch soap get shaved into cubes, not to finish anything but because the small, repeatable feeling settles us. ASMR videos turned these textures into a genre, and on Roblox, ASMR tower obbies such as 왁뿌볼 타워 and Keyboard ASMR Towers have players climb from one satisfying material to the next.
- On a screen, though, we mostly watch. The textures are right there, but our hands never get to touch them.
- What if the cursor were the fingertip?
- 02 — The idea
- Every step is a press
- The screen is laid out as a grid of invisible keys. Each cell the cursor crosses is pressed once: it plays a sound, and the picture under it reacts. Slow strokes tap, fast flicks sweep, and even an idle wiggle turns into a run of sound.
- Cells the cursor crossed. Each one played a sound and nudged the picture, then faded back as the picture recovered.
- A
- Just move
- No clicks, no goals, no score to lose. A quiet count of your clacks is the only number on screen.
- B
- One material, two senses
- Each sound draws its own picture, and the picture answers where you touch it: bubbles flatten, snow takes a boot print, soap gives up a path down to the paper.
- C
- Soft, never sharp
- A quick stroke can fire twenty sounds a second, so anything with a hard edge (a ring, a ping, a thump) soon sounds like gunfire. The sounds are shaped from soft, filtered noise instead, so a stroke blends into one gentle wash.
- 03 — Materials
- Ten materials, ten pictures
- Each material starts from something people already find satisfying, and most pictures are drawn after a reference: a photo, a print or a texture. Pick one to play it.
- 04 — Process
- It started as a keyboard
- The first version was called 딸깍 (ddalkkak, the Korean word for a click): a full-screen keyboard that clicked under a passing cursor, with ten sound sets, from clicky switches to bubble wrap and marimba, and seven keycap themes. It took a lot of cutting to get from there to here.
- A keyboard that clicks
- Ten sound sets on a 60% keyboard. The name clack comes from here.
- Drop the keys
- Once the sounds turned into wax, slime and bubble wrap, a keycap was the wrong picture for them. Each sound got a picture of its own.
- Cut to two, rebuild to ten
- Most ideas didn't survive being played. The lineup shrank to Bubble Wrap and Crunchy Slime, then grew back to ten.
- Draw from life, tune for calm
- Pictures redrawn after photos and prints, and sounds softened until a fast stroke still feels calm.
- Built, played and cut
- Pop It
- Squishy
- Mochi Squishy
- Wax Ball XL
- Kinetic Sand
- Typewriter
- Gaming Switches
- Voice
- Marimba
- Pearl
- Soft Brush
- Bubbles
- Rain on Glass
- Ink Mountains
- Cross Stitch
- Tanghulu
- Sugar Gummies
- Seventeen materials were built, played and cut along the way.
- Three iterations
- 06 Chewy Jellies
- Chewy Jellies
- Rubbing the sugar off a gummy wasn't the feeling. Squeezing gummies together, feeling them stick and peeling them apart was. Later the fruit colors and sugar gave way to one flat pink under a fine grain, after a pink and white reference.
- 02 Cyanotype
- Ringing twinkle
- bubble blips
- soft blips
- a breath of foam
- Each try was softer, and each still sounded like shooting under a fast cursor. Filtered noise with slow attacks fixed it, and became the recipe for the calmer sounds that followed.
- 04 Wax Ball
- Cell foam
- pebbles
- line print
- towers
- halftone
- lime on lavender
- Wax Ball went through eight looks and was cut once along the way. It came back as a black and white halftone of squares that the cursor presses into diamonds, then took the lime, lavender and fine grain of a second reference.
- 05 — Details
- The small stuff
- A cursor that belongs
- The ring takes each picture's own color, so it reads as part of the material rather than laid over it.
- No audio files
- Every sound is synthesized live with the Web Audio API, with a little randomness, so no two steps sound exactly alike.
- Your keys play too
- Letters, digits, space and enter play the current material, and the arrow keys switch between materials.
- Made for touch
- On phones and tablets, drag a finger across the screen, and tap the arrows in the bottom corners to switch materials.
- One moodboard
- Cobalt, periwinkle, grey and warm paper, and ink. Eight materials borrow their colors from their own reference images instead.
- One file
- The whole toy is a single HTML page: no build step, no install, nothing to load but fonts.
- Now it's your turn
- Turn the sound on and move.
- Start playing

**public/prototypes/clack-chat/index.html** (17 pieces)

- Clack beside a chat
- Chrome
- File
- Edit
- View
- History
- Bookmarks
- Profiles
- Tab
- Window
- Help
- Mon Dec 14 2:14 PM
- New chat
- claude.ai
- /new
- Reply…
- clack

**public/prototypes/clack-chat/menubar.html** (24 pieces)

- Clack in the menu bar
- Terminal
- Shell
- Edit
- View
- Window
- Help
- Mon Dec 14 2:14 PM
- Keyboard — claude — 89×31
- Welcome to
- Claude Code
- /help for help, /status for your current setup
- cwd: ~/Keyboard
- > Esc should close the clack popover while I'm playing in it, as it would a menu
- I'll find where the popover takes its keys.
- Search
- (pattern: "keyDown", path: "menubar")
- Found 1 file
- Read
- (menubar/clack-menubar.swift)
- Read 398 lines
- Thinking…
- (esc to interrupt)
- ? for shortcuts

**public/prototypes/clack-chat/play.html** (1 pieces)

- Clack's ten materials

**public/prototypes/clack-chat/poster.html** (1 pieces)

- Clack, one moment of a wait

**public/prototypes/light-life/index.html** (22 pieces)

- Light Life prototype
- Chicago
- Now
- Golden hour
- Off
- 5:40 PM
- 7:00 AM
- 11:00 PM
- Daytime
- Play
- Wind down
- 5:00 PM – 9:00 PM
- Done
- Your times
- Light Life plans the day from these two and the sun where you live.
- Wake up
- Lights out
- Where you live
- Light Life plans around the sun and the weather there.
- Search for a city
- Weather by
- Open-Meteo

**public/prototypes/light-life/lamp.html** (1 pieces)

- Light Life lamp

