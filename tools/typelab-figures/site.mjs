/* Row 03's small picture beside its words, "On this site": the top of this portfolio's Work page, its statement set
   large in Amibes Display, the font the user made in TypeLab, under the row's words and beside its large image, the
   editor with the same font, named Amibes Display, from Didone (demo-cover.jpg) (2026-12-01, the user's asks: "내가
   이툴로 제작한 폰트가 이 웹사이트의 메인 폰트로 쓰이고 있는거잖아, 그걸 좀 어필해줘", "기존 이미지는 큰 사이즈를
   유지하고, 사이드로 설명해줘", "글 뿐 아니라 비주얼로도 쉽게 알 수 있으면 좋겠어"). 1440 x 810, twice the pixels,
   the opening skipped and the scrollbar hidden, from the local preview (python3 build.py serve):

     cd ~/Documents/Portfolio/"Ai projects/TypeLab"
     CDP_PORT=9388 sh tools/browser/chrome.sh
     CDP_PORT=9388 SITE=http://127.0.0.1:8002 .tools/node/bin/node "<portfolio>/tools/typelab-figures/site.mjs" /tmp/site.png
     sips -s format jpeg -s formatOptions 86 /tmp/site.png --out "<portfolio>/assets/images/typelab/screen-site.jpg"
     CDP_PORT=9388 sh tools/browser/chrome.sh stop
     cd "<portfolio>" && python3 build.py images                       # its -small copy */
import { writeFileSync } from 'node:fs';
import { openTab, sleep } from '/Users/kaylapark/Documents/Portfolio/Ai projects/TypeLab/tools/browser/cdp.mjs';

const OUT = process.argv[2], SITE = process.env.SITE || 'http://127.0.0.1:8002', W = 1440, H = 810;
if (!OUT) { console.error('usage: site.mjs <out.png>'); process.exit(1); }
const p = await openTab({ width: W, height: H, skipIntro: false, skipGuide: false });
await p.send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 2, mobile: false });
// the opening plays once a visit (assets/js/intro.js, sessionStorage "home-intro-seen")
await p.send('Page.addScriptToEvaluateOnNewDocument', { source: "try{sessionStorage.setItem('home-intro-seen','1')}catch{}" });
await p.go(`${SITE}/`, 3000);
await p.ev(`(()=>{const s=document.createElement('style');s.textContent='html::-webkit-scrollbar,*::-webkit-scrollbar{display:none!important}html{scrollbar-width:none!important}';document.head.appendChild(s);return 1})()`);
await p.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: W - 2, y: 60 });
await p.ev('document.fonts.ready.then(() => 1)');
await sleep(3000);
writeFileSync(OUT, Buffer.from((await p.send('Page.captureScreenshot', { format: 'png' })).result.data, 'base64'));
console.log(OUT);
await p.close();
process.exit(0);
