// Royal Foundation parity gate (ZURIEL 337, 17.12.2026): the live product is the protected baseline for every Royal change.
// EXTEND_EXISTING: no new rule system. It is a record/compare tool over the existing read-only transport
// (docs/reviews/public-foundation-20261101/evidence/rpc-read-inventory.json) and the existing page selectors.
//
//   node scripts/royal-parity-2029.mjs capture --origin http://127.0.0.1:PORT --out base.json [--runs 3] [--label name]
//   node scripts/royal-parity-2029.mjs compare base.json candidate.json [--out report.json]
//
// What is recorded per probe (never edited, never written to any server: only GET/HEAD and the allow-listed read RPCs):
//   head      title, description, robots, canonical, og:title / og:description, every JSON-LD block, the H1 list
//   content   headings, internal link hrefs (nav + content), number-page method cards, calculator method tiles and values
//   engine    the calculator values for a fixed set of expressions, read from the rendered tiles
//   perf      request count, transferred decoded bytes, LCP, CLS, time to the first useful element (median of --runs)
// compare: any difference in head / links / engine is a RELEASE BLOCKER until ZURIEL approves it (exit code 1). Content labels and
// performance are reported as deltas: a performance regression beyond the stated tolerance is a blocker, a wording change is listed.
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const mode = args[0];
const opt = (name, fallback = null) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : fallback; };

const NUMBERS = ["358", "1088", "1820"];
// engine expressions: a name, a word, a phrase, and an English phrase, so every language path is represented.
const EXPRESSIONS = ["משיח", "ישראל", "אברהם יצחק ויעקב", "Hello"];
const PERF_TOLERANCE = { requests: 3, bytesPct: 5, lcpPct: 15, cls: 0.01 };

async function loadPlaywright() {
  const candidates = [process.env.PLAYWRIGHT_MODULE, "playwright", "@playwright/test", "/opt/node22/lib/node_modules/playwright/index.mjs"].filter(Boolean);
  for (const c of candidates) { try { return await import(c); } catch { /* try the next */ } }
  throw new Error("playwright is not available; set PLAYWRIGHT_MODULE");
}

function readAllowed() {
  const inv = JSON.parse(fs.readFileSync(new URL("../docs/reviews/public-foundation-20261101/evidence/rpc-read-inventory.json", import.meta.url), "utf8"));
  const names = new Set(inv.functions.map((f) => f.proname));
  names.add("convergence_meter"); names.add("is_number_indexable"); names.add("is_phrase_indexable");
  return names;
}

async function guard(context, origin, audit) {
  const allowed = readAllowed();
  const db = "https://linswmnnkjxvweumprav.supabase.co";
  await context.route("**/*", (route) => {
    const req = route.request(); const u = new URL(req.url()); const method = req.method();
    if (u.origin === origin && method === "GET") return route.continue();
    if (["data:", "blob:"].includes(u.protocol)) return route.continue();
    const rpc = u.pathname.match(/^\/rest\/v1\/rpc\/([^/]+)$/)?.[1];
    const font = ["https://fonts.googleapis.com", "https://fonts.gstatic.com"].includes(u.origin) && method === "GET";
    const publicImage = method === "GET" && u.origin === db && u.pathname.startsWith("/storage/v1/object/public/") && req.resourceType() === "image";
    const read = u.origin === db && ((["GET", "HEAD"].includes(method) && u.pathname.startsWith("/rest/v1/") && (!rpc || allowed.has(rpc))) || (method === "POST" && rpc && allowed.has(rpc)));
    if (font || publicImage || read) return route.continue();
    audit.blocked.push(`${method} ${u.origin}${u.pathname}`);
    return route.abort();
  });
}

const headProbe = () => {
  const meta = (sel) => document.querySelector(sel)?.getAttribute("content") || null;
  const ld = [...document.querySelectorAll('script[type="application/ld+json"]')].map((s) => { try { return JSON.parse(s.textContent); } catch { return s.textContent.trim(); } });
  return {
    title: document.title,
    description: meta('meta[name="description"]'),
    robots: meta('meta[name="robots"]'),
    canonical: document.querySelector('link[rel="canonical"]')?.getAttribute("href") || null,
    ogTitle: meta('meta[property="og:title"]'),
    ogDescription: meta('meta[property="og:description"]'),
    jsonLd: ld,
    h1: [...document.querySelectorAll("h1")].map((e) => e.textContent.trim().replace(/\s+/g, " ")),
  };
};
const contentProbe = () => {
  const norm = (s) => s.trim().replace(/\s+/g, " ");
  const links = [...document.querySelectorAll("a[href]")].map((a) => a.getAttribute("href")).filter((h) => h && !h.startsWith("#") && !h.startsWith("javascript:"));
  return {
    headings: [...document.querySelectorAll("h2,h3")].map((e) => norm(e.textContent)).filter(Boolean),
    links: [...new Set(links)].sort(),
    numberMethods: [...document.querySelectorAll(".sod29-number-v10-method-card")].map((e) => norm(e.textContent)),
    calcTiles: [...document.querySelectorAll(".sod29-calcpro-tile")].map((e) => ({ method: e.getAttribute("data-method"), text: norm(e.textContent) })),
    heroValue: norm(document.querySelector(".sod29-calcpro-hero-value, .sod29-number-v10-root .sod29-number-value")?.textContent || ""),
  };
};

