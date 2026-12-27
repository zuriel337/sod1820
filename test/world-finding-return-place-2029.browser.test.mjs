// World finding -> number page -> browser Back (28.11.2026, S-64 follow-up). Real React, BrowserRouter, the production route-scroll owner
// (RouteScrollReset2029) and the production hooks the finding view uses (returnPlace2029). The finding card arrives late and is tall, like the real one.
// `legacy` reproduces the previous behaviour (first-arrival jump to the card top on every mount, a details block that remounts closed): the same
// steps drift and close the detail there, and hold the row here.
import { LOCAL_ONLY } from './helpers/localNetworkOnly.mjs';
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
import {useReturnPlace} from './src/lib/returnPlace2029.js';
import {worldReturnLinkState} from './src/lib/historyEntryMemory2029.js';
import Reset from './src/components/experience2029/RouteScrollReset2029.jsx';
import {useFindingReturnPlace,useRememberedOpen} from './src/lib/returnPlace2029.js';
import SourceFindings from './src/components/research/WorldZviSourceFindings2029.jsx';
import {WorldExactReturn2029} from './src/components/research/WorldExactReturn2029.jsx';
const shimonFinding='33e180cb-f277-46fc-b824-4d7f34d5337e';
const shimonHref='/world?finding='+shimonFinding;
const sourceHref='/world?view=source-occurrence&sourceRef=channel_updates%3Ac0612771-62d3-405a-a298-87a5a4aa3404';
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
// /world#world-plane-india: the story intro (post button), a late block above the updates, then update cards with "reading the source message" details.
function SourceCard({i}){const [open,onToggle]=useRememberedOpen('group-source:'+i);const legacy=new URLSearchParams(location.search).has('legacy');
  return <article style={{minHeight:120}}><h3>update {i}</h3><details id={'group-source-'+i} {...(legacy?{}:{open,onToggle})} className="src"><summary className="sum" style={{minHeight:44,display:'block'}}>קריאת הודעת המקור</summary><p style={{height:80}}>message</p><Link className="num" to="/number/4307" style={{display:'block',minHeight:44}}>4307</Link></details></article>;}
