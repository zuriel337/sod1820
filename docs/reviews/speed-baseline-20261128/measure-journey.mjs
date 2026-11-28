// Speed baseline of the LIVE site (28.11.2026): the path a reader takes on a phone. Read-only, guest, no writes.
// usage: node measure-journey.mjs <base> <post|number|calc> <cold|warm> [net=slow4g]   (one run per call; prints one JSON line)
// post/number: home (full load) -> click "העולם" -> open the finding "הודו" (card pressed + #world-plane-india) -> click the post / number link -> go back.
// calc: direct entry to /gematria -> field visible -> type -> first result.
const pw = await import("/opt/node22/lib/node_modules/playwright/index.mjs"); const { chromium, devices } = pw.default || pw;
const [base, kind, mode, net = "slow4g"] = [process.argv[2], process.argv[3], process.argv[4], process.argv[5]];
const prof = { slow4g: { offline: false, latency: 150, downloadThroughput: 1.6 * 1024 * 1024 / 8, uploadThroughput: 750 * 1024 / 8 }, fast: { offline: false, latency: 20, downloadThroughput: 20 * 1024 * 1024 / 8, uploadThroughput: 10 * 1024 * 1024 / 8 } }[net];
const b = await chromium.launch({ executablePath: "/usr/bin/chromium", args: ["--no-sandbox"] });
const ctx = await b.newContext({ ...devices["Pixel 7"] });
const sampler = () => { window.__ls = []; window.__s = []; window.__t0 = performance.now();
  new PerformanceObserver(l => { for (const e of l.getEntries()) if (!e.hadRecentInput && e.value > 0.0005) window.__ls.push({ t: Math.round(e.startTime), v: +e.value.toFixed(4), n: (e.sources || []).slice(0, 2).map(s => { const n = s.node; return (n && (n.tagName + (n.className && typeof n.className === "string" ? "." + n.className.split(" ")[0] : ""))) + " " + Math.round(s.previousRect.y) + ">" + Math.round(s.currentRect.y); }) }); }).observe({ type: "layout-shift", buffered: true });
  setInterval(() => { const m = document.querySelector("main") || document.body; window.__s.push({ t: Math.round(performance.now()), busy: !!document.querySelector(".sod-canonical-progress,[aria-busy=true]"), len: (m.innerText || "").length, root: !!document.querySelector(".sod29-root") }); }, 60); };