async function observePerf(page) {
  await page.addInitScript(() => {
    window.__royalPerf = { lcp: 0, cls: 0 };
    try { new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__royalPerf.lcp = Math.max(window.__royalPerf.lcp, e.startTime); }).observe({ type: "largest-contentful-paint", buffered: true }); } catch {}
    try { new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__royalPerf.cls += e.value; }).observe({ type: "layout-shift", buffered: true }); } catch {}
  });
}
const median = (xs) => { const s = [...xs].sort((a, b) => a - b); return s.length ? s[Math.floor(s.length / 2)] : null; };

async function capture() {
  const origin = opt("origin"); const out = opt("out"); const runs = Number(opt("runs", "3")); const label = opt("label", "capture");
  if (!origin || !out) throw new Error("--origin and --out are required");
  const pw = await loadPlaywright(); const chromium = pw.chromium || pw.default?.chromium;
  const browser = await chromium.launch(); const audit = { blocked: [] };
  const record = { label, origin, at: new Date().toISOString(), runs, probes: {}, engine: {}, audit };
  const open = async (url, viewport) => {
    const context = await browser.newContext({ viewport, locale: "he-IL", reducedMotion: "no-preference" });
    await context.addInitScript(() => { try { localStorage.setItem("sod2029:theme-preset", "dark"); localStorage.setItem("sod2029:theme-preset-seeded", "1"); } catch {} });
    await guard(context, origin, audit);
    const page = await context.newPage(); await observePerf(page);
    const errors = []; page.on("pageerror", (e) => errors.push(String(e).slice(0, 160)));
    const started = Date.now(); await page.goto(origin + url, { waitUntil: "load", timeout: 60000 });
    return { context, page, errors, started };
  };
  for (const n of NUMBERS) {
    for (const [name, viewport] of [["mobile", { width: 390, height: 844 }], ["desktop", { width: 1440, height: 900 }]]) {
      const perf = { requests: [], bytes: [], lcp: [], cls: [], usefulMs: [] }; let head = null; let content = null; let errs = [];
      for (let i = 0; i < runs; i++) {
        const { context, page, errors, started } = await open(`/2029/number/${n}`, viewport);
        await page.waitForSelector(".sod29-number-v10-method-card", { timeout: 60000 }).catch(() => {});
        const useful = Date.now() - started; await page.waitForTimeout(4000);
        if (i === 0) { head = await page.evaluate(headProbe); content = await page.evaluate(contentProbe); errs = errors; }
        const m = await page.evaluate(() => ({ perf: window.__royalPerf, res: performance.getEntriesByType("resource").map((r) => r.decodedBodySize || 0) }));
        perf.requests.push(m.res.length); perf.bytes.push(m.res.reduce((a, b) => a + b, 0)); perf.lcp.push(m.perf.lcp); perf.cls.push(m.perf.cls); perf.usefulMs.push(useful);
        await context.close();
      }
      record.probes[`number/${n}/${name}`] = { head, content, errors: errs, perf: Object.fromEntries(Object.entries(perf).map(([k, v]) => [k, median(v)])) };
    }
  }
  for (const expr of EXPRESSIONS) {
    const { context, page, errors } = await open("/2029/calculator", { width: 1440, height: 900 });
    const input = page.locator(".sod29-calcpro input").first();
    await input.waitFor({ timeout: 60000 }).catch(() => {});
    await input.fill(expr).catch(() => {}); await page.waitForTimeout(6000);
    record.engine[expr] = { ...(await page.evaluate(contentProbe)), errors };
    if (expr === EXPRESSIONS[0]) record.probes["calculator/head"] = { head: await page.evaluate(headProbe) };
    await context.close();
  }
  await browser.close();
  fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
  fs.writeFileSync(out, JSON.stringify(record, null, 2));
  console.log(`captured ${Object.keys(record.probes).length} probes + ${Object.keys(record.engine).length} expressions -> ${out}; blocked writes: ${audit.blocked.length}`);
}

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const setDiff = (a = [], b = []) => ({ removed: a.filter((x) => !b.includes(x)), added: b.filter((x) => !a.includes(x)) });

