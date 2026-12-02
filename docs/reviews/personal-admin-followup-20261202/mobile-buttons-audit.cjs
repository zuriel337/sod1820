// Personal-area mobile button audit (READ-ONLY): synthetic member, every Supabase/API call answered locally, nothing leaves the sandbox. Usage: serve a 2029 build on 127.0.0.1:4173, then node mobile-buttons-audit.cjs <outdir>
const { chromium, devices } = require('/opt/node-tools/node_modules/playwright');
const fs = require('fs');
const OUT = process.argv[2]; fs.mkdirSync(OUT, { recursive: true });
const LOOK = process.argv[3] || '';
const BASE = 'http://127.0.0.1:4173', API = 'https://linswmnnkjxvweumprav.supabase.co', KEY = 'sb-linswmnnkjxvweumprav-auth-token';
const UID = '00000000-0000-4000-8000-0000000000aa';
const user = { id: UID, aud: 'authenticated', role: 'authenticated', email: 'rachel.member@example.invalid', app_metadata: { provider: 'email' }, user_metadata: { full_name: 'רחל לוי' }, created_at: '2026-03-01T00:00:00Z' };
const profile = { id: UID, username: 'rachel', display_name: 'רחל לוי', avatar_url: null, tier: 'free', role: 'user', credits: 120, level: 3, created_at: '2026-03-01T00:00:00Z' };
const self = { state: 'ready', accountAvatar: null, stats: { contributions: 37, saved: 14, follows: 6, days: 41 },
  writer: { state: 'ready', name: 'רחל לוי', bio: 'חוקרת גימטריה ומסורת.', href: '/researcher/rachel-levi', publicVisible: true, avatar: null } };
