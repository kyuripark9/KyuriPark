/* Row 10's Early draft and Final (2026-12-01, the user's asks: "초기 초안과 파이널이란 걸 더 심플하고 직관적으로",
   then "화면을 전체를 비교해볼 수 있게", "전체 스크린이 잘리지 않도록"): the editor whole, nothing cut off, in TypeLab as
   it stood on the usability test's day (2 October 2026, commit db661f4, the last before it) and as it is now, at the
   same 1440 x 900 window, twice the pixels, the same line set at 48 px on the same page (Weight, Make strokes
   thicker), starting from each version's own default style. Before this, the report's own 1024 x 700 screenshot was
   shown, Export cut off at its right edge, which read as a cut-off picture.

   Each version runs as a test server of its own, its own database, never typelab.ink's:

     TL=~/Documents/Portfolio/"Ai projects/TypeLab"; cd "$TL"
     S=$(mktemp -d); mkdir $S/draft; git archive db661f4 | tar -x -C $S/draft; ln -s "$TL/node_modules" $S/draft/node_modules
     (cd $S/draft && PATH="$TL/.tools/node/bin:$PATH" PORT=5293 DB_PATH=$S/draft.db ./node_modules/.bin/tsx server/index.ts &)
     ln -s "$TL/data/free-fonts" $S/free-fonts; PORT=5294 DB_PATH=$S/final.db sh tools/node.sh npx tsx server/index.ts &
     CDP_PORT=9388 sh tools/browser/chrome.sh
     CDP_PORT=9388 DRAFT=http://127.0.0.1:5293 FINAL=http://127.0.0.1:5294 \
       .tools/node/bin/node "<portfolio>/tools/typelab-figures/compare.mjs" $S/raw
     for n in draft final; do sips -s format jpeg -s formatOptions 86 $S/raw/$n.png \
       --out "<portfolio>/assets/images/typelab/screen-$n.jpg"; done
     (the old version runs on TypeLab's own node_modules, whose packages are a superset of its, and TypeLab's Node;
     stop both servers and Chrome after) */
import { mkdirSync, writeFileSync } from 'node:fs';
import { openTab, sleep } from '/Users/kaylapark/Documents/Portfolio/Ai projects/TypeLab/tools/browser/cdp.mjs';

const OUT = process.argv[2], W = 1440, H = 900;
if (!OUT) { console.error('usage: compare.mjs <out-folder>'); process.exit(1); }
mkdirSync(OUT, { recursive: true });
const TEXT = encodeURIComponent('If you can design one thing, you can design everything.');
const NOBAR = `(()=>{const s=document.createElement('style');s.textContent='*::-webkit-scrollbar{display:none!important}*{scrollbar-width:none!important}';document.head.appendChild(s);return 1})()`;

for (const [name, app] of [['draft', process.env.DRAFT], ['final', process.env.FINAL]]) {
  const p = await openTab({ width: W, height: H });
  await p.send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 2, mobile: false });
  await p.go(`${app}/?text=${TEXT}&cat=weight`, 7000);
  await p.ev(NOBAR);
  await p.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: W - 2, y: H / 2 });
  await sleep(1000);
  const wide = await p.ev('document.documentElement.scrollWidth');
  if (wide > W) console.warn(`${name}: the page is ${wide} px wide, wider than the window`);
  writeFileSync(`${OUT}/${name}.png`, Buffer.from((await p.send('Page.captureScreenshot', { format: 'png' })).result.data, 'base64'));
  await p.close();
  console.log(name, wide);
}
process.exit(0);
