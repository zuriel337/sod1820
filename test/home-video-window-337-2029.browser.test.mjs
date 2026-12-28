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

// The REAL HomeRollingWindow2029 over the real royal2029.css and palette variables: rolls, stops on hover and focus, stays still and stacked for reduced motion, keeps one fixed height
// (also while it waits for the card's data), has 44px dots.
const require = createRequire(import.meta.url);
let playwright; try { playwright = require("playwright"); } catch { /* optional */ }
const root = fileURLToPath(new URL("..", import.meta.url));
const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==", "base64");

function fixture() {
  const entry = `
    import React from 'react';import {createRoot} from 'react-dom/client';import {BrowserRouter} from 'react-router-dom';
    import {postArticleFramePaletteStyle2029,postArticleFrameConstantStyle2029} from '/src/lib/research/postArticleFrame2029.js';
    import HomeRollingWindow2029 from '/src/components/experience2029/HomeRollingWindow2029.jsx';
    import '/src/components/experience2029/royal2029.css';
    const q=new URLSearchParams(location.search),preset=q.get('theme')||'dark';
    const items=[['5004','האם סדרת "משחקי הדיונון" הם מפת גאולה נסתרת? כותרת ארוכה לבדיקת גובה קבוע'],['5003','הצופן הנסתר של מטריקס — 506'],['5002','פוסט שלישי בסדרת סרטי הצופן']].map(([id,title],i)=>({id,sourceRef:'posts:'+id,href:'/post-'+id,title,author:i?null:'בדרך לנצח',imageUrl:'https://img.test/storage/v1/object/public/media/video-'+id+'.jpg',publishedAt:'2026-06-2'+(7-i)+'T10:00:00Z'}));
    const style=document.createElement('style');
    style.textContent='html,body{margin:0}*{box-sizing:border-box}.sod29-root{'+postArticleFramePaletteStyle2029(preset)+' '+postArticleFrameConstantStyle2029()+'background:var(--s29-page);color:var(--s29-ink);min-height:100vh;padding:12px 16px;display:grid;grid-template-columns:minmax(0,1fr);align-content:start}.card{max-inline-size:470px;border-radius:20px}';
    document.head.append(style);
    const loading=q.get('loading')==='1';
    const family={href:'/2029/posts?category=%D7%95%D7%99%D7%93%D7%90%D7%95'};
    window.__show=()=>window.__set(items);
    function App(){const [list,setList]=React.useState(loading?[]:items);window.__set=setList;return <BrowserRouter><div className='sod29-root' data-frame-theme-preset={preset} dir='rtl' lang='he'><article className='r29 r29-hall card'><HomeRollingWindow2029 items={list} family={family} loading={loading&&!list.length} label='הסרטים שלנו' linkLabel='לכל הסרטים' itemLabel='סרט'/></article></div></BrowserRouter>;}
    createRoot(document.getElementById('root')).render(<App/>);`;
  return { name: "video-window-fixture", enforce: "pre", resolveId(source) { if (source === "virtual:mc.jsx") return "\0mc:entry"; },
    async load(id) { if (id === "\0mc:entry") return transformWithOxc(entry, "fixture.jsx", { lang: "jsx", jsx: { runtime: "automatic" } }); } };
}