async function setup(page, preset) {
  await page.addInitScript(({ KEY, user, preset, LOOK }) => {
    const s = { access_token: 'synthetic.test.token', refresh_token: 'r', token_type: 'bearer', expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, user };
    try { localStorage.setItem(KEY, JSON.stringify(s)); localStorage.setItem('sod2029:theme-preset', preset); localStorage.setItem('sod2029:theme-preset-seeded', '1');
      sessionStorage.setItem('sod_guest_signup_popup_dismissed', '1'); if (LOOK) localStorage.setItem('sod2029:personal-look', LOOK); } catch {}
  }, { KEY, user, preset, LOOK });
  await page.route('**/*', route => {
    const u = new URL(route.request().url());
    if (u.origin === BASE) return route.fallback();
    if (u.origin === API) {
      if (u.pathname.startsWith('/rest/v1/rpc/')) return route.fulfill({ status: 200, contentType: 'application/json', body: 'null' });
      return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'content-range': '*/0' }, body: '[]' });
    }
    return route.abort('blockedbyclient');
  });
  await page.route(`${API}/auth/v1/user*`, r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(user) }));
  await page.route(`${API}/rest/v1/users*`, r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(profile) }));
  await page.route(`${API}/rest/v1/profiles*`, r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(profile) }));
  await page.route(`${API}/rest/v1/user_notifications*`, r => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'content-range': '*/3' }, body: '[]' }));
  await page.route(`${API}/rest/v1/rpc/dm_inbox`, r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([{ counterpart: '11111111-1111-4111-8111-111111111111', name: 'דוד כהן', avatar: null, last_body: 'ראיתי את הממצא שלך', last_at: '2026-12-01T09:00:00Z', unread: 2 }]) }));
  await page.route(`${BASE}/api/contributor-self*`, r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(self) }));
  await page.route(u => new URL(u).origin === BASE && !/\.[a-z0-9]+$/i.test(new URL(u).pathname) && !new URL(u).pathname.startsWith('/api/'), async route => {
    if (route.request().resourceType() !== 'document') return route.fallback();
    const r = await page.request.get(`${BASE}/2029.html`); await route.fulfill({ status: 200, headers: { 'content-type': 'text/html; charset=utf-8' }, body: await r.text() });
  });
}
const MODULES = ['research', 'notes', 'public-page', 'page-editor', 'profile', 'messages', 'notifications', 'progress'];
// runs inside the page
const MEASURE = () => {
  const SEL = 'button, a[href], [role="button"], [role="switch"], [role="tab"], input:not([type="hidden"]), select, textarea, summary, [tabindex]:not([tabindex="-1"])';
  const bar = document.querySelector('.sod29-command-island');
  const barR = bar ? bar.getBoundingClientRect() : null;
  const vis = el => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && cs.opacity !== '0'; };
  const label = el => (el.getAttribute('aria-label') || el.innerText || el.value || el.getAttribute('title') || el.placeholder || '').replace(/\s+/g, ' ').trim().slice(0, 48);
  const items = [...document.querySelectorAll(SEL)].filter(vis).map(el => {
    const r = el.getBoundingClientRect();
    const cls = (el.className && el.className.baseVal === undefined ? el.className : '') || '';
    return { tag: el.tagName.toLowerCase(), role: el.getAttribute('role') || '', type: el.getAttribute('type') || '', label: label(el), cls: String(cls).slice(0, 90),
      x: Math.round(r.left), y: Math.round(r.top + scrollY), w: Math.round(r.width), h: Math.round(r.height), top: Math.round(r.top), bottom: Math.round(r.bottom),
      inBar: !!(bar && bar.contains(el)), isBar: el === bar, inline: el.tagName === 'A' && getComputedStyle(el).display === 'inline',
      r29: /\br29-(btn|chip|check|coin)\b/.test(String(cls)), underBar: !!(barR && !(bar && bar.contains(el)) && r.bottom > barR.top && r.top < barR.bottom && r.right > barR.left && r.left < barR.right) };
  });
  return { vw: innerWidth, vh: innerHeight, bar: barR ? { top: Math.round(barR.top), h: Math.round(barR.height), left: Math.round(barR.left), right: Math.round(barR.right) } : null, items };
};
function analyse(m) {
  const flags = [];
  const main = m.items.filter(i => !i.inBar && !i.isBar);
  for (const i of main) {
    if (i.inline) continue;
    const small = (i.h < 44 || i.w < 44) && !(i.tag === 'input' && ['checkbox', 'radio'].includes(i.type)) ;
    if (small) flags.push({ kind: 'target<44px', label: i.label || `[${i.tag}${i.type ? ':' + i.type : ''}]`, w: i.w, h: i.h, cls: i.cls });
    if (i.w > m.vw * 0.97 && i.h > 64 && i.tag !== 'textarea') flags.push({ kind: 'oversize-block', label: i.label, w: i.w, h: i.h, cls: i.cls });
    if (!i.r29 && ['button'].includes(i.tag)) flags.push({ kind: 'not-royal-family', label: i.label || '[icon]', w: i.w, h: i.h, cls: i.cls });
    if (i.underBar) flags.push({ kind: 'overlaps-bottom-bar', label: i.label, w: i.w, h: i.h, cls: i.cls });
  }
  const seen = {};
  for (const i of main) { if (!i.label || i.inline) continue; const k = i.label; (seen[k] = seen[k] || []).push(i); }
  for (const [k, v] of Object.entries(seen)) if (v.length > 1) flags.push({ kind: 'duplicate-label', label: k, count: v.length, cls: v.map(x => x.cls.split(' ')[0]).join('|') });
  for (let a = 0; a < main.length; a++) for (let b = a + 1; b < main.length; b++) {
    const A = main[a], B = main[b];
    if (A.inline || B.inline) continue;
    const ox = Math.min(A.x + A.w, B.x + B.w) - Math.max(A.x, B.x), oy = Math.min(A.y + A.h, B.y + B.h) - Math.max(A.y, B.y);
    if (ox > 4 && oy > 4 && !(A.x <= B.x && A.x + A.w >= B.x + B.w && A.y <= B.y && A.y + A.h >= B.y + B.h) && !(B.x <= A.x && B.x + B.w >= A.x + A.w && B.y <= A.y && B.y + B.h >= A.y + A.h))
      flags.push({ kind: 'buttons-overlap', label: `${A.label} ⟷ ${B.label}`, ox, oy });
  }
  return { n: main.length, bar: m.bar, barItems: m.items.filter(i => i.inBar && !i.isBar).map(i => ({ label: i.label, w: i.w, h: i.h })), flags, items: main.map(i => ({ label: i.label, tag: i.tag, w: i.w, h: i.h, cls: i.cls.split(' ').slice(0, 3).join(' '), r29: i.r29 })) };
}
async function lastBlocked(page) {
  // scroll to the very end (window or the largest inner scroller) and report interactive items still covered by the fixed bar
  return page.evaluate(async () => {
    const scrollers = [document.scrollingElement, ...[...document.querySelectorAll('*')].filter(e => e.scrollHeight > e.clientHeight + 40 && /auto|scroll/.test(getComputedStyle(e).overflowY) && e.clientHeight > 200)];
    let best = scrollers[0]; for (const s of scrollers) if (s && s.scrollHeight - s.clientHeight > (best.scrollHeight - best.clientHeight)) best = s;
    best.scrollTop = best.scrollHeight; await new Promise(r => setTimeout(r, 500));
    const bar = document.querySelector('.sod29-command-island'); const bR = bar ? bar.getBoundingClientRect() : null;
    const els = [...document.querySelectorAll('button, a[href], [role="button"], input, select, textarea')].filter(el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && !(bar && bar.contains(el)); });
    const last = els.map(el => ({ el, r: el.getBoundingClientRect() })).sort((a, b) => b.r.bottom - a.r.bottom)[0];
    const cover = bR && last ? Math.round(Math.max(0, last.r.bottom - bR.top)) : null;
    return { scrollableMax: best.scrollHeight - best.clientHeight, lastLabel: last ? (last.el.getAttribute('aria-label') || last.el.innerText || '').trim().slice(0, 40) : null, lastBottom: last ? Math.round(last.r.bottom) : null, barTop: bR ? Math.round(bR.top) : null, lastItemOverBar_px: cover };
  });
}
(async () => {
  const browser = await chromium.launch();
  const result = {};
  for (const devName of ['iPhone 13']) {
    for (const preset of ['dark']) {
      for (const mod of MODULES) {
        const ctx = await browser.newContext({ ...devices[devName], locale: 'he-IL' });
        const page = await ctx.newPage(); await setup(page, preset);
        const key = `${devName}|${preset}|me/${mod}`;
        try {
          await page.goto(`${BASE}/2029/me/${mod}`, { waitUntil: 'domcontentloaded' });
          await page.waitForTimeout(5500);
          const top = analyse(await page.evaluate(MEASURE));
          for (let i=0;i<14;i++){ await page.mouse.wheel(0, 700); await page.waitForTimeout(120);} await page.waitForTimeout(600);
          const end = await page.evaluate(() => { const bar=document.querySelector('.sod29-command-island'); const bR=bar?bar.getBoundingClientRect():null; const els=[...document.querySelectorAll('button, a[href], [role="button"], input, select, textarea')].filter(el=>{const r=el.getBoundingClientRect();return r.width>0&&r.height>0&&!(bar&&bar.contains(el))&&r.top<innerHeight+2000;}); const vis=els.map(el=>({el,r:el.getBoundingClientRect()})).filter(x=>x.r.bottom>0).sort((a,b)=>b.r.bottom-a.r.bottom); const last=vis[0]; const lastIn=vis.filter(x=>x.r.bottom<=innerHeight)[0]; return {vh:innerHeight, barTop:bR?Math.round(bR.top):null, lowestItem:last?(last.el.getAttribute('aria-label')||last.el.innerText||'').trim().slice(0,30):null, lowestBottom:last?Math.round(last.r.bottom):null, coveredBy_px: bR&&last?Math.round(Math.max(0,last.r.bottom-bR.top)):null}; });
          if (preset==='dark' && devName==='iPhone 13') await page.screenshot({ path: `${OUT}/${mod}-iphone13-dark-END.png` });
          const after = analyse(await page.evaluate(MEASURE));
          result[key] = { top, end, afterScrollFlags: after.flags.filter(f => f.kind === 'overlaps-bottom-bar') };
          if (preset === 'dark' && devName === 'iPhone 13') await page.screenshot({ path: `${OUT}/${mod}-iphone13-dark.png` });
        } catch (e) { result[key] = { error: String(e).slice(0, 160) }; }
        await ctx.close();
      }
    }
    // the personal panel (opened from the frame) on home
    const ctx = await browser.newContext({ ...devices[devName], locale: 'he-IL' });
    const page = await ctx.newPage(); await setup(page, 'dark');
    const key = `${devName}|dark|panel`;
    try {
      await page.goto(`${BASE}/2029`, { waitUntil: 'domcontentloaded' }); await page.waitForTimeout(6000);
      const b = page.locator('.sod29-header-workspace:visible, .sod29-sidebar-workspace:visible').first();
      await b.click({ timeout: 10000 }); await page.waitForTimeout(2500);
      const top = analyse(await page.evaluate(MEASURE)); const end = await lastBlocked(page);
      result[key] = { top, end }; if (devName === 'iPhone 13') await page.screenshot({ path: `${OUT}/panel-iphone13-dark.png` });
    } catch (e) { result[key] = { error: String(e).slice(0, 160) }; }
    await ctx.close();
  }
  await browser.close();
  fs.writeFileSync(`${OUT}/audit.json`, JSON.stringify(result, null, 1));
  for (const [k, v] of Object.entries(result)) {
    if (v.error) { console.log(k, 'ERROR', v.error); continue; }
    const c = {}; for (const f of v.top.flags) c[f.kind] = (c[f.kind] || 0) + 1;
    console.log(k, 'n=' + v.top.n, 'end:', JSON.stringify(v.end));
  }
})();
