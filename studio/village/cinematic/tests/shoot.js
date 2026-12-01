// Screenshots of the village gate + entrance (desktop 1440x900 / phone). env: URL, LABEL, KIND, EXTRA (query), OUT
const { chromium, devices } = require('playwright');
const URL_ = process.env.URL || 'http://localhost:8097/index.html', LABEL = process.env.LABEL || 'before', KIND = process.env.KIND || 'desktop', OUT = process.env.OUT || __dirname + '/../shots';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ ...(KIND === 'phone' ? devices['iPhone 13'] : { viewport: { width: 1440, height: 900 } }), serviceWorkers: 'block', locale: 'he-IL' });
  await ctx.route(/open-meteo|wa\.me/, (r) => r.abort());
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message.slice(0, 200)));
  await p.goto(URL_, { waitUntil: 'domcontentloaded', timeout: 90000 }); await p.waitForTimeout(12000);
  await p.screenshot({ path: `${OUT}/${LABEL}-${KIND}-1-gate.png` });
  const vp = p.viewportSize(); await p.mouse.click(vp.width / 2, vp.height / 2);
  const ok = await p.waitForFunction(() => !/gate-on/.test(document.body.className), null, { timeout: 90000 }).then(() => true).catch(() => false);
  for (const [i, ms] of [[2, 3000], [3, 9000]]) { await p.waitForTimeout(ms); await p.screenshot({ path: `${OUT}/${LABEL}-${KIND}-${i}-entrance.png` }); }
  console.log(KIND, LABEL, 'entered', ok, 'errors', errs.length, errs.slice(0, 3).join(' | ')); await b.close();
})();