test("the video window rolls the uploaded videos calmly and accessibly", { skip: !playwright, timeout: 240000 }, async () => {
  const output = mkdtempSync(join(tmpdir(), "video-window-"));
  const shots = process.env.VIDEO_WINDOW_SHOTS; if (shots) mkdirSync(shots, { recursive: true });
  let server, browser;
  try {
    const result = await build({ root, configFile: false, publicDir: false, logLevel: "error", plugins: [fixture(), react()], build: { outDir: output, emptyOutDir: true, rollupOptions: { input: "virtual:mc.jsx" } } });
    const entry = result.output.find(item => item.isEntry), css = result.output.filter(item => item.fileName.endsWith(".css"));
    const html = `<!doctype html><html lang="he" dir="rtl"><head><meta name="viewport" content="width=device-width,initial-scale=1">${css.map(item => `<link rel="stylesheet" href="/${item.fileName}">`).join("")}</head><body><div id="root"></div><script type="module" src="/${entry.fileName}"></script></body></html>`;
    server = createServer((req, res) => { const pathname = new URL(req.url, "http://test").pathname, file = result.output.find(item => "/" + item.fileName === pathname);
      res.setHeader("Content-Type", file ? (extname(pathname) === ".css" ? "text/css" : "text/javascript") : "text/html; charset=utf-8"); res.end(file ? readFileSync(join(output, file.fileName)) : html); });
    await new Promise(done => server.listen(0, "127.0.0.1", done));
    const origin = "http://127.0.0.1:" + server.address().port;
    browser = await playwright.chromium.launch({ ...LOCAL_ONLY, headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
    const active = page => page.locator(".h29-cw-slide[data-active] strong").first().textContent();
    for (const width of [320, 390, 1440]) for (const theme of ["light", "parchment", "dark"]) {
      const label = `${theme}@${width}`;
      const context = await browser.newContext({ viewport: { width, height: 800 } }), page = await context.newPage(), errors = [];
      page.on("pageerror", error => errors.push(error.message));
      const imageRequests = [];
      await page.route("https://img.test/**", route => { imageRequests.push(route.request().url()); return route.fulfill({ status: 200, contentType: "image/png", body: png }); });
      await page.clock.install();
      await page.goto(`${origin}/?theme=${theme}`);
      await page.locator("[data-home-rolling-window]").waitFor();
      assert.equal(await page.locator("[data-home-rolling-window]").getAttribute("data-home-rolling-window"), "3");
      assert.equal(await page.locator(".h29-cw-head h3").textContent(), "הסרטים שלנו");
      assert.equal(await page.locator(".h29-cw-slide img").count(), 2, `${label}: only the slide on show and the next one hold an image`);
      await page.waitForTimeout(150);
      assert.equal(new Set(imageRequests).size, 2, `${label}: two image downloads before the first roll (shown + next), got ${[...new Set(imageRequests)].join(" ")}`);
      assert.ok(imageRequests.every(url => url.includes("/storage/v1/render/image/public/") && /width=480/.test(url) && !url.includes("/object/public/")), `${label}: only the prepared rendition is requested, never the original`);
      assert.match(await active(page), /^האם סדרת/, `${label}: the newest first`);
      const stage = () => page.locator(".h29-cw-stage").evaluate(node => Math.round(node.getBoundingClientRect().height));
      const height = await stage();
      await page.clock.fastForward(6000);
      assert.match(await active(page), /^הצופן הנסתר/, `${label}: rolled to the second`);
      assert.equal(await stage(), height, `${label}: one fixed height while it rolls`);
      assert.equal(await page.locator('.h29-cw-slide[aria-hidden="true"]').count(), 2);
      assert.equal(await page.locator('.h29-cw-slide[tabindex="-1"]').count(), 2);
      const dots = page.locator(".h29-cw-dot");
      assert.equal(await dots.count(), 3);
      for (const box of await dots.evaluateAll(nodes => nodes.map(node => { const b = node.getBoundingClientRect(); return [b.width, b.height]; }))) assert.ok(box[0] >= 44 && box[1] >= 44, `${label}: dot target ${box}`);
      await dots.nth(2).click();
      assert.match(await active(page), /^פוסט שלישי/);
      await page.locator(".h29-cw").hover();
      await page.clock.fastForward(12000);
      assert.match(await active(page), /^פוסט שלישי/, `${label}: stays while the pointer is inside`);
      await page.mouse.move(2, 2);
      await page.clock.fastForward(6000);
      assert.match(await active(page), /^האם סדרת/, `${label}: goes on after the pointer leaves`);
      await dots.nth(1).focus();
      await page.clock.fastForward(12000);
      assert.match(await active(page), /^האם סדרת/, `${label}: stays while a control has focus`);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, `${label}: no overflow`);
      if (shots && width !== 320) await page.screenshot({ path: join(shots, `video-window-${theme}-${width}.png`) });
      assert.deepEqual(errors, [], `${label}: no page errors`);
      await context.close();
    }
    // the loading frame has the final height
    for (const width of [320, 390, 1440]) {
      const c = await browser.newContext({ viewport: { width, height: 800 } }), p = await c.newPage();
      await p.goto(`${origin}/?loading=1`); await p.locator(".h29-cw.is-loading").waitFor();
      const frame = () => p.locator(".h29-cw").evaluate(node => Math.round(node.getBoundingClientRect().height));
      const loadingHeight = await frame();
      await p.evaluate(() => window.__show()); await p.locator("[data-home-rolling-window]").waitFor();
      assert.ok(Math.abs((await frame()) - loadingHeight) <= 4, `${width}: loading frame ${loadingHeight} vs final ${await frame()}`);
      await c.close();
    }
    // reduced motion: no rolling, no dots, the Posts stay stacked and readable
    const calm = await browser.newContext({ viewport: { width: 390, height: 800 }, reducedMotion: "reduce" }), cp = await calm.newPage();
    await cp.clock.install(); await cp.goto(`${origin}/`); await cp.locator("[data-home-rolling-window]").waitFor();
    assert.equal(await cp.locator(".h29-cw-dot").count(), 0);
    assert.equal(await cp.locator(".h29-cw-slide[data-active]").count(), 3);
    await cp.clock.fastForward(20000);
    assert.equal(await cp.locator(".h29-cw-slide[data-active]").count(), 3);
    await calm.close();
  } finally { await browser?.close(); await new Promise(done => server ? server.close(done) : done()); }
});
