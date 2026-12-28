import { LOCAL_ONLY } from "./helpers/localNetworkOnly.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { createServer } from "node:http";
import { mkdtempSync, readFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, extname } from "node:path";
import { fileURLToPath } from "node:url";
import { build, transformWithOxc } from "vite";
import react from "@vitejs/plugin-react";

// The REAL "חדש בעולם" section (DiscoveryWorldActivity) over the real model (discoveryModel), the real royal2029.css / discoveryCenter2029.css and the palette
// variables. The two network modules are stubbed; nothing else is. Newest first, both calendars, credit, new vs historical in words and badge,
// exact links, 44px targets, no overflow in the three presets at 320 / 390 / 1440.
const require = createRequire(import.meta.url);
let playwright; try { playwright = require("playwright"); } catch { /* optional */ }
const root = fileURLToPath(new URL("..", import.meta.url));

function fixture() {
  const entry = `
    import React from 'react';import {createRoot} from 'react-dom/client';import {BrowserRouter} from 'react-router-dom';
    import {postArticleFramePaletteStyle2029,postArticleFrameConstantStyle2029} from '/src/lib/research/postArticleFrame2029.js';
    import {DiscoveryWorldActivity} from '/src/components/experience2029/DiscoveryCenter2029.jsx';
    import {discoveryModel} from '/src/lib/research/discoveryCenter2029.js';
    import '/src/components/experience2029/royal2029.css';
    const preset=new URLSearchParams(location.search).get('theme')||'dark';
    const id=n=>'10000000-0000-0000-0000-00000000000'+n;
    const items=[
      {id:id(1),finding_id:id(1),kind:'attachment',type:'gematria',source:'research',at:'2026-12-01T20:15:49Z',source_at:'2026-08-25T19:47:05Z',phrase:'השגחה פרטית',value:1020,method:'רגיל',credit_name:'צבי (OPOC)',credit_slug:'tzvi-opoc'},
      {id:id(2),finding_id:id(2),kind:'discovery',type:'gematria',source:'research',at:'2026-11-20T13:38:58Z',source_at:'2026-10-26T10:12:07Z',phrase:'כל יצא צבא בישראל',value:787,method:'רגיל',credit_name:'צבי (OPOC)',credit_slug:'tzvi-opoc'},
      {id:id(3),finding_id:id(3),kind:'discovery',type:'cipher',source:'cipher',slug:'שממשיח-72',at:'2026-11-09T10:00:00Z',phrase:'שממשיח',value:72,credit_name:'sod1820',credit_slug:null},
      {id:id(4),finding_id:id(4),kind:'discovery',type:'future_kind',source:'research',at:'2026-11-08T10:00:00Z',phrase:'ממצא מסוג שנוסף בעתיד עם כותרת ארוכה מאוד שצריכה לרדת שורה בלי לגלוש מהכרטיס',value:null},
      {id:id(5),finding_id:id(5),kind:'discovery',type:'cipher',source:'cipher',slug:'יצחק-רבין-4772',at:'2026-11-07T10:00:00Z',phrase:'יצחק רבין',value:4772,credit_name:'יניב לוי',credit_slug:'yaniv-levi'},
      {id:id(6),finding_id:id(6),kind:'discovery',type:'gematria',source:'research',at:'2026-11-06T10:00:00Z',phrase:'מזבח הזהב',value:76,method:'רגיל'},
    ];
    const model=discoveryModel({world_activity:{items,periods:{total:{discovery:5,attachment:1}}}});
    const style=document.createElement('style');
    style.textContent='html,body{margin:0}*{box-sizing:border-box}.sod29-root{'+postArticleFramePaletteStyle2029(preset)+' '+postArticleFrameConstantStyle2029()+'background:var(--s29-page);color:var(--s29-ink);min-height:100vh;padding:12px 16px;display:grid;grid-template-columns:minmax(0,1fr);align-content:start}';
    document.head.append(style);
    createRoot(document.getElementById('root')).render(<BrowserRouter><div className='sod29-root' data-frame-theme-preset={preset} dir='rtl' lang='he'><DiscoveryWorldActivity items={model.worldActivity.items}/></div></BrowserRouter>);`;
  // Only the two imports the section itself makes are stubbed (its reader's client and its auth hook); every other module is real.
  const stubs = {
    "supabase.js": ["discoveryCenter2029.js", "export const supabase = { rpc: async () => ({ data: null, error: null }) };"],
    "AuthContext.jsx": ["DiscoveryCenter2029.jsx", "export const useAuth = () => ({ user: null, isAdmin: false });"],
  };
  return { name: "world-activity-fixture", enforce: "pre",
    resolveId(source, importer) {
      if (source === "virtual:wa.jsx") return "\0wa:entry";
      for (const [name, [owner]] of Object.entries(stubs)) if (source.endsWith("/" + name) && importer && importer.endsWith("/" + owner)) return "\0stub:" + name;
    },
    async load(id) {
      if (id === "\0wa:entry") return transformWithOxc(entry, "fixture.jsx", { lang: "jsx", jsx: { runtime: "automatic" } });
      if (id.startsWith("\0stub:")) return stubs[id.slice(6)][1];
    } };
}

