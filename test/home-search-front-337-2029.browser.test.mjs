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
import { HOME_SEARCH_SCOPES, homeSearchHref } from "../src/lib/homeSearch2029.js";

// ZURIEL 2.12.2026: the Home opening has no tagline, its search chooses where to look (posts / number or phrase / calculator), and the front halls are royal-blue glass.
// Local fixture evidence over the REAL HomeSearch2029, the REAL royal2029.css and homeComposition2029.css and the frame's real palette variables.
const require = createRequire(import.meta.url);
let playwright; try { playwright = require("playwright"); } catch { /* optional */ }
const root = fileURLToPath(new URL("..", import.meta.url));

test("the destinations are existing public addresses and an unusable term goes nowhere", () => {
  assert.deepEqual(HOME_SEARCH_SCOPES.map(item => item.key), ["posts", "number"]);
  assert.equal(homeSearchHref("posts", "תפילה"), "/2029/posts?q=%D7%AA%D7%A4%D7%99%D7%9C%D7%94");
  assert.equal(homeSearchHref("number", " 1820 "), "/number/1820");
  assert.equal(homeSearchHref("number", "סוד  י-הוה"), "/gematria?q=" + encodeURIComponent("סוד י-הוה"), "a phrase goes to the calculator");
  assert.equal(homeSearchHref("number", "007"), "/number/7", "a number is normalised");
  assert.equal(homeSearchHref("number", "1234567890"), "/gematria?q=1234567890", "too long to be a number page: the calculator");
  assert.equal(homeSearchHref("posts", "   "), null);
  assert.equal(homeSearchHref("number", "x".repeat(161)), null);
  assert.equal(homeSearchHref("number", "a\u0000b"), null);
});

test("the opening drops the tagline and keeps one h1; the Home is royal brown (the blue role stays in the layer, unused by the Home)", () => {
  const home = readFileSync(new URL("../src/components/experience2029/HomeComposition2029.jsx", import.meta.url), "utf8");
  const opening = home.slice(home.indexOf("function HomeOpening"), home.indexOf("// Entrances (ZURIEL"));
  assert.doesNotMatch(opening, /tagline/);
  assert.match(opening, /<h1>\{HOME_FIRST_WORDS\.heading\}<\/h1>/);
  assert.doesNotMatch(home, /data-r29-surface="front"/, "ZURIEL 2.12.2026 (\"רויאל חום\"): the Home is brown and gold; the front role is one attribute away");
  assert.match(opening, /to="\/start"/);
  assert.match(opening, /HOME_FIRST_WORDS\.series\.href/);
});

function fixture() {
  const entry = `
    import React from 'react';import {createRoot} from 'react-dom/client';
    import {BrowserRouter,useLocation} from 'react-router-dom';
    import {postArticleFramePaletteStyle2029,postArticleFrameConstantStyle2029} from '/src/lib/research/postArticleFrame2029.js';
    import HomeSearch2029 from '/src/components/experience2029/HomeSearch2029.jsx';
    import HomeGematriaLine2029 from '/src/components/experience2029/HomeGematriaLine2029.jsx';
    import '/src/components/experience2029/royal2029.css';
    import '/src/components/experience2029/homeComposition2029.css';
    const preset=new URLSearchParams(location.search).get('theme')||'dark';
    const style=document.createElement('style');
    style.textContent='html,body{margin:0}*{box-sizing:border-box}.sod29-root{'+postArticleFramePaletteStyle2029(preset)+' '+postArticleFrameConstantStyle2029()+'background:var(--s29-page);color:var(--s29-ink);min-height:100vh;padding:12px 16px;display:grid;grid-template-columns:minmax(0,1fr);gap:14px;align-content:start}.sod29-input{background:var(--s29-panel-soft);color:var(--s29-ink);border:1px solid var(--s29-line);border-radius:999px;padding:0 14px;font:16px var(--s29-font-ui)}';
    document.head.append(style);
    function Where(){const l=useLocation();window.__where=l.pathname+l.search;return null;}
    const opening=<section className='h29-royal-opening r29 r29-hall' data-home-royal-opening><span className='r29-medal' aria-hidden='true'>K</span><div><h1>כי לה׳ המלוכה</h1></div><HomeGematriaLine2029/><HomeSearch2029 onNavigate={h=>window.__nav=(window.__nav||[]).concat(h)}/></section>;
    createRoot(document.getElementById('root')).render(<BrowserRouter><Where/><div className='sod29-root' data-frame-theme-preset={preset} dir='rtl' lang='he'>
      <div className='h29 h29-launch' data-r29-surface='front' id='front'>{opening}</div>
      <div id='plain'><section className='r29 r29-hall' style={{padding:12}}><h2>רפרנס ללא חזית</h2></section></div></div></BrowserRouter>);`;
  return { name: "home-search-fixture", enforce: "pre", resolveId(source) { if (source === "virtual:home-search.jsx") return "\0hs:entry"; },
    async load(id) { if (id === "\0hs:entry") return transformWithOxc(entry, "fixture.jsx", { lang: "jsx", jsx: { runtime: "automatic" } }); } };
}

