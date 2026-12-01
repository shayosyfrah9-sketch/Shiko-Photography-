// Intro stills + A/B: enters the village, then freezes the dolly at given phases. env: URL, LABEL, KIND, PHASES=0,0.4,0.75,1
const { chromium, devices } = require('playwright');
const URL_ = process.env.URL || 'http://localhost:8097/cinematic.html', LABEL = process.env.LABEL || 'cine', KIND = process.env.KIND || 'desktop', OUT = process.env.OUT || __dirname + '/../shots', PH = (process.env.PHASES || '0,0.45,1').split(',').map(Number);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ ...(KIND === 'phone' ? devices['iPhone 13'] : { viewport: { width: 1440, height: 900 } }), serviceWorkers: 'block', locale: 'he-IL' });
  await ctx.route(/open-meteo|wa\.me/, (r) => r.abort());
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message.slice(0, 200)));
  await p.goto(URL_, { waitUntil: 'domcontentloaded', timeout: 90000 }); await p.waitForTimeout(12000);
  const vp = p.viewportSize(); await p.mouse.click(vp.width / 2, vp.height / 2);
  await p.waitForFunction(() => !/gate-on/.test(document.body.className), null, { timeout: 90000 });
  await p.waitForTimeout(9000);
  for (const ph of PH) { await p.evaluate((x) => { if (window.__cine) window.__cine.fix = x; }, ph); await p.waitForTimeout(12000); await p.screenshot({ path: `${OUT}/${LABEL}-${KIND}-intro-${String(ph).replace('.', '')}.png` }); }
  const info = await p.evaluate(() => window.__cine ? { on: window.__cine.on, k: window.__cine.k, motes: window.__cine.motes, ptsVisible: window.__cine.pts && window.__cine.pts.visible, uK: window.__cine.pts && window.__cine.pts.material.uniforms.uK.value } : null);
  console.log(KIND, LABEL, 'errors', errs.length, errs.slice(0, 3).join(' | '), JSON.stringify(info)); await b.close();
})();
