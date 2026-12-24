// Capture the real number page's own data for many expression+method states. Reads only.
import { createRequire } from 'module';
import fs from 'fs';
const require = createRequire(new URL('../../../../package.json', import.meta.url));
const { chromium } = require('playwright');
const S = process.env.CAPTURE_DIR || '.';   // where the capture files are written
const BASE = process.env.BASE || 'http://localhost:4620';   // a local build of main with instrument.patch applied
const browser = await chromium.launch({ proxy: { server: process.env.HTTPS_PROXY, bypass: 'localhost,127.0.0.1' }, args: ['--ignore-certificate-errors'] });
const DEEP = 6; // expressions that get every method

for (const n of [358, 878]) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  await ctx.route(u => !/^http:\/\/localhost/.test(u.href), route => {
    const req = route.request(), url = new URL(req.url());
    const fn = url.pathname.match(/\/rest\/v1\/rpc\/([a-z0-9_]+)/)?.[1];
    const ok = url.hostname === 'linswmnnkjxvweumprav.supabase.co'
      && !(fn && /ingest|track|link_identity|notification|record|save|insert|update|delete|mark|ping/.test(fn))
      && (req.method() === 'GET' || req.method() === 'HEAD' || req.method() === 'OPTIONS' || (req.method() === 'POST' && fn));
    return ok ? route.continue() : route.abort();
  });
  const page = await ctx.newPage();
  await page.goto(`${BASE}/number/${n}`, { timeout: 90000 });
  await page.waitForSelector('.rf-reel button[aria-pressed]', { timeout: 90000 });
  const states = {}, key = s => s.expression + '|' + s.key;
  const settled = async (expr, method) => {
    await page.waitForFunction(([e, m]) => { const f = window.__fusion; return f && (!e || f.expression === e) && (!m || f.key === m) && !f.loading && !f.methodsLoading && !f.crossingsLoading && f.methods.length; }, [expr, method], { timeout: 20000 });
    await page.waitForTimeout(350);
    return page.evaluate(() => window.__fusion);
  };
  await page.waitForTimeout(5000);
  const first = await settled(null, null);
  states[key(first)] = first;
  const phrases = first.expressions.map(r => r.phrase);
  let misses = 0;
  const pick = async phrase => {
    const found = await page.evaluate(p => { const b = [...document.querySelectorAll('.rf-reel button[aria-pressed]')].find(x => (x.childNodes[0]?.textContent || '').trim() === p.trim()); b?.click(); return !!b; }, phrase);
    if (!found) throw new Error('not in reel: ' + phrase);
    const s = await settled(phrase, null); states[key(s)] = s; return s;
  };
  const order = [first.expression, ...phrases.filter(p => p !== first.expression)];
  for (const [i, phrase] of order.entries()) {
    try {
      let s = i === 0 ? first : await pick(phrase);
      console.log(n, i, 'ok', s.key);
      if (i >= DEEP) continue;
      if (await page.locator('.rf-more[aria-expanded="false"]').count()) await page.locator('.rf-more').evaluate(b => b.click());
      for (const m of s.methods) {
        if (m.methodKey === s.key || m.computedValue == null) continue;
        const at = s.methods.indexOf(m);
        try {
          await page.locator('.rf-tiles button').nth(at).evaluate(b => b.click());
          const t = await settled(phrase, m.methodKey); states[key(t)] = t;
        } catch (e) { misses++; console.log('miss', phrase, m.methodKey, e.message.slice(0, 80)); }
      }
      const back = s.methods.findIndex(m => m.methodKey === 'רגיל');
      await page.locator('.rf-tiles button').nth(back).evaluate(b => b.click()); await settled(phrase, 'רגיל');
      console.log(n, i, 'deep', Object.keys(states).length);
    } catch (e) { misses++; console.log('miss', phrase, e.message.slice(0, 120)); }
  }
  const extra = await page.evaluate(() => ({
    deep: [...document.querySelectorAll('.rf-deep > *')].map(e => e.outerHTML),
    inspector: document.querySelector('.rf-parts .sod29-number-v10-calculation-card')?.outerHTML || null,
    actions: document.querySelector('.sod29-research-actions, [class*="research-actions"]')?.outerHTML || null,
  }));
  fs.writeFileSync(`${S}/capture-${n}.json`, JSON.stringify({ n, first: key(first), states, extra }));
  console.log(n, 'done', Object.keys(states).length, 'misses', misses);
  await ctx.close();
}
await browser.close();
