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

// The REAL HomeCipherWindow2029 over the real royal2029.css and palette variables, with only the one cipher read stubbed: it rolls, stops on hover and focus, stays still and stacked for
// reduced motion, keeps one fixed height while it rolls, has 44px dots, and leaves out what the updates already show.
const require = createRequire(import.meta.url);
let playwright; try { playwright = require("playwright"); } catch { /* optional */ }
const root = fileURLToPath(new URL("..", import.meta.url));
const png = "data:image/svg+xml;utf8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400"><rect width="640" height="400" fill="#26314f"/><circle cx="320" cy="200" r="90" fill="#c9a24a"/></svg>');

function fixture() {
  const modules = {
    shared: `export const readLatestCiphersShared2029=()=>new URLSearchParams(location.search).get('slow')?new Promise(done=>{window.__release=()=>done(window.__ciphers);}):Promise.resolve(window.__ciphers);`,
    entry: `
      import React from 'react';import {createRoot} from 'react-dom/client';import {BrowserRouter} from 'react-router-dom';
      import {postArticleFramePaletteStyle2029,postArticleFrameConstantStyle2029} from '/src/lib/research/postArticleFrame2029.js';
      import HomeCipherWindow2029 from '/src/components/experience2029/HomeCipherWindow2029.jsx';
      import '/src/components/experience2029/royal2029.css';
      const q=new URLSearchParams(location.search),preset=q.get('theme')||'dark';
      const img=${JSON.stringify(png)};
      window.__ciphers=[1,2,3,4,5].map(n=>({id:'c'+n,sourceRef:'els_records:c'+n,href:'/codes/s'+n,title:'צופן '+n+' — כותרת ארוכה מעט כדי לבדוק גובה קבוע של שתי שורות בחלונית',matrixImage:img,image:null,skip:n*11,createdAt:'2026-12-0'+n+'T10:00:00Z'}));
      const style=document.createElement('style');
      style.textContent='html,body{margin:0}*{box-sizing:border-box}.sod29-root{'+postArticleFramePaletteStyle2029(preset)+' '+postArticleFrameConstantStyle2029()+'background:var(--s29-page);color:var(--s29-ink);min-height:100vh;padding:12px 16px;display:grid;grid-template-columns:minmax(0,1fr);align-content:start}.card{max-inline-size:470px;border-radius:20px}';
      document.head.append(style);
      const exclude=q.get('ex')?[{id:'c1'}]:[];
      createRoot(document.getElementById('root')).render(<BrowserRouter><div className='sod29-root' data-frame-theme-preset={preset} dir='rtl' lang='he'><article className='r29 r29-hall card'><HomeCipherWindow2029 exclude={exclude}/></article><button id='after'>אחרי</button></div></BrowserRouter>);`,
  };
  return { name: "cipher-window-fixture", enforce: "pre", resolveId(source) {
    if (source === "virtual:cw.jsx") return "\0cw:entry";
    if (source.endsWith("/latestCiphersShared2029.js")) return "\0cw:shared";
  }, async load(id) { if (id.startsWith("\0cw:")) return transformWithOxc(modules[id.slice(4)], "fixture.jsx", { lang: "jsx", jsx: { runtime: "automatic" } }); } };
}