await ctx.addInitScript(sampler);
const visit = async (p, label) => { // returns metrics for one journey on page p
  const r = {}; globalThis.__r = r; const now = () => p.evaluate(() => Math.round(performance.now()));
  const step = async (name, fn) => { const a = await now(); const out = await fn(); const z = await now(); r[name] = { ...(out || {}), from: a, to: z }; };
  const cdp = await ctx.newCDPSession(p); await cdp.send("Network.enable"); await cdp.send("Network.emulateNetworkConditions", prof); await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  if (kind === "calc") {
    await p.goto(base + "/gematria", { waitUntil: "commit", timeout: 90000 });
    const sel = "input[type=text], textarea, input:not([type])";
    await p.waitForSelector(sel, { state: "visible", timeout: 90000 }); r.fieldVisible = await now();
    await p.locator(sel).first().click(); await p.keyboard.type("אבג", { delay: 30 }); const tt = await now();
    await p.waitForFunction(() => [...document.querySelectorAll("[class*=calcpro-tile], .sod29-calcpro-tile")].some(e => /[1-9]/.test(e.innerText || "")), null, { timeout: 90000 }); r.result = await now(); r.typeToResult = r.result - tt;
  } else {
    await p.goto(base + "/", { waitUntil: "commit", timeout: 90000 });
    await p.waitForFunction(() => document.body && (document.body.innerText || "").trim().length > 5, null, { timeout: 90000 }); r.textScreen = await now();
    await p.waitForSelector('a[href="/world"]', { state: "visible", timeout: 90000 }); await p.waitForFunction(() => !!document.querySelector(".sod29-root"), null, { timeout: 90000 }); r.homeApp = await now();
    await p.waitForTimeout(2500);
    await p.locator('button[aria-label="פתח ניווט"]:visible').first().click(); await p.waitForSelector('.sod29-mobile-drawer a[href="/world"]', { timeout: 30000 }); await p.waitForTimeout(600);
    await step("toWorld", async () => { await p.locator('.sod29-mobile-drawer a[href="/world"]').first().click(); await p.waitForSelector("button.sod29-world-entry-card", { state: "visible", timeout: 90000 }); return { ready: await now() }; });
    await p.waitForTimeout(2500);
    const card = p.locator("main button", { hasText: "הודו" }).first(); await card.scrollIntoViewIfNeeded(); await p.waitForTimeout(800);
    r.cardTopBefore = Math.round((await card.boundingBox()).y); r.yBefore = await p.evaluate(() => Math.round(scrollY));
    await step("openFinding", async () => { await card.click(); await p.waitForFunction(() => [...document.querySelectorAll("main button")].some(x => /הודו/.test(x.innerText) && x.getAttribute("aria-pressed") === "true"), null, { timeout: 30000 }); return { marked: await now() }; });
    await p.waitForTimeout(2000);
    r.cardTopAfter = Math.round((await card.boundingBox()).y); r.yAfterOpen = await p.evaluate(() => Math.round(scrollY)); r.hash = new URL(p.url()).hash;
    const tap = async () => { if (kind === "post") { const pb = p.locator("button", { hasText: "לקריאת פוסט המטוס" }).first(); await pb.scrollIntoViewIfNeeded(); r.yAtTap = await p.evaluate(() => Math.round(scrollY)); await pb.click(); return; }
      const l = p.locator("a[href='/number/4307']").first(); const det = l.locator("xpath=ancestor::details[1]"); const sum = det.locator("summary").first();
      await sum.evaluate(e => e.scrollIntoView({ block: "center" })); await p.waitForTimeout(700); await sum.click(); await p.waitForTimeout(900);
      await l.evaluate(e => e.scrollIntoView({ block: "center" })); await p.waitForTimeout(700); const bb = await l.boundingBox(); r.yAtTap = await p.evaluate(() => Math.round(scrollY)); await p.mouse.click(bb.x + bb.width / 2, bb.y + bb.height / 2); };
    r.yAtLinkClick = r.yAfterOpen; if (process.env.DBG) console.error('DBG', p.url(), await p.$$eval('a[href^="/post/"],a[href^="/number/"]', a => a.slice(0, 6).map(x => x.getAttribute('href') + ' vis=' + getComputedStyle(x).visibility + ' op=' + getComputedStyle(x).opacity + ' inert=' + !!x.closest('[inert],[hidden],[aria-hidden=true]') + ' w=' + Math.round(x.getBoundingClientRect().width) + ' y=' + Math.round(x.getBoundingClientRect().top))));
    await step("toTarget", async () => { await tap(); const t1 = await now();
      if (kind === "post") { await p.waitForFunction(() => { const a = document.querySelector("article, main"); return a && (a.innerText || "").length > 800 && !document.querySelector(".sod-canonical-progress"); }, null, { timeout: 90000 }); return { readable: await now(), clickAt: t1 }; }
      await p.waitForURL(/\/number\//, { timeout: 30000, waitUntil: "commit" }); await p.waitForSelector("input[type=text], input:not([type]), textarea", { state: "visible", timeout: 90000 }); return { usable: await now(), clickAt: t1 }; });
    await p.waitForTimeout(2500);
    await step("back", async () => { await p.goBack({ waitUntil: "commit" }); await p.waitForSelector("button.sod29-world-entry-card", { state: "visible", timeout: 90000 }); return { worldBack: await now() }; });
    await p.waitForTimeout(2500);
    r.markedAfterBack = await p.evaluate(() => [...document.querySelectorAll("main button")].some(x => /הודו/.test(x.innerText) && x.getAttribute("aria-pressed") === "true"));
    r.yAfterBack = await p.evaluate(() => Math.round(scrollY)); r.hashAfterBack = new URL(p.url()).hash;
    const c2 = p.locator("main button", { hasText: "הודו" }).first(); r.cardTopAfterBack = Math.round((await c2.boundingBox()).y);
  }
  const data = await p.evaluate(() => ({ ls: window.__ls, s: window.__s }));
  r.cls = +data.ls.reduce((a, x) => a + x.v, 0).toFixed(4); r.shifts = data.ls.slice(0, 8);
  const progressMs = (a, z) => data.s.filter(x => x.t >= a && x.t <= z && x.busy).length * 60; // time the loading frame was on screen inside a step (60 ms samples)
  for (const k of ["toWorld", "openFinding", "toTarget", "back"]) if (r[k]) { r[k].loadingFrameMs = progressMs(r[k].from, r[k].to); r[k].shiftsInStep = data.ls.filter(x => x.t >= r[k].from && x.t <= r[k].to + 600).reduce((a, x) => a + x.v, 0).toFixed(4); }
  return r; };
let p = await ctx.newPage();
if (mode === "warm") { await visit(p, "prime").catch(() => {}); await p.close(); p = await ctx.newPage(); await p.waitForTimeout(500); }
const res = await visit(p, mode).catch(e => ({ error: String(e.message).split('\n').slice(0, 3).join(' | ').slice(0, 300), reached: Object.keys(globalThis.__r || {}) }));
console.log(JSON.stringify({ kind, mode, net, ...res }));
await b.close();
