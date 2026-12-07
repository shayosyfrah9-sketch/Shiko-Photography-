const { chromium } = require('playwright');
(async()=>{ const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const ctx=await b.newContext({viewport:{width:1440,height:900},serviceWorkers:'block',locale:'he-IL'}); await ctx.route(/open-meteo|wa\.me/,r=>r.abort());
const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message.slice(0,200)));
await p.goto(process.env.URL,{waitUntil:'domcontentloaded',timeout:90000}); await p.waitForTimeout(12000);
await p.mouse.click(720,450); await p.waitForFunction(()=>!/gate-on/.test(document.body.className),null,{timeout:90000}); await p.waitForTimeout(6000);
await p.evaluate(()=>document.getElementById('hEnter').click()); await p.waitForTimeout(4000);
await p.evaluate(()=>document.querySelectorAll('#hallCards > *')[0].click()); await p.waitForTimeout(9000);
await p.screenshot({path:process.env.OUT}); console.log('errors',errs.length,errs.slice(0,2).join('|')); await b.close(); })();