function Plane(){
  const loc=useLocation();const legacy=new URLSearchParams(location.search).has('legacy');
  const [ready,setReady]=useState(false);
  useEffect(()=>{const t=setTimeout(()=>setReady(true),Number(new URLSearchParams(location.search).get('late')||700));return()=>clearTimeout(t)},[]);
  useReturnPlace({active:!legacy,ready,entryKey:loc.key});
  useEffect(()=>()=>{window.__planeLeft=true},[]);
  // after a return the page intro gains a "back to" row above everything (52px), as the real World intro does
  return <main>{window.__planeLeft?<div id="back-row" style={{height:52}}>back to the plane directions</div>:null}<section id="story" style={{height:520}}>{window.__planeLeft?<p id="intro-note" style={{height:17,margin:0}}>return note</p>:null}<Link id="post" to="/post/flydubai" style={{display:'block',minHeight:44,marginTop:300}}>לקריאת פוסט המטוס</Link></section>
    {ready?<section style={{height:700}}>late connections block above the updates</section>:<p role="status">loading</p>}
    {ready?[1,2,3,4].map(i=><SourceCard key={i} i={i}/>):null}<div style={{height:1400}}>more</div></main>;
}
function Number(){return <main><h1>number</h1><p style={{height:300}}>short</p></main>}
function Shimon(){
  const loc=useLocation();
  const returned=window.__leftShimon;
  const [stable,setStable]=useState(!returned);
  useReturnPlace({ready:true,entryKey:loc.key});
  useEffect(()=>{
    if(!returned)return;
    const timer=setTimeout(()=>setStable(true),1850);
    return()=>clearTimeout(timer);
  },[returned]);
  return <main dir="rtl"><header style={{height:710}}>שמעון</header>
    <div id="late-shimon-block" data-world-return-pending={!stable||undefined} style={{height:returned&&stable?172:0}}/>
    <SourceFindings scope="all" sourceRef="channel_updates:c0612771-62d3-405a-a298-87a5a4aa3404"
      returnTo="/world?shimon=1" onFindingOpen={()=>{window.__leftShimon=true}}/>
    <div style={{height:1400}}/></main>;
}
function ShimonFinding(){
  const loc=useLocation();
  const [open,toggle]=useRememberedOpen('finding-source-details');
  const [loaded,setLoaded]=useState(false);
  useReturnPlace({ready:loaded,entryKey:loc.key});
  useEffect(()=>{const timer=setTimeout(()=>setLoaded(true),350);return()=>clearTimeout(timer)},[]);
  return <main><div style={{height:720}}/>{loaded?<article id={'finding-'+shimonFinding}>
    <h2>נתניהו = 521</h2><details open={open} onToggle={toggle}><summary>פרטי המקור</summary><p>שמעון</p></details>
    <Link id="shimon-source-link" to={sourceHref} state={worldReturnLinkState(shimonHref)}>פתח את הודעת המקור</Link>
  </article>:<p role="status">פותח ממצא…</p>}<div style={{height:1200}}/></main>;
}
function World(){
  const loc=useLocation();
  const search=new URLSearchParams(loc.search);
  if(search.has('shimon'))return <Shimon/>;
  if(search.get('finding')===shimonFinding)return <ShimonFinding/>;
  if(search.get('view')==='source-occurrence')return <WorldExactReturn2029 href={loc.state?.returnTo}/>;
  return <Finding/>;
}
createRoot(document.getElementById('root')).render(<BrowserRouter><Reset/><Routes><Route path="/world" element={<World/>}/><Route path="/plane" element={<Plane/>}/><Route path="/post/:s" element={<Number/>}/><Route path="/number/:n" element={<Number/>}/></Routes></BrowserRouter>);`;
const sourceFixture = { name: "source-fixture", setup(build) {
  build.onResolve({ filter: /\/(worldPublicFindingReader\.js|worldZviApprovedFindings2029\.js|researchViewMode\.js|HeichalFindingAction2029\.jsx)$/ },
    ({ path }) => ({ path: path.split("/").at(-1), namespace: "source-fixture" }));
  build.onLoad({ filter: /.*/, namespace: "source-fixture" }, ({ path }) => {
    if (path.startsWith("Heichal")) return { contents: "export default () => null" };
    if (path === "researchViewMode.js") return { contents: "export const getPublicResearchClient = () => ({})" };
    if (path === "worldZviApprovedFindings2029.js") return { contents: "export const fetchZviSourceFindingsPage = async () => { throw Error('unexpected reader') }" };
    return { contents: `export async function fetchWorldPublicFindingsPage({sourceRef,cursor}) {
      window.__reads=(window.__reads||[]).concat({sourceRef,cursor});
      await new Promise(done=>setTimeout(done,window.__leftShimon?350:20));
      const id=cursor?'33e180cb-f277-46fc-b824-4d7f34d5337e':'77e180cb-f277-46fc-b824-4d7f34d5337e';
      return {rows:[{id,sourceRef,findingHref:'/world?finding='+id,title:cursor?'נתניהו = 521':'ממצא ראשון לבדיקת דפדוף',contributor:'שמעון',status:'candidate'}],hasMore:!cursor,nextCursor:cursor?null:'page-two'};
    }` };
  });
} };
const compiled = await build({ stdin: { contents: app, resolveDir: process.cwd(), loader: "jsx" }, bundle: true, write: false,
  // as in the public build: the community review flag is off, so its code is not in this bundle
  format: "iife", loader: { ".css": "empty" }, plugins: [sourceFixture], define: { "process.env.NODE_ENV": '"production"', "import.meta.env.ROYAL_GROUP_REVIEW": "false" } });
const html = '<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0;scroll-behavior:auto}</style><div id="root"></div><script src="/app.js"></script>';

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
  const browser = await chromium.launch({ ...LOCAL_ONLY, executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || process.env.CHROMIUM_PATH || undefined, headless: true });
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


async function runPlane(browser, base, { legacy, route, width, slow }) {
  const desktop = width > 600;
  const page = await browser.newPage(desktop ? { viewport: { width, height: 800 } } : { viewport: { width, height: 844 }, hasTouch: true, isMobile: true });
  const cdp = await page.context().newCDPSession(page);
  if (slow) {
    await cdp.send("Network.enable");
    await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: 1.6 * 1024 * 1024 / 8, uploadThroughput: 750 * 1024 / 8 });
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  }
  await page.route("**/*", r => new URL(r.request().url()).hostname === "127.0.0.1" ? r.continue() : r.abort());
  await page.goto(`${base}/plane?${legacy ? "legacy&" : ""}late=1500#world-plane-india`);
  await page.waitForSelector(".src");
  await page.waitForTimeout(300);
  const openIt = route === "number" || route === "post";   // "post0": details closed, the button is on screen at scroll 0
  if (openIt) {
    await page.locator(".src >> nth=1").evaluate(d => { d.open = true; d.dispatchEvent(new Event("toggle")); });
    await page.waitForTimeout(100);
  }
  const selector = route === "number" ? ".src >> nth=1 >> .num" : "#post";
  if (route !== "post0") {
    // the reader scrolls to the control, then presses it
    await page.evaluate(route => { const el = route === "number" ? document.querySelectorAll(".src")[1].querySelector(".num") : document.getElementById("post"); scrollBy(0, el.getBoundingClientRect().top - 260); }, route);
    await page.waitForTimeout(300);
  }
  const read = () => page.evaluate(route => {
    const el = route === "number" ? document.querySelectorAll(".src")[1]?.querySelector(".num") : document.getElementById("post");
    const d = document.querySelectorAll(".src")[1];
    const r = el && el.getBoundingClientRect();
    return el ? { top: Math.round(r.top), visible: r.width > 0 && r.bottom > 0 && r.top < innerHeight, open: d ? d.open : null, scroll: Math.round(scrollY) } : null;
  }, route);
  const leave = await read();   // measured at the press, nothing in between
  await page.locator(selector).click();
  await page.waitForFunction(() => /^\/(number|post)\//.test(location.pathname));
  await page.waitForTimeout(150);
  await page.goBack();
  const start = Date.now(), samples = [];
  while (Date.now() - start < (slow ? 9000 : 5000)) { const r = await read().catch(() => null); if (r) samples.push(r); await page.waitForTimeout(40); }
  const settled = await read();
  let clickable = true;
  try { await page.locator(selector).click({ trial: true, timeout: 2000 }); } catch { clickable = false; }
  await page.close();
  return { leave, settled, samples, clickable };
}