test("Home opening: scopes route to the right pages; front halls are blue glass in three presets", { skip: !playwright, timeout: 240000 }, async () => {
  const output = mkdtempSync(join(tmpdir(), "home-search-"));
  const shots = process.env.HOME_SEARCH_SHOTS; if (shots) mkdirSync(shots, { recursive: true });
  let server, browser;
  try {
    const result = await build({ root, configFile: false, publicDir: false, logLevel: "error", plugins: [fixture(), react()], build: { outDir: output, emptyOutDir: true, rollupOptions: { input: "virtual:home-search.jsx" } } });
    const entry = result.output.find(item => item.isEntry), css = result.output.filter(item => item.fileName.endsWith(".css"));
    const html = `<!doctype html><html lang="he" dir="rtl"><head><meta name="viewport" content="width=device-width,initial-scale=1">${css.map(item => `<link rel="stylesheet" href="/${item.fileName}">`).join("")}</head><body><div id="root"></div><script type="module" src="/${entry.fileName}"></script></body></html>`;
    server = createServer((req, res) => {
      const pathname = new URL(req.url, "http://test").pathname, file = result.output.find(item => "/" + item.fileName === pathname);
      res.setHeader("Content-Type", file ? (extname(pathname) === ".css" ? "text/css" : "text/javascript") : "text/html; charset=utf-8");
      res.end(file ? readFileSync(join(output, file.fileName)) : html);
    });
    await new Promise(done => server.listen(0, "127.0.0.1", done));
    const origin = "http://127.0.0.1:" + server.address().port;
    browser = await playwright.chromium.launch({ ...LOCAL_ONLY, headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
    for (const width of [320, 390, 1440]) for (const theme of ["light", "parchment", "dark"]) {
      const label = `${theme}@${width}`;
      const context = await browser.newContext({ viewport: { width, height: 700 }, reducedMotion: "reduce" }), page = await context.newPage(), errors = [];
      page.on("pageerror", error => errors.push(error.message));
      await page.goto(`${origin}/?theme=${theme}`);
      await page.locator("[data-home-royal-opening]").waitFor();
      assert.equal(await page.locator("[data-home-royal-opening] p").count(), 0, `${label}: no tagline line`);
      assert.equal(await page.locator("h1").count(), 1);
      const line = page.locator("[data-home-gematria-line]");
      assert.equal(await line.count(), 1, `${label}: one gematria line`);
      assert.equal((await line.locator(".r29-coin").textContent()).trim(), "1237");
      assert.equal(await line.locator("strong").textContent(), "גדעון איזנקוט ראש הממשלה", `${label}: the phrase exactly as stored`);
      assert.match(await line.getAttribute("href"), /^\/(?:2029\/)?number\/1237\?/, `${label}: opens the number page`);
      const order = await page.evaluate(() => { const l = document.querySelector("[data-home-gematria-line]").getBoundingClientRect(), s = document.querySelector(".h29-royal-search").getBoundingClientRect(), c = document.querySelector("[data-home-gematria-line] .r29-coin").getBoundingClientRect();
        return { above: l.bottom <= s.top + 1 || l.right <= s.left + 1 || l.left >= s.right - 1, coinH: c.height, coinW: c.width }; });
      assert.ok(order.above, `${label}: the line is above the search (or beside it on a wide row)`);
      if (width < 761) assert.ok(await page.evaluate(() => document.querySelector("[data-home-gematria-line]").getBoundingClientRect().bottom <= document.querySelector(".h29-royal-search").getBoundingClientRect().top + 1), `${label}: on a phone the line is above the search box`);
      assert.ok(order.coinH >= 44, `${label}: coin target ${order.coinH}`);
      const search = page.getByRole("searchbox");
      assert.equal(await search.getAttribute("aria-label"), "חיפוש בפוסטים", `${label}: default scope = posts`);
      const chips = page.locator(".h29-royal-search-scopes .r29-chip");
      assert.deepEqual(await chips.allTextContents(), ["פוסטים", "מספר או גימטריה"]);
      assert.deepEqual(await chips.evaluateAll(nodes => nodes.map(n => n.getAttribute("aria-pressed"))), ["true", "false"]);
      for (const box of await chips.evaluateAll(nodes => nodes.map(n => n.getBoundingClientRect().height))) assert.ok(box >= 44, `${label}: chip target ${box}`);
      // routing
      await search.fill("1820"); await chips.nth(1).click();
      assert.equal(await search.getAttribute("placeholder"), "מספר, שם או ביטוי");
      assert.deepEqual(await chips.evaluateAll(nodes => nodes.map(n => n.getAttribute("aria-pressed"))), ["false", "true"]);
      await page.getByRole("button", { name: "חיפוש", exact: true }).click();
      await page.waitForFunction(() => window.__where === "/number/1820", null, { timeout: 4000 }).catch(async e => { throw new Error(label + " where=" + await page.evaluate(() => window.__where + " nav=" + JSON.stringify(window.__nav))); });
      await page.goto(`${origin}/?theme=${theme}`);
      await page.getByRole("searchbox").fill("אמת"); await page.locator(".h29-royal-search-scopes .r29-chip").nth(1).click(); await page.getByRole("searchbox").press("Enter");
      await page.waitForFunction(() => window.__where === "/gematria?q=" + encodeURIComponent("אמת"), null, { timeout: 4000 }).catch(async () => { throw new Error(label + " gematria where=" + await page.evaluate(() => window.__where)); });
      await page.goto(`${origin}/?theme=${theme}`);
      await page.getByRole("searchbox").fill("תפילה"); await page.getByRole("button", { name: "חיפוש", exact: true }).click();
      await page.waitForFunction(() => window.__where === "/2029/posts?q=" + encodeURIComponent("תפילה"), null, { timeout: 4000 }).catch(async () => { throw new Error(label + " posts where=" + await page.evaluate(() => window.__where)); });
      assert.deepEqual(await page.evaluate(() => window.__nav), ["/2029/posts?q=" + encodeURIComponent("תפילה")]);
      await page.goto(`${origin}/?theme=${theme}`);
      await page.getByRole("button", { name: "חיפוש", exact: true }).click();
      assert.equal(await page.evaluate(() => window.__where), `/?theme=${theme}`, `${label}: an empty search goes nowhere`);
      // front = blue glass; reference hall without the role is unchanged
      const probe = await page.evaluate(() => { const f = document.querySelector("#front .r29-hall"), p = document.querySelector("#plain .r29-hall");
        const read = n => { const s = getComputedStyle(n); return { bg: s.backgroundImage, border: s.borderTopColor, h: getComputedStyle(n.querySelector("h1,h2")).color }; };
        return { front: read(f), plain: read(p), accent: getComputedStyle(document.querySelector(".sod29-root")).getPropertyValue("--s29-accent-text").trim(), overflow: document.documentElement.scrollWidth > innerWidth }; });
      assert.notEqual(probe.front.bg, probe.plain.bg, `${label}: front glass differs from the warm hall`);
      assert.notEqual(probe.front.border, probe.plain.border);
      assert.notEqual(probe.front.h, probe.plain.h, `${label}: front heading is azure`);
      assert.equal(probe.overflow, false, `${label}: no horizontal overflow: ` + JSON.stringify(await page.evaluate(() => [...document.querySelectorAll('body *')].filter(n => { const b = n.getBoundingClientRect(); return b.right + scrollX > innerWidth + 0.5 || b.left + scrollX < -0.5; }).slice(0, 5).map(n => (n.id || n.className) + ' ' + Math.round(n.getBoundingClientRect().left) + '/' + Math.round(n.getBoundingClientRect().right) + ' sx=' + scrollX + ' sw=' + document.documentElement.scrollWidth))));
      if (shots && width !== 320) { await page.getByRole("searchbox").fill("1820"); await page.screenshot({ path: join(shots, `opening-${theme}-${width}.png`) }); }
      assert.deepEqual(errors, [], `${label}: no page errors`);
      await context.close();
    }
  } finally { await browser?.close(); await new Promise(done => server ? server.close(done) : done()); }
});
