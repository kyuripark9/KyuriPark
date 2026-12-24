import {createRequire} from 'module';
const r=createRequire(new URL('../../site/package.json',import.meta.url));
const {chromium}=r('playwright-core');const [,,shape,...ids]=process.argv;
const b=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio']});
for(const id of ids){const p=await b.newPage({viewport:{width:600,height:800},deviceScaleFactor:2});
await p.goto('http://localhost:4330/prototypes/clack/fonts/OFL.txt');
await p.evaluate(()=>{document.documentElement.style.cssText='margin:0;height:100%;overflow:hidden';document.body.style.cssText='margin:0;height:100%';document.body.innerHTML='<iframe id="f" src="/prototypes/clack/index.html?agent=panel" style="display:block;border:0;width:100%;height:100%"></iframe>'});
await p.waitForFunction(()=>document.getElementById('f').contentWindow.__clack);
const f=p.frames().find(f=>/clack\/index/.test(f.url()));
await f.evaluate(id=>{window.__clack.set({sound:id});const s=document.createElement('style');s.textContent='.app,.cursor,.haze{visibility:hidden!important}';document.head.append(s)},id);
await p.waitForTimeout(2500);
await f.evaluate(async shape=>{
 const line=(a,b,n)=>Array.from({length:n},(_,i)=>[a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n]);
 const poly=(pts,step)=>pts.slice(1).flatMap((b,i)=>line(pts[i],b,Math.max(2,Math.round(Math.hypot(b[0]-pts[i][0],b[1]-pts[i][1])/step)))).concat([pts.at(-1)]);
 const arc=(cx,cy,rx,ry,a0,a1,n)=>Array.from({length:n+1},(_,i)=>{const t=a0+(a1-a0)*i/n;return[cx+rx*Math.cos(t),cy+ry*Math.sin(t)]});
 const T=Math.PI*2, spiral=(cx,cy,R)=>Array.from({length:60},(_,i)=>{const u=i/59;return[cx+R*u*Math.cos(u*T*2.5),cy+R*u*Math.sin(u*T*2.5)]});
 const SH={glass:[poly([[140,150],[460,150],[140,600],[460,600],[140,150]],10)],
  dots:[spiral(130,370,34),spiral(300,370,34),spiral(470,370,34)],
  ring:[arc(300,360,185,185,-T/4,T*.76,130),spiral(300,360,30)]};
 for(const k in SH)SH[k];const strokes=SH[shape];
 let id=50;for(const s of strokes){id++;for(const [x,y] of s){dispatchEvent.call(document.body,new PointerEvent('pointermove',{bubbles:true,pointerId:id,pointerType:'mouse',clientX:x,clientY:y}));await new Promise(r=>setTimeout(r,11))}
  document.dispatchEvent(new PointerEvent('pointerleave',{pointerId:id}))}},shape);
await p.waitForTimeout(150);await p.screenshot({path:`sh-${shape}-${id}.jpg`,type:'jpeg',quality:93});await p.close()}
await b.close();
