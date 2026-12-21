# Portfolio, version 3

Version 1's design on version 2's build. Version 1 is `build.py` at the repository's root (tag
`v1-design-reference`); version 2 is `site/` on `main` (tag `v2-technical-reference`).

```sh
cd site
npm install
npm run dev        # http://localhost:4322
npm run check      # types
npm run build      # dist/
```

- **Content** is `../content/*.json`, checked by `src/content.config.ts`: a key it does not know fails
  the build. Text still marked `[PLACEHOLDER: ...]` shows in dev and is left out of a build.
- **Pictures** are `../assets/images`, made into AVIF and WebP at build time (`components/Pic.astro`).
- **Films** are encoded once by `scripts/encode-video.mjs` into `public/v` (H.264, and AV1 where it is
  smaller) and listed in `src/data/videos.json`. Run it after changing one.
- **Styles** are `src/styles`, version 1's rules split by subject; `index.css` sets their order.
- **Scripts** are `src/scripts`. Each sets itself up per page view through `onPage()`
  (`lifecycle.ts`) and is torn down before the next, as pages change without a reload.
- **The sealed work** (NBCUniversal) is opened in the browser by `/legacy/lock.js`, unchanged.

`DECISIONS.md`, `CONTENT-PARITY.md`, `COPY-INVENTORY.md`, `copy-inventory.csv` and `directions/` are
version 2's records, kept for reference: they do not describe this design.
