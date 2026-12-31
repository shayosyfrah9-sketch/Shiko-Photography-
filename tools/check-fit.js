// Fit check: phone + computer. Lists every photo that is cropped by more than its frame allows.
// Run: python3 -m http.server 8765 (in repo)  then  node tools/check-fit.js [url]
// A "wide→tall" line with a high max means a wide photo is being cut: fix before merging.
const {chromium,devices}=require('playwright');(async()=>{const b=await chromium.launch();
const base=process.argv[2]||'http://localhost:8765/';
for(const [n,o] of [['m',{...devices['iPhone 13']}],['d',{viewport:{width:1440,height:900}}]]){
const c=await b.newContext(o);await c.addInitScript(()=>sessionStorage.setItem('shk-in','1'));const p=await c.newPage();const e=[];p.on('pageerror',x=>e.push(x.message));
const audit=async(tag)=>{const H=await p.evaluate(()=>document.documentElement.scrollHeight);for(let y=0;y<H;y+=500){await p.evaluate(y=>scrollTo(0,y),y);await p.waitForTimeout(90);}await p.waitForTimeout(1200);
 return p.evaluate(()=>{const out={};const sec=el=>{const s=el.closest('section,header,footer,.pg,.lb,#pg');return s?(s.id||s.className.split(' ')[0]):'?'};
  document.querySelectorAll('img').forEach(i=>{const r=i.getBoundingClientRect();if(r.width<40||!i.naturalWidth)return;const cs=getComputedStyle(i);if(cs.visibility==='hidden'||cs.display==='none')return;const fit=cs.objectFit;if(fit!=='cover')return;if(i.classList.contains('fw'))return;const ar=i.naturalWidth/i.naturalHeight,br=r.width/r.height,loss=1-Math.min(ar,br)/Math.max(ar,br);if(loss<.08)return;const k=sec(i)+' '+(ar>1.15?'wide':ar<.87?'tall':'sq')+'→'+(br>1.15?'wide':br<.87?'tall':'sq');out[k]=out[k]||{n:0,max:0};out[k].n++;out[k].max=Math.max(out[k].max,Math.round(loss*100));});
  return out;});};
await p.goto(base,{waitUntil:'load'});await p.waitForTimeout(1200);console.log(n,'HOME',JSON.stringify(await audit()));
for(const r of ['#/fest','#/fest/ozora','#/sport','#/model/yuval','#/video']){await p.evaluate(h=>location.hash=h,r);await p.waitForTimeout(1200);
 const res=await p.evaluate(()=>{const pg=document.getElementById('pg');return null});
 // scroll the page overlay
 const H=await p.evaluate(()=>{const s=document.getElementById('pg');return s.scrollHeight});for(let y=0;y<H;y+=600){await p.evaluate(y=>document.getElementById('pg').scrollTo(0,y),y);await p.waitForTimeout(80);}await p.waitForTimeout(800);
 console.log(n,r,JSON.stringify(await p.evaluate(()=>{const out={};document.querySelectorAll('#pg img').forEach(i=>{const r=i.getBoundingClientRect();if(r.width<40||!i.naturalWidth)return;const cs=getComputedStyle(i);if(cs.objectFit!=='cover'||i.classList.contains('fw'))return;const ar=i.naturalWidth/i.naturalHeight,br=r.width/r.height,loss=1-Math.min(ar,br)/Math.max(ar,br);if(loss<.08)return;const k=(i.closest('[class]')||i).className.split(' ')[0]+' '+(ar>1.15?'wide':ar<.87?'tall':'sq')+'→'+(br>1.15?'wide':br<.87?'tall':'sq');out[k]=out[k]||{n:0,max:0};out[k].n++;out[k].max=Math.max(out[k].max,Math.round(loss*100));});const bg=[...document.querySelectorAll('#pg .cover')].map(c=>c.getBoundingClientRect().width+'x'+Math.round(c.getBoundingClientRect().height));out.cover=bg;return out;})));}
console.log(n,'errors',e);await c.close();}
await b.close();})();
