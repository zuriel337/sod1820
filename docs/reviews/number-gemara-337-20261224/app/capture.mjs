// Reads only: allowlisted read functions + GET. Records the page's own public responses.
import { createRequire } from 'module';
import fs from 'fs';
const require = createRequire(new URL("../../../../package.json", import.meta.url));
const { chromium } = require('playwright');
const S = process.env.OUT || ".";
const READ_RPC = new Set(['fn_method_profile','fn_number_dossier','fn_number_journey','fn_number_lookup','fn_verses_by_gematria','fn_zero_scale','gematria_method_trace','is_number_indexable','lang_links_list','number_neighbors','posts_by_number_strict','world_group_source_arrivals_v2']);
const browser = await chromium.launch({ proxy: { server: process.env.HTTPS_PROXY, bypass: 'localhost,127.0.0.1' } });
const blocked = new Set();
for (const n of process.argv.slice(2).map(Number)) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  await ctx.route(u => !/^http:\/\/localhost/.test(u.href), route => {
    const req = route.request(), url = new URL(req.url()), m = req.method();
    const fn = url.pathname.match(/\/rest\/v1\/rpc\/([a-z0-9_]+)/)?.[1];
    const sup = url.hostname === 'linswmnnkjxvweumprav.supabase.co';
    const ok = sup && (fn ? READ_RPC.has(fn) : ['GET','HEAD','OPTIONS'].includes(m));
    if (!ok && sup) blocked.add(m + ' ' + (fn || url.pathname));
    return ok ? route.continue() : route.abort();
  });
  const page = await ctx.newPage();
  const net = {};
  page.on('response', async r => {
    const u = new URL(r.url());
    if (u.hostname !== 'linswmnnkjxvweumprav.supabase.co' || !/\/rest\/v1\//.test(u.pathname)) return;
    const name = u.pathname.split('/rest/v1/')[1];
    try { (net[name] ||= []).push({ q: decodeURIComponent(u.search).slice(0, 300), body: await r.json() }); } catch {}
  });
  await page.goto(`http://localhost:4620/number/${n}`, { timeout: 90000 });
  await page.waitForSelector('.rf-reel button[aria-pressed], .sod29-number-page', { timeout: 90000 });
  await page.waitForTimeout(8000);
  const settled = async (expr, method) => {
    await page.waitForFunction(([e, m]) => { const f = window.__fusion; return f && (!e || f.expression === e) && (!m || f.key === m) && !f.loading && !f.methodsLoading && !f.crossingsLoading && f.methods.length; }, [expr, method], { timeout: 30000 });
    await page.waitForTimeout(400);
    return page.evaluate(() => window.__fusion);
  };
  const states = {};
  const first = await settled(null, null);
  states[first.expression + '|' + first.key] = first;
  const phrases = first.expressions.map(r => r.phrase).slice(0, 6);
  for (const phrase of phrases) {
    try {
      let s = first;
      if (phrase !== first.expression) {
        await page.evaluate(p => [...document.querySelectorAll('.rf-reel button[aria-pressed]')].find(x => (x.childNodes[0]?.textContent || '').trim() === p.trim())?.click(), phrase);
        s = await settled(phrase, null); states[phrase + '|' + s.key] = s;
      }
      if (await page.locator('.rf-more[aria-expanded="false"]').count()) await page.locator('.rf-more').evaluate(b => b.click());
      for (const m of s.methods) {
        if (m.methodKey === s.key || m.computedValue == null) continue;
        try {
          await page.locator('.rf-tiles button').nth(s.methods.indexOf(m)).evaluate(b => b.click());
          const t = await settled(phrase, m.methodKey); states[phrase + '|' + t.key] = t;
        } catch (e) { console.log('miss', phrase, m.methodKey); }
      }
      await page.locator('.rf-tiles button').nth(s.methods.findIndex(m => m.methodKey === 'רגיל')).evaluate(b => b.click()); await settled(phrase, 'רגיל');
    } catch (e) { console.log('miss', phrase, e.message.slice(0, 120)); }
  }
  for (let y = 0; y < 20000; y += 600) { await page.evaluate(v => window.scrollTo(0, v), y); await page.waitForTimeout(250); }
  await page.waitForTimeout(3000);
  const text = await page.evaluate(() => document.querySelector('.sod29-number-page')?.innerText || '');
  await page.screenshot({ path: `${S}/live-${n}.png`, fullPage: true });
  fs.writeFileSync(`${S}/capture-${n}.json`, JSON.stringify({ n, first: first.expression + '|' + first.key, states, net, text }));
  console.log(n, 'states', Object.keys(states).length, 'expressions', first.expressions.length, 'total', first.total, 'endpoints', Object.keys(net).join(','));
  await ctx.close();
}
console.log('blocked', [...blocked].join(' ; '));
await browser.close();