test("#world-plane-india: Back from /number/4307 and from the post button returns to the control the reader pressed, source message open, steady after late content", { skip: chromium ? false : "Playwright is not installed" }, async t => {
  const server = createServer((req, res) => {
    const path = req.url.split("?")[0];
    res.setHeader("Content-Type", path === "/app.js" ? "text/javascript" : "text/html");
    res.end(path === "/app.js" ? compiled.outputFiles[0].contents : html);
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ ...LOCAL_ONLY, executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || process.env.CHROMIUM_PATH || undefined, headless: true });
  t.after(async () => { await browser.close(); await new Promise(resolve => server.close(resolve)); });
  const cases = [
    { route: "number", width: 390 }, { route: "post", width: 390 }, { route: "post0", width: 390 }, { route: "post", width: 390, slow: true },
    { route: "number", width: 1348 }, { route: "post", width: 1348 }, { route: "post0", width: 1348 },
  ];
  for (const c of cases) await t.test(`through ${c.route === "number" ? "/number/4307" : c.route === "post" ? "the post button, source message open" : "the post button at scroll 0, source message closed"}, ${c.width}px${c.slow ? ", Slow 4G and CPU x4" : ""}`, async () => {
    const now = await runPlane(browser, base, { legacy: false, ...c });
    assert.equal(now.leave.visible, true, "the pressed control was on screen");
    assert.equal(now.settled.visible, true);
    assert.equal(now.settled.open, now.leave.open, "the source message stays as the reader left it (open or closed)");
    const drift = Math.abs(now.settled.top - now.leave.top);
    assert.ok(drift <= 1, `same control on screen after the late block: moved ${drift}px (${JSON.stringify(now.leave)} -> ${JSON.stringify(now.settled)})`);
    assert.equal(now.clickable, true, "the control can be pressed after the late block");
    if (!c.slow) {
      const before = await runPlane(browser, base, { legacy: true, ...c });
      assert.ok(!before.settled.visible || before.settled.open !== before.leave.open || Math.abs(before.settled.top - before.leave.top) > 1,
        "the previous behaviour must show the fault: " + JSON.stringify(before.settled));
    }
  });
});

