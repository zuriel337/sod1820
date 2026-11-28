// World finding -> number page -> browser Back (28.11.2026, S-64 follow-up). Real React, BrowserRouter, the production route-scroll owner
// (RouteScrollReset2029) and the production hooks the finding view uses (returnPlace2029). The finding card arrives late and is tall, like the real one.
// `legacy` reproduces the previous behaviour (first-arrival jump to the card top on every mount, a details block that remounts closed): the same
// steps drift and close the detail there, and hold the row here.
import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { build } from "esbuild";
const require = createRequire(import.meta.url);
let chromium = null;
try { ({ chromium } = require("playwright")); } catch { /* browser tests are skipped where Playwright is not installed */ }

const app = `import React,{useState,useEffect} from 'react';
import {createRoot} from 'react-dom/client';
import {BrowserRouter,Link,Routes,Route,useLocation} from 'react-router-dom';
import Reset from './src/components/experience2029/RouteScrollReset2029.jsx';
import {useFindingReturnPlace,useRememberedOpen} from './src/lib/returnPlace2029.js';
const legacy=new URLSearchParams(location.search).has('legacy');
function Card({legacy}){
  const [open,onToggle]=useRememberedOpen('finding-source-details');
  const [plain,setPlain]=useState(false);
  return <article id="finding-x"><div style={{height:760}}>card</div>
    <section className="locator"><details {...(legacy?{}:{open,onToggle})}><summary id="row" style={{minHeight:44,display:'block'}}>source details</summary><p style={{height:90}}>details body</p></details>
    <Link id="go" to="/number/787" style={{display:'block',minHeight:44}}>open number</Link></section></article>;
}
function Finding(){
  const [ready,setReady]=useState(false);
  useEffect(()=>{const t=setTimeout(()=>setReady(true),Number(new URLSearchParams(location.search).get('late')||700));return()=>clearTimeout(t)},[]);
  useFindingReturnPlace({active:!legacy,ready,anchorId:'finding-x'});
  useEffect(()=>{ if(!legacy||!ready)return; const f=requestAnimationFrame(()=>document.getElementById('finding-x')?.scrollIntoView({block:'start'})); return()=>cancelAnimationFrame(f)},[ready]);
  return <main><header style={{height:200}}>header</header>{ready?<Card legacy={legacy}/>:<p role="status">loading</p>}
    <div style={{height:1500}}>related content below the card</div><footer style={{height:300}}>footer</footer></main>;
}
function Number(){return <main><h1>number</h1><p style={{height:300}}>short</p></main>}
createRoot(document.getElementById('root')).render(<BrowserRouter><Reset/><Routes><Route path="/world" element={<Finding/>}/><Route path="/number/:n" element={<Number/>}/></Routes></BrowserRouter>);`;
const compiled = await build({ stdin: { contents: app, resolveDir: process.cwd(), loader: "jsx" }, bundle: true, write: false,
  format: "iife", define: { "process.env.NODE_ENV": '"production"' } });
const html = '<!doctype html><style>html,body{margin:0;scroll-behavior:auto}</style><div id="root"></div><script src="/app.js"></script>';

async function run(browser, base, { width, legacy, late }) {
  const page = await browser.newPage({ viewport: { width, height: 844 }, hasTouch: width < 600, isMobile: width < 600 });
  await page.route("**/*", route => new URL(route.request().url()).hostname === "127.0.0.1" ? route.continue() : route.abort());
  await page.goto(`${base}/world?${legacy ? "legacy&" : ""}late=${late}`);
  await page.waitForSelector("#row");
  await page.waitForTimeout(400);
  await page.locator("#row").click();                    // the reader opens the source detail
  await page.evaluate(() => scrollBy(0, document.getElementById("row").getBoundingClientRect().top - 230));
  await page.waitForTimeout(200);
  const read = () => page.evaluate(() => { const row = document.getElementById("row"); return row ? { top: Math.round(row.getBoundingClientRect().top), open: row.parentElement.open, scroll: Math.round(scrollY) } : null; });
  const leave = await read();
  await page.locator("#go").click();
  await page.waitForFunction(() => location.pathname.startsWith("/number/"));
  await page.waitForTimeout(150);
  await page.goBack();
  const samples = [];
  const start = Date.now();
  while (Date.now() - start < late + 2500) { const r = await read().catch(() => null); if (r) samples.push(r); await page.waitForTimeout(40); }
  const settled = await read();
  let clickable = true;
  try { await page.locator("#row").click({ timeout: 2000 }); } catch { clickable = false; }
  await page.close();
  return { leave, settled, samples, clickable };
}

test("Back from the number page returns to the same finding row, detail as left, stable after a late card", { skip: chromium ? false : "Playwright is not installed" }, async t => {
  const server = createServer((req, res) => {
    const path = req.url.split("?")[0];
    res.setHeader("Content-Type", path === "/app.js" ? "text/javascript" : "text/html");
    res.end(path === "/app.js" ? compiled.outputFiles[0].contents : html);
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || process.env.CHROMIUM_PATH || undefined, headless: true });
  t.after(async () => { await browser.close(); await new Promise(resolve => server.close(resolve)); });
  for (const width of [390, 1440]) for (const late of [300, 1800]) {
    await t.test(`${width}px, card arrives after ${late}ms`, async () => {
      const now = await run(browser, base, { width, legacy: false, late });
      assert.equal(now.leave.open, true);
      assert.equal(now.settled.open, true, "the source detail stays as the reader left it");
      const drift = Math.abs(now.settled.top - now.leave.top);
      assert.ok(drift <= 2, `same row on screen after the late card: moved ${drift}px`);
      assert.ok(now.samples.every(s => !s.open || Math.abs(s.top - now.leave.top) <= 16), "no visible jump while the card arrives: " + JSON.stringify(now.samples.filter(s => s.open && Math.abs(s.top - now.leave.top) > 16).slice(0, 3)));
      assert.equal(now.clickable, true, "the row can be pressed after the late card");
      const before = await run(browser, base, { width, legacy: true, late });
      assert.ok(before.settled.open === false || Math.abs(before.settled.top - before.leave.top) > 16,
        "the previous behaviour must show the fault (closed detail or a row that moved): " + JSON.stringify(before.settled));
    });
  }
});
