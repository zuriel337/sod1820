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

// #337 / #1470 (ZURIEL 2.12.2026): the follow entries of the Home and the Post are ONE Royal action family. This test renders the REAL components
// (SeriesBell2029 with its sheet, RealityStreamFollow2029, PostActionBar2029, PostFollowInvite2029, PostFollowDialog2029) over the REAL royal2029.css and the
// frame's real palette variables, with only I/O stubbed (Supabase, auth, share, save runtime), in the three presets at 320 / 390 / 1440.
// It measures the computed styles: same bell glyph, same pill, 44px targets, same primary/quiet looks, a visible focus ring, no overflow, state not by colour alone.
// It is LOCAL FIXTURE evidence: acceptance on the live site (Design V2 §14.12, CLAUDE.md §0.6.6) is a separate step.
const require = createRequire(import.meta.url);
let playwright; try { playwright = require("playwright"); } catch { /* optional */ }
const root = fileURLToPath(new URL("..", import.meta.url));

function fixture() {
  const modules = {
    backend: `export const supabase={};export const getNotificationPrefs=async()=>({topics:window.__prefs||[],channels:[]});`,
    auth: `export const useAuth=()=>({user:null,isAdmin:true,verified:false,loading:false});`,
    command: `export async function watchToggle(topic,source,on){window.__calls.push({topic,source,on});window.__prefs=on?[...new Set([...(window.__prefs||[]),topic])]:(window.__prefs||[]).filter(t=>t!==topic);return {topic,following:on};}`,
    tracking: `export const getVisitorId=()=>'fixture-guest';export function track(){}`,
    marketing: `export const trackConversion=()=>{};`,
    push: `export const PUSH_CONFIGURED=false,pushSupported=()=>false,enablePush=async()=>({ok:false});`,
    identity: `import React from 'react';export default function Identity(){return <div>אימות</div>;}`,
    catalog: `export const postFollowCandidates2029=()=>[{k:1}];
      export const fetchPostFollowTargets2029=async()=>[{entityType:'series',state:'ready',topic:'series:dimension-five',kind:'סדרה',label:'מימד חמש'},{entityType:'category',state:'ready',topic:'cat:תיעוד אירועים',kind:'קטגוריה',label:'תיעוד אירועים'}];`,
    shell: `export const use2029Shell=()=>({openWorkspace(){}});export const FrameState=()=>null;export default function Shell(){return null;}`,
    research: `export const useResearch=()=>({cart:[],researchWorkspaceActive:true,addToResearch:()=>true});`,
    share: `export const openBarShare=()=>true;`,
    save: `export const usePersonalSave2029=()=>({phase:'idle',labelState:'idle',notice:'',busy:false,saved:false,save(){},reclaim:0,fix:false});`,
    target: `export const postActionTarget2029=()=>({ref:'posts:1',url:'https://example.test/post/1',title:'פוסט לדוגמה',entity:{type:'post',id:'1'}});export const postActionUnits2029=()=>[];`,
    sync: `export const entityIdentity=e=>JSON.stringify(e),entityRef=e=>String(e?.ref??e?.id??'');`,
    entry: `
      import React,{useSyncExternalStore} from 'react';import {createRoot} from 'react-dom/client';
      import {resolve2029Palette} from '/src/lib/palette2029.js';
      import {postArticleFramePaletteStyle2029,postArticleFrameConstantStyle2029} from '/src/lib/research/postArticleFrame2029.js';
      import SeriesBell2029 from '/src/components/experience2029/SeriesBell2029.jsx';
      import RealityStreamFollow2029 from '/src/components/research/RealityStreamFollow2029.jsx';
      import PostActionBar2029 from '/src/components/experience2029/PostActionBar2029.jsx';
      import PostFollowInvite2029 from '/src/components/experience2029/PostFollowInvite2029.jsx';
      import PostFollowDialog2029 from '/src/components/experience2029/PostFollowDialog2029.jsx';
      import {postFollowOpen,subscribePostFollow} from '/src/lib/research/postFollowOpenStore2029.js';
      import '/src/components/experience2029/royal2029.css';
      import '/src/components/experience2029/homeComposition2029.css';
      window.__calls=[];window.__prefs=[];
      const preset=new URLSearchParams(location.search).get('theme')||'dark';
      const css=postArticleFramePaletteStyle2029(preset)+' '+postArticleFrameConstantStyle2029();
      const style=document.createElement('style');
      style.textContent='html,body{margin:0}*{box-sizing:border-box}.sod29-root{'+css+'background:var(--s29-page);color:var(--s29-ink);min-height:100vh;padding:12px 16px;display:grid;gap:14px;align-content:start}'
        +'.fx h2{margin:0 0 6px;font:700 14px/1.3 var(--s29-font-ui);color:var(--s29-muted)}.fx{display:grid;gap:4px}';
      document.head.append(style);
      const post={id:1,slug:'p',title:'פוסט לדוגמה'};
      function Panel(){const open=useSyncExternalStore(subscribePostFollow,postFollowOpen);return open?<PostFollowDialog2029 post={post}/>:null;}
      createRoot(document.getElementById('root')).render(<div className='sod29-root' data-frame-theme-preset={preset} lang='he' dir='rtl'>
        <section className='fx' data-fx='series-bell'><h2>בית · פעמון סדרה</h2><div className='h29-series-head'><b>מימד חמש</b><SeriesBell2029 seriesKey='dimension-five' label='מימד חמש'/></div></section>
        <section className='fx' data-fx='stream'><h2>בית · זרם המציאות</h2><div className='r29-follow'><RealityStreamFollow2029/></div></section>
        <section className='fx' data-fx='post-bar'><h2>פוסט · שורת הפעולות</h2><PostActionBar2029 projection={{post,sourcePost:post}}/></section>
        <section className='fx' data-fx='post-invite'><h2>פוסט · הזמנה לפני התגובות</h2><PostFollowInvite2029 post={post}/></section>
        <section className='fx r29' data-fx='reference'><h2>ייחוס · משפחת הכפתורים</h2><div className='r29-btn-group'><button type='button' className='r29-btn is-primary'>ראשי</button><button type='button' className='r29-btn is-quiet'>שקט</button></div></section>
        <Panel/>
      </div>);`,
  };
  return { name: "follow-unified-fixture", enforce: "pre", resolveId(source) {
    if (source === "virtual:follow-unified.jsx") return "\0fu:entry";
    const mocks = { "/lib/supabase.js": "backend", "/AuthContext.jsx": "auth", "/commandCenter.js": "command", "/tracking.js": "tracking", "/marketing.js": "marketing", "/push.js": "push",
      "/EmailVerify.jsx": "identity", "/postsCatalog2029Projection.js": "catalog", "/Sod2029Shell.jsx": "shell", "/ResearchProvider.jsx": "research", "/barShare2029.js": "share",
      "/usePersonalSave2029.js": "save", "/postActionTarget2029.js": "target", "/researchSyncState.js": "sync" };
    for (const [suffix, id] of Object.entries(mocks)) if (source.endsWith(suffix)) return "\0fu:" + id;
  }, async load(id) {
    if (!id.startsWith("\0fu:")) return;
    return transformWithOxc(modules[id.slice(4)], "fixture.jsx", { lang: "jsx", jsx: { runtime: "automatic" } });
  } };
}

