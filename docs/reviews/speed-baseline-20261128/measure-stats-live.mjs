// /stats on the live site, phone emulation (28.11.2026): entry, first data, early reading position of a row, layout shift. Read-only; no event is sent (event POSTs are counted and answered locally).
// usage: node measure-stats-live.mjs <base> <cold|warm> [net=slow4g]
const pw = await import("/opt/node22/lib/node_modules/playwright/index.mjs"); const { chromium, devices } = pw.default || pw;
const [base, mode, net = "slow4g"] = [process.argv[2], process.argv[3], process.argv[4]];
const prof = { slow4g: { offline: false, latency: 150, downloadThroughput: 1.6 * 1024 * 1024 / 8, uploadThroughput: 750 * 1024 / 8 } }[net];
const b = await chromium.launch({ executablePath: "/usr/bin/chromium", args: ["--no-sandbox"] }); const ctx = await b.newContext({ ...devices["Pixel 7"] });
const ev = []; await ctx.route(/ingest_event|track_visit|rest\/v1\/rpc\/(record_|link_)/, r => { if (r.request().method() === "POST") { let o = {}; try { o = JSON.parse(r.request().postData() || "{}"); } catch {} ev.push((r.request().url().split("/").pop()) + " " + (o.p_surface || "") + "/" + (o.p_event_type || "")); return r.fulfill({ status: 200, contentType: "application/json", body: "{}" }); } return r.continue(); });
await ctx.addInitScript(`window.__noscroll = ${process.env.NOSCROLL === "1"};`);
await ctx.addInitScript(() => { window.__ls = []; window.__t = {}; window.__pos = [];
  new PerformanceObserver(l => { for (const e of l.getEntries()) if (!e.hadRecentInput && e.value > 0.0005) window.__ls.push({ t: Math.round(e.startTime), v: +e.value.toFixed(4), n: (e.sources || []).slice(0, 2).map(s => { const n = s.node; return (n && (n.tagName + (n.className && typeof n.className === "string" ? "." + n.className.split(" ")[0] : ""))) + " " + Math.round(s.previousRect.y) + ">" + Math.round(s.currentRect.y); }) }); }).observe({ type: "layout-shift", buffered: true });
  let scrolled = false;
  const f = () => { const t = Math.round(performance.now()); const T = window.__t;
    if (document.body && !T.text && (document.body.innerText || "").trim().length > 5) T.text = t;
    if (document.querySelector("main.stats29") && !T.app) T.app = t;
    const btn = document.querySelector(".stats29-window button"); if (btn && !T.usable && btn.getBoundingClientRect().width > 0) T.usable = t;
    const h = document.getElementById("stats29-site"); if (h && !T.data) { const g = h.parentElement.querySelector(".stats29-tile"); if (g && /\d/.test(g.textContent)) T.data = t; }
    const row = document.getElementById("stats29-added");
    if (row && !scrolled && !window.__noscroll) { scrolled = true; row.scrollIntoView({ block: "center" }); T.scrolled = t; }
    if (row && scrolled) window.__pos.push({ t, top: Math.round(row.getBoundingClientRect().top), y: Math.round(scrollY) });
    requestAnimationFrame(f); }; requestAnimationFrame(f); });
let p = await ctx.newPage(); const cdp0 = await ctx.newCDPSession(p); await cdp0.send("Network.enable"); await cdp0.send("Network.emulateNetworkConditions", prof); await cdp0.send("Emulation.setCPUThrottlingRate", { rate: 4 });
if (mode === "warm") { await p.goto(base + "/stats", { waitUntil: "load", timeout: 90000 }); await p.waitForTimeout(9000); await p.close(); p = await ctx.newPage(); const c = await ctx.newCDPSession(p); await c.send("Network.enable"); await c.send("Network.emulateNetworkConditions", prof); await c.send("Emulation.setCPUThrottlingRate", { rate: 4 }); ev.length = 0; }
await p.goto(base + "/stats", { waitUntil: "commit", timeout: 90000 }); await p.waitForTimeout(16000);
const d = await p.evaluate(() => ({ t: window.__t, ls: window.__ls, pos: window.__pos }));
const after = d.pos.filter(x => x.t > (d.t.scrolled || 0) + 200); const tops = after.map(x => x.top);
const counts = {}; for (const e of ev) counts[e] = (counts[e] || 0) + 1;
console.log(JSON.stringify({ mode, net, text: d.t.text, app: d.t.app, usable: d.t.usable, data: d.t.data, scrolledAt: d.t.scrolled, rowDriftPx: tops.length ? Math.max(...tops) - Math.min(...tops) : null, rowTopFirst: tops[0], rowTopLast: tops[tops.length - 1], cls: +d.ls.reduce((a, s) => a + s.v, 0).toFixed(4), shifts: d.ls.slice(0, 5), events: counts }));
await b.close();
