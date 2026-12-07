// Fake-clock monotonicity probe: Playwright page.clock.install() + fastForward, sampled through separate page.evaluate round-trips.
// Pure Playwright (no application code). Reports every backward step of Date.now() seen by consecutive evaluates.
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const pw = require('playwright');
const N = Number(process.env.N || 400);
const browser = await pw.chromium.launch({ executablePath: process.env.CHROMIUM_PATH, headless: true });
const ctx = await browser.newContext();
const page = await ctx.newPage();
await page.clock.install();
await page.setContent('<script>setInterval(()=>{},50);setTimeout(()=>{},30000);requestAnimationFrame(function f(){requestAnimationFrame(f)});</script>');
let prev = await page.evaluate(() => Date.now());
let back = [], maxBack = 0, ff = 0, same = 0, total = 0;
const rec = (tag, now) => { total++; if (now < prev) { back.push({ tag, d: now - prev }); maxBack = Math.min(maxBack, now - prev); } else if (now === prev) same++; prev = now; };
for (let i = 0; i < N; i++) {
  rec('pre', await page.evaluate(() => Date.now()));
  await page.clock.fastForward(31000); ff++;
  rec('post-ff', await page.evaluate(() => Date.now()));
  rec('post-ff2', await page.evaluate(() => Date.now()));
  // mimic: act in the page, then read time (click -> write -> read)
  const pair = await page.evaluate(() => { const a = Date.now(); window.__k = a + 14 * 86400000; return [a, window.__k - Date.now()]; });
  if (pair[1] > 14 * 86400000) back.push({ tag: 'intra-evaluate remaining>14d', d: pair[1] - 14 * 86400000 });
  const r2 = await page.evaluate(() => window.__k - Date.now());
  if (r2 > 14 * 86400000) back.push({ tag: 'cross-evaluate remaining>14d', d: r2 - 14 * 86400000 });
}
console.log(JSON.stringify({ iterations: N, fastForwards: ff, samples: total, equalSteps: same, backwardSteps: back.length, maxBackMs: maxBack, first: back.slice(0, 5) }));
await browser.close();