const BELL_PATH = "M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z";

test("Home and Post follow entries are one Royal action family in three presets (#337 / #1470)", { skip: !playwright, timeout: 240000 }, async () => {
  const output = mkdtempSync(join(tmpdir(), "follow-unified-"));
  const shots = process.env.FOLLOW_UNIFY_SHOTS;
  if (shots) mkdirSync(shots, { recursive: true });
  let server, browser;
  try {
    const result = await build({ root, configFile: false, publicDir: false, logLevel: "error", plugins: [fixture(), react()], build: { outDir: output, emptyOutDir: true, rollupOptions: { input: "virtual:follow-unified.jsx" } } });
    const entry = result.output.find(item => item.isEntry), css = result.output.filter(item => item.fileName.endsWith(".css"));
    const html = `<!doctype html><html lang="he" dir="rtl"><head><meta name="viewport" content="width=device-width,initial-scale=1">${css.map(item => `<link rel="stylesheet" href="/${item.fileName}">`).join("")}</head><body><div id="root"></div><script type="module" src="/${entry.fileName}"></script></body></html>`;
    server = createServer((req, res) => {
      const pathname = new URL(req.url, "http://test").pathname;
      const file = result.output.find(item => "/" + item.fileName === pathname);
      res.setHeader("Content-Type", file ? (extname(pathname) === ".css" ? "text/css" : "text/javascript") : "text/html; charset=utf-8");
      res.end(file ? readFileSync(join(output, file.fileName)) : html);
    });
    await new Promise(done => server.listen(0, "127.0.0.1", done));
    const origin = "http://127.0.0.1:" + server.address().port;
    browser = await playwright.chromium.launch({ ...LOCAL_ONLY, headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
    for (const width of [320, 390, 1440]) for (const theme of ["light", "parchment", "dark"]) {
      const context = await browser.newContext({ viewport: { width, height: 1000 }, reducedMotion: "reduce" }), page = await context.newPage(), errors = [];
      page.on("pageerror", error => errors.push(error.message));
      await page.goto(`${origin}/?theme=${theme}`);
      await page.locator('[data-fx="stream"] .sod29-watch:not([data-state="loading"])').waitFor();
      const label = `${theme}@${width}`;

      // 1. the one bell glyph and the Royal button on every follow entry
      const entries = {
        series: page.locator('[data-fx="series-bell"] button.h29-bell'),
        stream: page.locator('[data-fx="stream"] .sod29-watch > button.sod29-watch-btn'),
        bar: page.locator('[data-fx="post-bar"] button[aria-haspopup="dialog"]:has(svg path[d="' + BELL_PATH + '"])'),
        invite: page.locator('[data-fx="post-invite"] button'),
      };
      for (const [name, locator] of Object.entries(entries)) {
        assert.equal(await locator.count(), 1, `${label} ${name}: one follow control`);
        const probe = await locator.evaluate(node => {
          const s = getComputedStyle(node), box = node.getBoundingClientRect(), path = node.querySelector("svg path");
          return { cls: node.className, d: path?.getAttribute("d"), w: box.width, h: box.height, radius: parseFloat(s.borderTopLeftRadius), font: s.fontFamily, size: parseFloat(s.fontSize),
            hasText: node.textContent.trim().length > 0, ring: s.outlineStyle };
        });
        assert.match(probe.cls, /\br29-btn\b/, `${label} ${name}: the Royal family`);
        assert.equal(probe.d, BELL_PATH, `${label} ${name}: the one bell glyph`);
        assert.ok(probe.h >= 44 && probe.w >= 44, `${label} ${name}: 44px target (${probe.w}x${probe.h})`);
        assert.ok(probe.radius >= 20, `${label} ${name}: a pill (${probe.radius})`);
        if (probe.hasText) assert.ok(probe.size >= 14 && probe.size <= 16, `${label} ${name}: 14-16px text (${probe.size})`);
      }
      assert.equal(await entries.series.textContent().then(text => text.trim()), "", `${label}: a small quiet icon button while you do not follow (its name is in aria-label)`);
      assert.match(await entries.series.getAttribute("aria-label"), /^מעקב אחרי /);
      assert.equal(await entries.series.getAttribute("aria-pressed"), "false");

      // 2. the not-following primary equals the reference primary (computed), the quiet ones equal the reference quiet
      const look = locator => locator.evaluate(node => { const s = getComputedStyle(node); return { bg: s.backgroundImage + "|" + s.backgroundColor, color: s.color, border: s.borderTopColor, height: s.minHeight }; });
      const refPrimary = await look(page.locator('[data-fx="reference"] .is-primary')), refQuiet = await look(page.locator('[data-fx="reference"] .is-quiet'));
      assert.deepEqual(await look(entries.stream), refPrimary, `${label}: not following = the royal-blue primary`);
      assert.deepEqual(await look(entries.bar), refQuiet, `${label}: the Post bell = the quiet button`);
      assert.deepEqual(await look(entries.invite), refQuiet, `${label}: the invitation = the quiet button`);
      assert.deepEqual(await look(entries.series), refQuiet, `${label}: the series bell = the quiet button`);

      // 3. following: the state is a word and a filled bell, never colour alone; same quiet look; the engine is asked once
      await entries.stream.click();
      await page.locator('[data-fx="stream"] .sod29-watch[data-following="true"]').waitFor();
      const followed = await entries.stream.evaluate(node => ({ pressed: node.getAttribute("aria-pressed"), text: node.textContent.trim(), fill: node.querySelector("svg").getAttribute("fill"), cls: node.className }));
      assert.equal(followed.pressed, "true"); assert.match(followed.text, /במעקב|עוקב/); assert.equal(followed.fill, "currentColor"); assert.match(followed.cls, /is-quiet/);
      assert.deepEqual(await look(entries.stream), refQuiet, `${label}: following = the quiet button`);
      assert.deepEqual(await page.evaluate(() => window.__calls.map(call => [call.topic, call.on])), [["stream:reality", true]], `${label}: one request to the one engine`);

      // 4. keyboard focus ring is visible on the Royal controls
      await entries.bar.focus(); await page.keyboard.press("Tab"); await page.keyboard.press("Shift+Tab");
      assert.notEqual(await entries.bar.evaluate(node => getComputedStyle(node).outlineStyle), "none", `${label}: focus ring`);

      // 5. the series bell opens the Post's panel with ONE checkbox row; ticking it makes the bell itself say "עוקב" (no big button, no cancel button)
      await entries.series.click();
      const sheet = page.locator('[data-sheet="series-follow"]');
      await sheet.waitFor();
      await sheet.locator(".r29-check").waitFor();
      assert.equal(await sheet.locator(".sod29-watch, .r29-btn.is-primary:not(:has-text(\"סגירה\"))").count(), 0, `${label}: no big follow button in the series panel`);
      assert.equal(await sheet.locator(".r29-check").count(), 1);
      const rowHeight = await sheet.locator(".r29-check").evaluate(node => node.getBoundingClientRect().height);
      assert.ok(rowHeight >= 44, `${label}: check row ${rowHeight}`);
      await sheet.locator(".r29-check").click();
      await page.waitForFunction(() => window.__calls.some(call => call.topic === "series:dimension-five" && call.on === true));
      if (width === 390 && shots) await page.screenshot({ path: join(shots, `series-sheet-${theme}-390.png`) });
      await page.keyboard.press("Escape");
      await sheet.waitFor({ state: "detached" });
      assert.equal(await page.evaluate(() => document.activeElement?.className.includes("h29-bell")), true, `${label}: focus returns to the bell`);
      await page.waitForFunction(() => document.querySelector('[data-fx="series-bell"] button.h29-bell')?.getAttribute("aria-pressed") === "true");
      assert.equal(await entries.series.textContent().then(text => text.trim()), "במעקב", `${label}: the bell itself says the person follows`);
      assert.equal(await entries.series.evaluate(node => node.querySelector("svg").getAttribute("fill")), "currentColor", `${label}: a filled bell, not colour alone`);

      // 6. the Post panel: checkbox rows (a multiple choice), 44px, the same engine
      await entries.bar.click();
      const panel = page.locator('[data-sheet="post-follow"]');
      await panel.waitFor();
      await panel.locator(".r29-check").nth(1).waitFor();
      const rows = await panel.locator(".r29-check").evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().height));
      assert.ok(rows.length === 2 && rows.every(h => h >= 44), `${label}: check rows ${rows}`);
      await panel.locator(".r29-check").first().click();
      await page.waitForFunction(() => window.__calls.length === 3);
      if (width === 390 && shots) await page.screenshot({ path: join(shots, `post-panel-${theme}-390.png`) });
      await page.keyboard.press("Escape");
      await panel.waitFor({ state: "detached" });

      // 7. layout: no horizontal overflow; every action control sits inside the viewport
      const layout = await page.evaluate(() => ({ overflow: document.documentElement.scrollWidth > innerWidth,
        outside: [...document.querySelectorAll(".sod29-root button")].filter(node => { const b = node.getBoundingClientRect(); return b.left < -0.5 || b.right > innerWidth + 0.5; }).length }));
      assert.deepEqual(layout, { overflow: false, outside: 0 }, `${label}: layout`);
      if (shots && width !== 320) await page.screenshot({ path: join(shots, `actions-${theme}-${width}.png`), fullPage: true });
      assert.deepEqual(errors, [], `${label}: no page errors`);
      await context.close();
    }
  } finally { await browser?.close(); await new Promise(done => server ? server.close(done) : done()); }
});