test("Shimon: Back restores the real source findings panel and its second page after a late 172px block", { skip: !chromium }, async t => {
  const server = createServer((req, res) => {
    const script = req.url === "/app.js";
    res.setHeader("Content-Type", script ? "text/javascript" : "text/html");
    res.end(script ? compiled.outputFiles[0].contents : html);
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  const browser = await chromium.launch({ ...LOCAL_ONLY, executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || process.env.CHROMIUM_PATH || undefined });
  t.after(async () => { await browser.close(); await new Promise(resolve => server.close(resolve)); });
  for (const width of [390, 1440]) await t.test(`${width}px`, async () => {
    const page = await browser.newPage({ viewport: { width, height: 844 }, isMobile: width < 600, hasTouch: width < 600 });
    try {
      await page.goto(`http://127.0.0.1:${server.address().port}/world?shimon=1`);
      const panel = page.getByRole("region", { name: "ממצאים במקור" });
      await panel.waitFor();
      assert.deepEqual(await page.evaluate(() => window.__reads || []), []);
      await panel.getByRole("button", { name: "ממצאים במקור", exact: true }).click();
      await panel.getByRole("button", { name: "עוד ממצאים מתוך המקור" }).click();
      const card = panel.locator("#source-panel-33e180cb-f277-46fc-b824-4d7f34d5337e");
      const link = card.getByRole("link", { name: "נתניהו = 521" });
      await link.evaluate(el => scrollBy(0, el.getBoundingClientRect().top - 230));
      const before = (await link.boundingBox()).y;
      await link.click();
      await page.waitForURL("**/world?finding=33e180cb-f277-46fc-b824-4d7f34d5337e");
      await page.getByRole("heading", { name: "נתניהו = 521" }).waitFor();
      await page.goBack();
      await link.waitFor();
      const restored = (await link.boundingBox()).y;
      await page.waitForFunction(() => document.getElementById("late-shimon-block")?.offsetHeight === 172);
      await page.waitForTimeout(250);
      const final = (await link.boundingBox()).y;
      assert.ok(Math.abs(final - before) <= 1, `viewport drift ${final - before}px after block: ${before} -> ${restored} -> ${final}`);
      assert.ok(Math.abs(final - restored) <= 1, `viewport moved ${final - restored}px while late data settled`);
      await link.click({ trial: true });
      assert.equal(await panel.locator("li").count(), 2);
      assert.deepEqual(await page.evaluate(() => window.__reads), [null, "page-two", null, "page-two"].map(cursor => ({ cursor, sourceRef: "channel_updates:c0612771-62d3-405a-a298-87a5a4aa3404" })));
      t.diagnostic(`${width}px: initial ${before}px, restored ${restored}px, settled ${final}px`);

      await link.click();
      const sourceLink = page.getByRole("link", { name: "פתח את הודעת המקור" });
      await page.getByText("פרטי המקור", { exact: true }).click();
      await sourceLink.evaluate(el => scrollBy(0, el.getBoundingClientRect().top - 250));
      const findingPlace = (await sourceLink.boundingBox()).y;
      await sourceLink.click();
      await page.getByRole("link", { name: "חזרה למקום הקריאה" }).click();
      await sourceLink.waitFor();
      await page.waitForFunction(() => document.querySelector("article details")?.open);
      assert.ok(Math.abs((await sourceLink.boundingBox()).y - findingPlace) <= 1);
    } finally { await page.close(); }
  });
});
