// Snapshot the parts of the current number page that sit below the number stage. Reads only.
import { createRequire } from 'module';
import fs from 'fs';
const require = createRequire(new URL('../../../../package.json', import.meta.url));
const { chromium } = require('playwright');
const S = process.env.CAPTURE_DIR || '.';   // where the capture files are written
const BASE = process.env.BASE || 'http://localhost:4620';   // a local build of main with instrument.patch applied
const browser = await chromium.launch({ proxy: { server: process.env.HTTPS_PROXY, bypass: 'localhost,127.0.0.1' }, args: ['--ignore-certificate-errors'] });
const out = {};
for (const n of [358, 878]) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.route(u => !/^http:\/\/localhost/.test(u.href), route => {
    const req = route.request(), url = new URL(req.url()), fn = url.pathname.match(/\/rest\/v1\/rpc\/([a-z0-9_]+)/)?.[1];
    const ok = url.hostname === 'linswmnnkjxvweumprav.supabase.co' && !(fn && /ingest|track|link_identity|notification|record|save|insert|update|delete|mark|ping/.test(fn))
      && (['GET', 'HEAD', 'OPTIONS'].includes(req.method()) || (req.method() === 'POST' && fn));
    return ok ? route.continue() : route.abort();
  });
  const page = await ctx.newPage();
  await page.goto(`${BASE}/number/${n}`, { timeout: 90000 });
  await page.waitForSelector('.rf-reel button[aria-pressed]', { timeout: 90000 });
  await page.waitForTimeout(6000);
  for (let y = 0; y < 20000; y += 500) { await page.evaluate(v => window.scrollTo(0, v), y); await page.waitForTimeout(350); }
  await page.waitForTimeout(4000);
  out[n] = await page.evaluate(() => {
    const parts = [...document.querySelectorAll('.sod29-number-page > .sod29-section, .sod29-number-page > .sod29-lw')];
    return {
      html: parts.map(p => p.outerHTML),
      heads: [...document.querySelectorAll('.sod29-lw-section')].map(e => e.id + ':' + Math.round(e.getBoundingClientRect().height) + ':' + (e.querySelector('h2,h3')?.textContent || '')),
      images: parts.flatMap(p => [...p.querySelectorAll('img')].map(i => i.currentSrc || i.src)),
      frames: parts.reduce((a, p) => a + p.querySelectorAll('iframe,video').length, 0),
      text: parts.map(p => p.innerText).join('\n').length,
    };
  });
  console.log(n, JSON.stringify({ parts: out[n].html.map(h => h.length), heads: out[n].heads, images: out[n].images.length, sample: out[n].images.slice(0, 4), frames: out[n].frames, text: out[n].text }));
  await ctx.close();
}
fs.writeFileSync(S + '/lower.json', JSON.stringify(out));
await browser.close();