test("the cipher window rolls three newest ciphers calmly and accessibly", { skip: !playwright, timeout: 240000 }, async () => {
  const output = mkdtempSync(join(tmpdir(), "cipher-window-"));
  const shots = process.env.CIPHER_WINDOW_SHOTS; if (shots) mkdirSync(shots, { recursive: true });
  let server, browser;
  try {
    const result = await build({ root, configFile: false, publicDir: false, logLevel: "error", plugins: [fixture(), react()], build: { outDir: output, emptyOutDir: true, rollupOptions: { input: "virtual:cw.jsx" } } });
    const entry = result.output.find(item => item.isEntry), css = result.output.filter(item => item.fileName.endsWith(".css"));
    const html = `<!doctype html><html lang="he" dir="rtl"><head><meta name="viewport" content="width=device-width,initial-scale=1">${css.map(item => `<link rel="stylesheet" href="/${item.fileName}">`).join("")}</head><body><div id="root"></div><script type="module" src="/${entry.fileName}"></script></body></html>`;
    server = createServer((req, res) => { const pathname = new URL(req.url, "http://test").pathname, file = result.output.find(item => "/" + item.fileName === pathname);
      res.setHeader("Content-Type", file ? (extname(pathname) === ".css" ? "text/css" : "text/javascript") : "text/html; charset=utf-8"); res.end(file ? readFileSync(join(output, file.fileName)) : html); });
    await new Promise(done => server.listen(0, "127.0.0.1", done));
    const origin = "http://127.0.0.1:" + server.address().port;
    browser = await playwright.chromium.launch({ headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
    const active = page => page.locator(".h29-cw-slide[data-active] strong").first().textContent();
    for (const width of [320, 390, 1440]) for (const theme of ["light", "parchment", "dark"]) {
      const label = `${theme}@${width}`;
      const context = await browser.newContext({ viewport: { width, height: 800 } }), page = await context.newPage(), errors = [];
      page.on("pageerror", error => errors.push(error.message));
      await page.clock.install();
      await page.goto(`${origin}/?theme=${theme}`);
      await page.locator("[data-home-cipher-window]").waitFor();
      assert.equal(await page.locator("[data-home-cipher-window]").getAttribute("data-home-cipher-window"), "3", `${label}: three ciphers`);
      assert.match(await active(page), /^צופן 1/, `${label}: the newest first`);
      const stage = () => page.locator(".h29-cw-stage").evaluate(node => Math.round(node.getBoundingClientRect().height));
      const height = await stage();
      // rolls by itself
      await page.clock.fastForward(6000);
      assert.match(await active(page), /^צופן 2/, `${label}: rolled to the second`);
      assert.equal(await stage(), height, `${label}: one fixed height while it rolls (no layout shift)`);
      // only the active slide is exposed to assistive technology and the tab order
      assert.equal(await page.locator('.h29-cw-slide[aria-hidden="true"]').count(), 2);
      assert.equal(await page.locator('.h29-cw-slide[tabindex="-1"]').count(), 2);
      // dots: 44px real buttons, pressed state, click chooses
      const dots = page.locator(".h29-cw-dot");
      assert.equal(await dots.count(), 3);
      for (const box of await dots.evaluateAll(nodes => nodes.map(node => { const b = node.getBoundingClientRect(); return [b.width, b.height]; }))) assert.ok(box[0] >= 44 && box[1] >= 44, `${label}: dot target ${box}`);
      assert.deepEqual(await dots.evaluateAll(nodes => nodes.map(node => node.getAttribute("aria-pressed"))), ["false", "true", "false"]);
      await dots.nth(2).click();
      assert.match(await active(page), /^צופן 3/);
      // hover stops the roll; leaving lets it go on
      await page.locator(".h29-cw").hover();
      await page.clock.fastForward(12000);
      assert.match(await active(page), /^צופן 3/, `${label}: stays while the pointer is inside`);
      await page.mouse.move(2, 2);
      await page.clock.fastForward(6000);
      assert.match(await active(page), /^צופן 1/, `${label}: goes on after the pointer leaves (wraps to the first)`);
      // keyboard focus inside also holds it
      await dots.nth(1).focus();
      await page.clock.fastForward(12000);
      assert.match(await active(page), /^צופן 1/, `${label}: stays where it is while a control has focus`);
      if (shots && width !== 320) await page.screenshot({ path: join(shots, `window-${theme}-${width}.png`) });
      assert.deepEqual(errors, [], `${label}: no page errors`);
      await context.close();
    }
    // the arrival of the read moves nothing: the loading frame has the final height
    for (const width of [320, 390, 1440]) {
      const slowContext = await browser.newContext({ viewport: { width, height: 800 } }), slow = await slowContext.newPage();
      await slow.goto(`${origin}/?slow=1`); await slow.locator(".h29-cw.is-loading").waitFor();
      const frame = () => slow.locator(".h29-cw").evaluate(node => Math.round(node.getBoundingClientRect().height));
      const loadingHeight = await frame();
      await slow.evaluate(() => window.__release()); await slow.locator("[data-home-cipher-window]").waitFor();
      assert.ok(Math.abs((await frame()) - loadingHeight) <= 4, `${width}: loading frame ${loadingHeight} vs final ${await frame()}`);
      await slowContext.close();
    }
    // exclusion: what "עדכונים אחרונים" shows is not repeated
    const context = await browser.newContext({ viewport: { width: 390, height: 800 } }), page = await context.newPage();
    await page.goto(`${origin}/?ex=1`); await page.locator("[data-home-cipher-window]").waitFor();
    assert.deepEqual(await page.locator(".h29-cw-slide").evaluateAll(nodes => nodes.map(node => node.getAttribute("data-public-source-ref"))), ["els_records:c2", "els_records:c3", "els_records:c4"], "c1 is in the updates, so it is left out");
    await context.close();
    // reduced motion: no rolling, no dots, the three stay stacked and readable
    const calm = await browser.newContext({ viewport: { width: 390, height: 800 }, reducedMotion: "reduce" }), calmPage = await calm.newPage();
    await calmPage.clock.install(); await calmPage.goto(`${origin}/`); await calmPage.locator("[data-home-cipher-window]").waitFor();
    assert.equal(await calmPage.locator(".h29-cw-dot").count(), 0);
    assert.equal(await calmPage.locator(".h29-cw-slide[data-active]").count(), 3, "all three visible");
    await calmPage.clock.fastForward(20000);
    assert.equal(await calmPage.locator(".h29-cw-slide[data-active]").count(), 3);
    assert.equal(await calmPage.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    await calm.close();
  } finally { await browser?.close(); await new Promise(done => server ? server.close(done) : done()); }
});
