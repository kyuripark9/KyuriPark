// Clack's page, the row of three: one wave drawn across a material, captured from the playable itself. From site/, dev server up:
//   BASE=http://localhost:4322 node ../tools/clack/waves.mjs soap cyano sugar
// Writes mat-<id>.jpg (2808 x 1484) here; wave-1..3.jpg are 909 px wide cuts of soap, cyano and sugar at x = 0, 949 and 1899.
import {createRequire} from 'module';import path from 'path';
const BASE=process.env.BASE??'http://localhost:4322';
const r=createRequire(path.join(process.cwd(),'package.json'));
const {chromium}=r('playwright-core');const ids=process.argv.slice(2);
const b=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio']});
for(const id of ids){const p=await b.newPage({viewport:{width:1404,height:742},deviceScaleFactor:2});
await p.goto(BASE+'/prototypes/clack/fonts/OFL.txt');
await p.evaluate(()=>{document.documentElement.style.cssText='margin:0;height:100%;overflow:hidden';document.body.style.cssText='margin:0;height:100%';document.body.innerHTML='<iframe id="f" src="/prototypes/clack/index.html?agent=panel" style="display:block;border:0;width:100%;height:100%"></iframe>'});
await p.waitForFunction(()=>document.getElementById('f').contentWindow.__clack);
const f=p.frames().find(f=>/clack\/index/.test(f.url()));
const got=await f.evaluate(id=>{window.__clack.set({sound:id});const s=document.createElement('style');s.textContent='.app,.cursor,.haze{visibility:hidden!important}';document.head.append(s)},id);
await p.waitForTimeout(3000);
const n=90,t0=Date.now();for(let i=0;i<=n;i++){const u=i/n;await p.mouse.move(-20+1444*u,371-230*Math.sin(u*Math.PI*2)*(1-.25*u));const w=t0+i*18-Date.now();if(w>0)await p.waitForTimeout(w)}
await p.screenshot({path:`mat-${id}.jpg`,type:'jpeg',quality:92});await p.close()}
await b.close();