test("the world section tells new from historical, credits the researcher and links to the exact finding", { skip: !playwright, timeout: 240000 }, async () => {
  const output = mkdtempSync(join(tmpdir(), "world-activity-"));
  const shots = process.env.WORLD_ACTIVITY_SHOTS; if (shots) mkdirSync(shots, { recursive: true });
  let server, browser;
  try {
    const result = await build({ root, configFile: false, publicDir: false, logLevel: "error", plugins: [fixture(), react()], build: { outDir: output, emptyOutDir: true, rollupOptions: { input: "virtual:wa.jsx" } } });
    const entry = result.output.find(item => item.isEntry), css = result.output.filter(item => item.fileName.endsWith(".css"));
    const html = `<!doctype html><html lang="he" dir="rtl"><head><meta name="viewport" content="width=device-width,initial-scale=1">${css.map(item => `<link rel="stylesheet" href="/${item.fileName}">`).join("")}</head><body><div id="root"></div><script type="module" src="/${entry.fileName}"></script></body></html>`;
    server = createServer((req, res) => { const pathname = new URL(req.url, "http://test").pathname, file = result.output.find(item => "/" + item.fileName === pathname);
      res.setHeader("Content-Type", file ? (extname(pathname) === ".css" ? "text/css" : "text/javascript") : "text/html; charset=utf-8"); res.end(file ? readFileSync(join(output, file.fileName)) : html); });
    await new Promise(done => server.listen(0, "127.0.0.1", done));
    const origin = "http://127.0.0.1:" + server.address().port;
    browser = await playwright.chromium.launch({ ...LOCAL_ONLY, headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
    for (const width of [320, 390, 1440]) for (const theme of ["light", "parchment", "dark"]) {
      const label = `${theme}@${width}`;
      const context = await browser.newContext({ viewport: { width, height: 900 } }), page = await context.newPage(), errors = [];
      page.on("pageerror", error => errors.push(error.message));
      await page.goto(`${origin}/?theme=${theme}`);
      const rows = page.locator("[data-discovery-world-activity] .dc29-world-list > li");
      await rows.first().waitFor();
      assert.equal(await rows.count(), 5, `${label}: five rows first`);
      assert.deepEqual(await rows.evaluateAll(nodes => nodes.map(n => n.querySelector("strong").textContent)),
        ["השגחה פרטית", "כל יצא צבא בישראל", "שממשיח", "ממצא מסוג שנוסף בעתיד עם כותרת ארוכה מאוד שצריכה לרדת שורה בלי לגלוש מהכרטיס", "יצחק רבין"], `${label}: newest first`);
      const first = rows.nth(0), second = rows.nth(1);
      assert.equal(await first.getAttribute("data-world-activity-kind"), "attachment");
      assert.match(await first.locator(".r29-badge").textContent(), /חומר היסטורי שחובר לעץ/);
      assert.match(await second.locator(".r29-badge").textContent(), /גילוי חדש/);
      // Both calendars, always visible: the Hebrew date with its month and the Gregorian date, then the relative addition.
      const dated = await first.locator(".dc29-world-dates time").first().textContent();
      assert.match(dated, /[א-ת]/, `${label}: Hebrew date`);
      assert.match(dated, /\b\d{1,2}\.\d{1,2}\.2026\b|\b2026\b/, `${label}: Gregorian date`);
      assert.match(await first.locator(".dc29-world-dates").textContent(), /חובר לעץ/);
      assert.match(await first.locator(".dc29-world-dates small").textContent(), /מועד המקור/);
      assert.match(await second.locator(".dc29-world-dates").textContent(), /נוסף/);
      assert.match(await first.locator(".dc29-world-meta").textContent(), /מאת/);
      assert.match(await first.locator(".dc29-world-meta a").getAttribute("href"), /^\/community\/researcher\/tzvi-opoc$/);
      assert.equal(await first.locator(".dc29-world-finding").getAttribute("href"), "/world?finding=10000000-0000-0000-0000-000000000001#finding-10000000-0000-0000-0000-000000000001");
      assert.equal(await rows.nth(2).locator(".dc29-world-finding").getAttribute("href"), "/codes/%D7%A9%D7%9E%D7%9E%D7%A9%D7%99%D7%97-72", `${label}: a cipher links to its own page`);
      assert.match(await rows.nth(2).locator(".dc29-world-meta").textContent(), /צופן/);
      assert.match(await rows.nth(2).locator(".dc29-world-meta").textContent(), /תוכן האתר/, `${label}: the site account is a source, not a person`);
      assert.match(await rows.nth(3).locator(".dc29-world-meta").textContent(), /ממצא מחקר/, `${label}: an unknown future type is generic`);
      for (const box of await rows.locator(".dc29-world-finding").evaluateAll(nodes => nodes.map(n => n.getBoundingClientRect().height))) assert.ok(box >= 44, `${label}: target ${box}`);
      await page.getByRole("button", { name: "לעוד גילויים וחיבורים" }).click();
      assert.equal(await rows.count(), 6, `${label}: expands to all`);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, `${label}: no overflow`);
      if (shots && width !== 320) await page.screenshot({ path: join(shots, `world-activity-${theme}-${width}.png`), fullPage: true });
      assert.deepEqual(errors, [], `${label}: no page errors`);
      await context.close();
    }
  } finally { await browser?.close(); await new Promise(done => server ? server.close(done) : done()); }
});
