// One fresh page per trial, exactly one fastForward(31000), then consecutive evaluate samples of Date.now().
// Mirrors the real test shape: install -> navigate -> fastForward(31000) -> (UI work) -> write stored=now+14d -> read remaining.
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const pw = require('playwright');
const T = Number(process.env.T || 60), K = Number(process.env.K || 40);
const withTimers = process.env.TIMERS !== '0';
const browser = await pw.chromium.launch({ executablePath: process.env.CHROMIUM_PATH, headless: true });
const out = { trials: T, backTrials: 0, rewindsOver14d: 0, worst: 0, examples: [] };
for (let t = 0; t < T; t++) {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await page.clock.install();
  await page.setContent(withTimers ? '<script>setInterval(()=>{},50);setTimeout(()=>{},30000);</script>' : '<p>x</p>');
  await page.clock.fastForward(31000);
  const seq = [];
  let wrote = false, over = 0;
  for (let i = 0; i < K; i++) {
    if (i === 5) { seq.push(await page.evaluate(() => { const n = Date.now(); window.__k = n + 14 * 86400000; return n; })); wrote = true; continue; }
    if (wrote) { const r = await page.evaluate(() => [Date.now(), window.__k - Date.now()]); seq.push(r[0]); if (r[1] > 14 * 86400000) over = Math.max(over, r[1] - 14 * 86400000); }
    else seq.push(await page.evaluate(() => Date.now()));
  }
  let worst = 0; for (let i = 1; i < seq.length; i++) worst = Math.min(worst, seq[i] - seq[i - 1]);
  if (worst < 0) { out.backTrials++; out.worst = Math.min(out.worst, worst); if (out.examples.length < 3) out.examples.push({ t, worst, steps: seq.slice(0, 12).map((x, i) => i ? x - seq[i - 1] : 0) }); }
  if (over > 0) out.rewindsOver14d++;
  await ctx.close();
}
console.log(JSON.stringify(out));
await browser.close();
