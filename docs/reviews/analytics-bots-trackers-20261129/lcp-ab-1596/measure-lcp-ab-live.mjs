// A/B of #1596 on the LIVE document (29.11.2026). One JSON line per run, appended to the output file as soon as the run ends.
// before = the live HTML as served; after = the same live HTML with fetchpriority="low" removed from the backdrop <img> only (exactly the #1596 change).
// Both arms pass through the same interception (document fetched once per run from the live origin and fulfilled), so they are comparable to each other,
// not to an un-intercepted visit. Measurement/analytics requests of this test browser are aborted in both arms (no production write).
// usage: node measure-lcp-ab-live.mjs <out.jsonl> <reps> <url>...
import { appendFileSync } from "node:fs";
const pw = await import("/opt/node22/lib/node_modules/playwright/index.mjs"); const { chromium, devices } = pw.default || pw;
const [out, repsArg, ...urls] = process.argv.slice(2); const reps = +repsArg;
const prof = { offline: false, latency: 150, downloadThroughput: 1.6 * 1024 * 1024 / 8, uploadThroughput: 750 * 1024 / 8 };
const BLOCK = /(\/rest\/v1\/rpc\/(ingest_event|track_visit|record_feedback)|google-analytics\.com|googletagmanager\.com|doubleclick\.net|connect\.facebook\.net|facebook\.com\/tr|\/functions\/v1\/meta-capi)/;
const NEEDLE = /(<img src="[^"]*royal-connected-mobile[^"]*" width="500" height="547" alt="" decoding="async") fetchpriority="low">/;
async function run(url, variant, iter, slot) {
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices["Pixel 7"] });
  await ctx.addInitScript(() => { window.__lcp = []; window.__t = {};
    new PerformanceObserver(l => { for (const e of l.getEntries()) window.__lcp.push({ t: Math.round(e.startTime), size: e.size, tag: e.element?.tagName || null, url: e.url ? e.url.split("/").pop().slice(0, 60) : null, inApp: !!e.element?.closest?.(".sod29-root"), backdrop: !!e.element?.closest?.("#sod29-royal-backdrop") }); }).observe({ type: "largest-contentful-paint", buffered: true });
    new PerformanceObserver(l => { for (const e of l.getEntries()) if (e.name === "first-contentful-paint") window.__t.fcp = Math.round(e.startTime); }).observe({ type: "paint", buffered: true });
    const f = () => { const t = Math.round(performance.now());
      if (document.querySelector(".sod29-root") && !window.__t.app) window.__t.app = t;
      const m = document.querySelector("main"); if (!window.__t.readable && m && (m.innerText || "").trim().length >= 300 && document.fonts && document.fonts.status === "loaded") window.__t.readable = t;
      requestAnimationFrame(f); }; requestAnimationFrame(f); });
  const blocked = []; let docInfo = null;
  await ctx.route("**/*", async route => { const req = route.request(); const u = req.url();
    if (BLOCK.test(u)) { blocked.push(u.replace(/\?.*$/, "").split("/").slice(-1)[0]); return route.abort(); }
    if (req.resourceType() === "document" && req.frame() === req.frame().page().mainFrame() && !docInfo) {
      const resp = await route.fetch(); let body = await resp.text(); const had = (body.match(new RegExp(NEEDLE.source, "g")) || []).length;
      if (variant === "after") body = body.replace(NEEDLE, "$1>");
      const still = (body.match(new RegExp(NEEDLE.source, "g")) || []).length;
      docInfo = { status: resp.status(), had_low_backdrop: had, low_backdrop_after_transform: still, sourceSha: (body.match(/sourceSha["':= ]+([0-9a-f]{7,40})/) || [])[1] || null, entry: (body.match(/assets\/(2029-[A-Za-z0-9_-]+)\.js/) || [])[1] || null, bytes: body.length };
      return route.fulfill({ response: resp, body, headers: { ...resp.headers(), "content-length": String(Buffer.byteLength(body)) } }); }
    return route.continue(); });
  const p = await ctx.newPage(); const cdp = await ctx.newCDPSession(p); await cdp.send("Network.enable"); await cdp.send("Network.emulateNetworkConditions", prof); await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  const started = new Date().toISOString(); let err = null;
  try { await p.goto(url, { waitUntil: "load", timeout: 90000 }); await p.waitForTimeout(10000); } catch (e) { err = e.message.slice(0, 160); }
  const d = await p.evaluate(() => { const res = performance.getEntriesByType("resource"); const bd = res.find(r => /royal-connected-mobile/.test(r.name));
    const lcp = window.__lcp; return { lcp_ms: lcp.length ? lcp[lcp.length - 1].t : null, lcp_last: lcp[lcp.length - 1] || null, lcp_entries: lcp, t: window.__t,
      backdrop_res: bd && { file: bd.name.split("/").pop(), start: Math.round(bd.startTime), requestStart: Math.round(bd.requestStart), responseEnd: Math.round(bd.responseEnd), kb: Math.round(bd.encodedBodySize / 1024) },
      img_fetchpriority: document.querySelector("#sod29-royal-backdrop img")?.getAttribute("fetchpriority") ?? null }; }).catch(e => ({ evalError: e.message.slice(0, 120) }));
  const row = { slot, iter, variant, url: decodeURIComponent(url), started, err, doc: docInfo, blocked_count: blocked.length, ...d };
  appendFileSync(out, JSON.stringify(row) + "\n"); await b.close(); return row; }
let slot = 0;
for (let i = 1; i <= reps; i++) for (const url of urls) { const order = (i + urls.indexOf(url)) % 2 ? ["before", "after"] : ["after", "before"];
  for (const v of order) { const r = await run(url, v, i, ++slot); console.log(slot, v, r.url.slice(20, 45), r.lcp_ms, r.t?.readable, r.doc?.had_low_backdrop, r.doc?.low_backdrop_after_transform, r.img_fetchpriority, r.err || ""); } }
