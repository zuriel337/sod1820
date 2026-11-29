const { chromium, devices } = require("/opt/node22/lib/node_modules/playwright");
const BLOCK = /(\/rest\/v1\/rpc\/(ingest_event|track_visit|record_feedback)|google-analytics|googletagmanager|doubleclick|facebook)/;
const rows = require(process.argv[2]);
(async () => { const b = await chromium.launch();
  for (const n of [1, 10]) { const r = rows[n - 1]; const ctx = await b.newContext({ ...devices["Pixel 7"] });
    await ctx.route("**/*", q => BLOCK.test(q.request().url()) ? q.abort() : q.continue());
    await ctx.addInitScript(() => { try { localStorage.setItem("sod2029:site-updates-seen", "1"); } catch {} });
    const p = await ctx.newPage(); await p.goto(r.url, { waitUntil: "domcontentloaded", timeout: 60000 }); await p.waitForTimeout(6000);
    await p.evaluate(() => { const d = [...document.querySelectorAll("[role=dialog], dialog, [aria-modal=true]")].find(e => e.getBoundingClientRect().height > 200); const btn = d && [...d.querySelectorAll("button")].find(b => /^[×✕x]$/.test(b.textContent.trim())); btn?.click(); });
    await p.waitForTimeout(800);
    const info = await p.evaluate(() => { const vids = [...document.querySelectorAll("video, iframe")].map(v => { const q = v.getBoundingClientRect(); return `${v.tagName} ${Math.round(q.left)}..${Math.round(q.right)} w${Math.round(q.width)} h${Math.round(q.height)} attrW=${v.getAttribute("width")} attrH=${v.getAttribute("height")} style=${(v.getAttribute("style")||"").slice(0,60)}`; });
      return { innerWidth, scrollWidth: document.documentElement.scrollWidth, sideways: document.documentElement.scrollWidth > innerWidth + 1, vids }; });
    console.log(n, JSON.stringify(info));
    await p.evaluate(() => { const v = document.querySelector("video, iframe"); if (v) scrollTo({ top: v.getBoundingClientRect().top + scrollY - 160, behavior: "instant" }); }); await p.waitForTimeout(1500);
    await p.screenshot({ path: `${process.argv[3]}/detail-${n}.png` }); await ctx.close(); }
  await b.close(); })();