function compare() {
  const baseFile = args[1]; const candFile = args[2]; const out = opt("out");
  const base = JSON.parse(fs.readFileSync(baseFile, "utf8")); const cand = JSON.parse(fs.readFileSync(candFile, "utf8"));
  const blockers = []; const deltas = [];
  for (const key of Object.keys(base.probes)) {
    const a = base.probes[key]; const b = cand.probes[key];
    if (!b) { blockers.push({ key, kind: "probe-missing" }); continue; }
    for (const f of ["title", "description", "robots", "canonical", "ogTitle", "ogDescription"]) if (a.head?.[f] !== b.head?.[f]) blockers.push({ key, kind: `head.${f}`, base: a.head?.[f], candidate: b.head?.[f] });
    if (!same(a.head?.jsonLd, b.head?.jsonLd)) blockers.push({ key, kind: "head.jsonLd", base: a.head?.jsonLd, candidate: b.head?.jsonLd });
    if (!same(a.head?.h1, b.head?.h1)) blockers.push({ key, kind: "head.h1", base: a.head?.h1, candidate: b.head?.h1 });
    if (a.content) {
      const links = setDiff(a.content.links, b.content?.links);
      if (links.removed.length) blockers.push({ key, kind: "links.removed", removed: links.removed });
      if (links.added.length) deltas.push({ key, kind: "links.added", added: links.added });
      const methods = setDiff(a.content.numberMethods, b.content?.numberMethods);
      if (methods.removed.length) blockers.push({ key, kind: "numberMethods.removed", removed: methods.removed });
      const heads = setDiff(a.content.headings, b.content?.headings);
      if (heads.removed.length || heads.added.length) deltas.push({ key, kind: "headings", ...heads });
    }
    if (a.errors?.length !== b.errors?.length) deltas.push({ key, kind: "pageerrors", base: a.errors, candidate: b.errors });
    const pa = a.perf; const pb = b.perf;
    if (pa && pb) {
      if (pb.requests > pa.requests + PERF_TOLERANCE.requests) blockers.push({ key, kind: "perf.requests", base: pa.requests, candidate: pb.requests });
      if (pa.bytes && pb.bytes > pa.bytes * (1 + PERF_TOLERANCE.bytesPct / 100)) blockers.push({ key, kind: "perf.bytes", base: pa.bytes, candidate: pb.bytes });
      if (pa.lcp && pb.lcp > pa.lcp * (1 + PERF_TOLERANCE.lcpPct / 100)) blockers.push({ key, kind: "perf.lcp", base: Math.round(pa.lcp), candidate: Math.round(pb.lcp) });
      if (pb.cls > pa.cls + PERF_TOLERANCE.cls) blockers.push({ key, kind: "perf.cls", base: pa.cls, candidate: pb.cls });
      deltas.push({ key, kind: "perf", base: pa, candidate: pb });
    }
  }
  for (const expr of Object.keys(base.engine)) {
    const a = base.engine[expr]; const b = cand.engine[expr];
    if (!b) { blockers.push({ key: `engine/${expr}`, kind: "expression-missing" }); continue; }
    const norm = (tiles) => tiles.map((t) => `${t.method}|${t.text.match(/[\d,]+(?:\.\d+)?|—/g)?.join(" ") || ""}`);
    const d = setDiff(norm(a.calcTiles), norm(b.calcTiles));
    if (d.removed.length || d.added.length) blockers.push({ key: `engine/${expr}`, kind: "calculator-values", ...d });
    if (a.heroValue !== b.heroValue) blockers.push({ key: `engine/${expr}`, kind: "hero-value", base: a.heroValue, candidate: b.heroValue });
    const l = setDiff(a.links, b.links); if (l.removed.length) blockers.push({ key: `engine/${expr}`, kind: "links.removed", removed: l.removed });
  }
  const report = { base: { label: base.label, at: base.at }, candidate: { label: cand.label, at: cand.at }, tolerance: PERF_TOLERANCE, blockers, deltas, verdict: blockers.length ? "BLOCKED" : "PARITY" };
  if (out) { fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true }); fs.writeFileSync(out, JSON.stringify(report, null, 2)); }
  console.log(`parity verdict: ${report.verdict} · blockers ${blockers.length} · listed deltas ${deltas.filter((d) => d.kind !== "perf").length}`);
  for (const b of blockers.slice(0, 40)) console.log(" BLOCKER", JSON.stringify(b).slice(0, 300));
  process.exit(blockers.length ? 1 : 0);
}

if (mode === "capture") await capture();
else if (mode === "compare") compare();
else { console.error("usage: capture --origin URL --out FILE | compare BASE CANDIDATE"); process.exit(2); }
