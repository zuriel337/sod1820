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
    try { window.__royalPerf.shifts = []; new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) { window.__royalPerf.cls += e.value; window.__royalPerf.shifts.push({ t: Math.round(e.startTime), v: +e.value.toFixed(4), n: (e.sources || []).slice(0, 3).map((x) => { const el = x.node && (x.node.nodeType === 1 ? x.node : x.node.parentElement); return el ? el.tagName.toLowerCase() + "." + String(el.className || "").split(" ")[0] + " h" + Math.round(x.previousRect.height) + ">" + Math.round(x.currentRect.height) + " y" + Math.round(x.previousRect.y) + ">" + Math.round(x.currentRect.y) : "?"; }) }); } }).observe({ type: "layout-shift", buffered: true }); } catch {}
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

// --- page families (ZURIEL 337, 17.12.2026): every family of the public router, mobile + desktop, guest, read-only -------------
// The probes come from docs/reviews/royal-unified-preview-20261217/parity-families.json. Tiers: smoke = the first probe of each family,
// full = every probe (edge cases included). Only GET navigations on the local origin and the allow-listed read RPCs are ever sent.
const FAMILIES_FILE = "docs/reviews/royal-unified-preview-20261217/parity-families.json";
const controlsProbe = () => {
  const norm = (s) => s.trim().replace(/\s+/g, " ");
  const visible = (e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== "hidden" && s.display !== "none"; };
  const labels = [...document.querySelectorAll("button, [role=button], [role=tab], summary, input, select, textarea")].filter(visible)
    .map((e) => `${e.tagName.toLowerCase()}:${norm(e.getAttribute("aria-label") || e.textContent || e.getAttribute("placeholder") || e.getAttribute("name") || "")}`).filter((x) => !x.endsWith(":"));
  return { controls: [...new Set(labels)].sort(), landmarks: { nav: document.querySelectorAll("nav").length, main: document.querySelectorAll("main").length, form: document.forms.length }, textLength: document.body.innerText.length };
};

async function familiesCapture() {
  const origin = opt("origin"); const out = opt("out"); const tier = opt("tier", "smoke"); const label = opt("label", "families");
  if (!origin || !out) throw new Error("--origin and --out are required");
  const manifest = JSON.parse(fs.readFileSync(FAMILIES_FILE, "utf8"));
  const only = opt("only") ? new Set(opt("only").split(",")) : null;
  const pw = await loadPlaywright(); const chromium = pw.chromium || pw.default?.chromium;
  const browser = await chromium.launch(); const audit = { blocked: [] };
  const record = { label, origin, tier, at: new Date().toISOString(), probes: {}, engine: {}, rolesUnverified: {}, audit };
  const openPage = async (url, viewport) => {
    const context = await browser.newContext({ viewport, locale: "he-IL" });
    await context.addInitScript(() => { try { localStorage.setItem("sod2029:theme-preset", "dark"); localStorage.setItem("sod2029:theme-preset-seeded", "1"); } catch {} });
    await guard(context, origin, audit);
    const page = await context.newPage(); await observePerf(page);
    const errors = []; page.on("pageerror", (e) => errors.push(String(e).slice(0, 160)));
    const resp = await page.goto(origin + url, { waitUntil: "load", timeout: 60000 }).catch((e) => { errors.push(`goto: ${String(e).slice(0, 100)}`); return null; });
    await page.waitForSelector("h1, main", { timeout: 15000 }).catch(() => {});
    // Settle: the robots meta, canonical, title, the number of controls and the amount of text arrive asynchronously (admission RPCs, lazy panels).
    // Record only after the page has been unchanged for four consecutive polls (max 25s): a still-loading page proves nothing.
    let last = ""; let stable = 0;
    for (let i = 0; i < 36 && stable < 4; i++) {
      await page.waitForTimeout(700);
      const sig = await page.evaluate(() => [document.querySelector('meta[name="robots"]')?.content, document.querySelector('link[rel="canonical"]')?.href, document.title, document.querySelectorAll("button, a[href]").length, Math.round(document.body.innerText.length / 20)].join("|")).catch(() => "");
      stable = sig === last ? stable + 1 : 0; last = sig;
    }
    return { context, page, errors, status: resp?.status() ?? null };
  };
  for (const fam of manifest.families) {
    if (only && !only.has(fam.id)) continue;
    if (fam.rolesPending) record.rolesUnverified[fam.id] = fam.rolesPending;
    const probes = tier === "smoke" ? fam.probes.slice(0, 1) : fam.probes;
    for (const probe of probes) {
      let url = probe.url;
      if (probe.discover) {
        const { context, page } = await openPage(probe.discover.from, manifest.viewports.desktop);
        url = await page.evaluate((sel) => document.querySelector(sel)?.getAttribute("href") || null, probe.discover.selector); await context.close();
        if (!url) { record.probes[`${fam.id}/${probe.id}`] = { discovered: null, optional: Boolean(probe.discover.optional) }; continue; }
      }
      for (const [vp, viewport] of Object.entries(manifest.viewports)) {
        const { context, page, errors, status } = await openPage(url, viewport);
        const m = await page.evaluate(() => ({ perf: window.__royalPerf, res: performance.getEntriesByType("resource").map((r) => r.decodedBodySize || 0) }));
        // --runs N: the first load records the content; N-1 more loads add to the performance sample (the median is reported, never one noisy run).
        const sample = { requests: [m.res.length], bytes: [m.res.reduce((x, y) => x + y, 0)], lcp: [m.perf.lcp], cls: [m.perf.cls] };
        for (let r = 1; r < Number(opt("runs", "1")); r++) {
          const again = await openPage(url, viewport);
          const mm = await again.page.evaluate(() => ({ perf: window.__royalPerf, res: performance.getEntriesByType("resource").map((q) => q.decodedBodySize || 0) }));
          sample.requests.push(mm.res.length); sample.bytes.push(mm.res.reduce((x, y) => x + y, 0)); sample.lcp.push(mm.perf.lcp); sample.cls.push(mm.perf.cls); await again.context.close();
        }
        record.probes[`${fam.id}/${probe.id}/${vp}`] = {
          shifts: m.perf.shifts || [], url, edge: probe.edge || null, status, finalPath: await page.evaluate(() => location.pathname + location.search),
          head: await page.evaluate(headProbe), content: await page.evaluate(contentProbe), ui: await page.evaluate(controlsProbe), errors,
          perf: { requests: median(sample.requests), bytes: median(sample.bytes), lcp: median(sample.lcp), cls: median(sample.cls), n: sample.requests.length },
        };
        await context.close();
      }
    }
    if (fam.engine && (tier === "full" || fam.id === "gematria-calculators")) {
      const list = tier === "smoke" ? fam.engine.slice(0, 4) : fam.engine;
      for (const expr of list) {
        const { context, page, errors } = await openPage("/2029/calculator", manifest.viewports.desktop);
        const input = page.locator(".sod29-calcpro input").first(); await input.waitFor({ timeout: 30000 }).catch(() => {});
        await input.fill(expr).catch(() => {}); await page.waitForTimeout(5000);
        record.engine[expr] = { ...(await page.evaluate(contentProbe)), errors }; await context.close();
      }
    }
  }

  // Guest interactions of the global bar: each entry is clicked, and what it opens (controls, links) and which read RPCs it fires are recorded.
  record.interactions = {};
  if (tier === "full" || opt("interactions")) for (const it of manifest.interactions || []) for (const [vp, viewport] of Object.entries(manifest.viewports)) {
    const { context, page } = await openPage(it.url, viewport); const key = `${it.id}/${vp}`; record.interactions[key] = {};
    const visibleControls = () => page.evaluate(controlsProbe).then((r) => r.controls);
    for (const label of manifest.dockLabels || []) {
      const target = page.locator(`.sod29-command-island [aria-label^="${label}"], .sod29-command-island button:has(small:text-is("${label}"))`).first();
      if (!(await target.count())) { record.interactions[key][label] = { present: false }; continue; }
      const before = new Set(await visibleControls()); const seen = [];
      const onReq = (r) => { const u = new URL(r.url()); const rpc = u.pathname.match(/\/rest\/v1\/rpc\/([^/]+)/)?.[1]; if (rpc) seen.push(rpc); }; page.on("request", onReq);
      await target.click({ timeout: 4000 }).catch(() => {}); await page.waitForTimeout(1200);
      const after = await visibleControls(); page.off("request", onReq);
      record.interactions[key][label] = { present: true, expanded: await target.getAttribute("aria-expanded").catch(() => null), opened: after.filter((c) => !before.has(c)), rpcs: [...new Set(seen)].sort() };
      await page.keyboard.press("Escape").catch(() => {}); await page.waitForTimeout(400);
    }
    await context.close();
  }
  await browser.close();
  fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true }); fs.writeFileSync(out, JSON.stringify(record, null, 2));
  console.log(`families captured (${tier}): ${Object.keys(record.probes).length} probes + ${Object.keys(record.engine).length} expressions -> ${out}; blocked writes: ${audit.blocked.length}`);
}

function familiesCompare() {
  const base = JSON.parse(fs.readFileSync(args[1], "utf8")); const cand = JSON.parse(fs.readFileSync(args[2], "utf8")); const out = opt("out");
  // Live content rotates (carousels, counters, "new" badges). A second capture of the SAME baseline build defines the noise: anything that differs
  // between the two baseline captures is excluded from the comparison and is listed, so a real change can never hide behind it.
  const noiseFile = opt("noise"); const base2 = noiseFile ? JSON.parse(fs.readFileSync(noiseFile, "utf8")) : null;
  const noisy = (key, field, items) => { const o = base2?.probes?.[key]; if (!o || o.discovered === null) return new Set(); const other = field === "links" ? o.content?.links : o.ui?.controls; const d = setDiff(items, other || []); return new Set([...d.removed, ...d.added]); };
  const noiseLog = [];
  // --also-candidate a.json,b.json: more captures of the SAME candidate. Live items (rotating samples) count as removed only when they are absent in ALL candidate captures; a persistent removal still blocks.
  const alsoFiles = (opt("also-candidate") || "").split(",").filter(Boolean).map((f) => JSON.parse(fs.readFileSync(f, "utf8")));
  const seenElsewhere = (key, field, item) => alsoFiles.some((c) => { const q = c.probes?.[key]; const list = field === "links" ? q?.content?.links : q?.ui?.controls; return Array.isArray(list) && list.includes(item); });
  let approvals = []; try { approvals = JSON.parse(fs.readFileSync("docs/reviews/royal-unified-preview-20261217/parity-approvals.json", "utf8")).approvals || []; } catch {}
  const idOk = (a) => /^[0-9a-f]{8}/i.test(String(a.decisionId || "")) && a.approvedBy === "ZURIEL";
  // "control-all": one exact control name approved for every probe (a shared-frame control that moved), never a pattern; the moved capability is proven separately by the actions parity.
  const approvedControl = (key, what) => approvals.some((a) => idOk(a) && ((a.kind === "control" && a.probe === key && a.control === what) || (a.kind === "control-all" && a.control === what)));
  const blockers = []; const deltas = []; const skipped = [];
  for (const key of Object.keys(base.probes)) {
    const a = base.probes[key]; const b = cand.probes[key];
    if (a.discovered === null) { skipped.push(key); continue; }
    if (!b) { blockers.push({ key, kind: "probe-missing" }); continue; }
    // Fail closed: a probe that rendered the not-found page proves nothing (two identical 404 pages are not parity) unless the manifest expects a 404.
    for (const [side, p] of [["base", a], ["candidate", b]]) if (p.head.h1.some((h) => /העמוד לא נמצא/.test(h)) && !/404|unknown|no such|missing|not a valid|invalid|non numeric/i.test(`${p.edge || ""} ${p.url}`)) blockers.push({ key, kind: "probe-not-rendered", side, url: p.url });
    for (const f of ["title", "description", "robots", "canonical", "ogTitle", "ogDescription"]) if (a.head[f] !== b.head[f]) blockers.push({ key, kind: `head.${f}`, base: a.head[f], candidate: b.head[f] });
    if (!same(a.head.jsonLd, b.head.jsonLd)) blockers.push({ key, kind: "head.jsonLd" });
    if (!same(a.head.h1, b.head.h1)) blockers.push({ key, kind: "head.h1", base: a.head.h1, candidate: b.head.h1 });
    if (a.finalPath !== b.finalPath) blockers.push({ key, kind: "address.changed", base: a.finalPath, candidate: b.finalPath });
    const nl = noisy(key, "links", a.content.links); const nc = noisy(key, "controls", a.ui.controls);
    if (nl.size || nc.size) noiseLog.push({ key, links: [...nl], controls: [...nc] });
    const links = setDiff(a.content.links, b.content.links); links.removed = links.removed.filter((x) => !nl.has(x) && !seenElsewhere(key, "links", x)); links.added = links.added.filter((x) => !nl.has(x));
    if (links.removed.length) blockers.push({ key, kind: "links.removed", removed: links.removed });
    if (links.added.length) deltas.push({ key, kind: "links.added", added: links.added });
    // A control survives a change of its accessible name that only adds/removes digits or separators (e.g. a chip that now also announces its value).
    const squash = (c) => c.replace(/[\d\s·•\-–—:,.()[\]"'׳״/|]/g, "");
    const candSquashed = b.ui.controls.map(squash);
    const controls = setDiff(a.ui.controls, b.ui.controls);
    controls.removed = controls.removed.filter((c) => !candSquashed.some((x) => x === squash(c) || x.includes(squash(c)) || (x.length > 6 && squash(c).includes(x))));
    const lostControls = controls.removed.filter((c) => !nc.has(c) && !approvedControl(key, c) && !seenElsewhere(key, "controls", c));
    if (lostControls.length) blockers.push({ key, kind: "controls.removed", removed: lostControls });
    if (controls.added.length) deltas.push({ key, kind: "controls.added", added: controls.added });
    if (b.errors.length > a.errors.length) blockers.push({ key, kind: "pageerrors.increased", base: a.errors, candidate: b.errors });
    if (a.ui.textLength && b.ui.textLength < a.ui.textLength * 0.6) blockers.push({ key, kind: "public-content.shrank", base: a.ui.textLength, candidate: b.ui.textLength });
    const reqNoise = base2?.probes?.[key]?.perf ? Math.abs(base2.probes[key].perf.requests - a.perf.requests) : 0;
    if (b.perf.requests > a.perf.requests + PERF_TOLERANCE.requests + reqNoise) blockers.push({ key, kind: "perf.requests", base: a.perf.requests, candidate: b.perf.requests });
    if (b.perf.cls > a.perf.cls + PERF_TOLERANCE.cls && b.perf.cls > 0.001) blockers.push({ key, kind: "perf.cls", base: a.perf.cls, candidate: b.perf.cls });
    deltas.push({ key, kind: "perf", base: a.perf, candidate: b.perf });
  }
  for (const expr of Object.keys(base.engine || {})) {
    const a = base.engine[expr]; const b = cand.engine?.[expr];
    if (!b) { blockers.push({ key: `engine/${expr}`, kind: "expression-missing" }); continue; }
    const norm = (tiles) => tiles.map((t) => `${t.method}|${t.text.match(/[\d,]+(?:\.\d+)?|—/g)?.join(" ") || ""}`);
    const d = setDiff(norm(a.calcTiles), norm(b.calcTiles)); if (d.removed.length || d.added.length) blockers.push({ key: `engine/${expr}`, kind: "calculator-values", ...d });
    if (a.heroValue !== b.heroValue) blockers.push({ key: `engine/${expr}`, kind: "hero-value", base: a.heroValue, candidate: b.heroValue });
  }
  for (const key of Object.keys(base.interactions || {})) for (const [label, a] of Object.entries(base.interactions[key])) {
    const b = cand.interactions?.[key]?.[label]; const k = `interaction/${key}/${label}`;
    if (!b) { blockers.push({ key: k, kind: "interaction-missing" }); continue; }
    if (a.present && !b.present) {
      // An exact approval may move a bar control into another bar control (337, v14 §1: share moved to עוד); the capability must then be listed inside that control's opened panel.
      const mv = approvals.find((x) => idOk(x) && x.kind === "bar-control" && x.label === label && x.movedTo);
      const inside = mv ? (cand.interactions?.[key]?.[mv.movedTo]?.opened || []).some((c) => String(c).includes(label)) : false;
      if (!(mv && inside)) blockers.push({ key: k, kind: "bar-control.removed", ...(mv ? { movedTo: mv.movedTo, foundInside: false } : {}) });
      continue;
    }
    if (a.present) {
      if (a.expanded !== b.expanded) blockers.push({ key: k, kind: "expanded.changed", base: a.expanded, candidate: b.expanded });
      // Live items inside an opened panel (findings, arrivals, counters) rotate: only the static controls (short labels, no digits) are compared.
      const statics = (xs) => (xs || []).filter((c) => !/\d/.test(c) && c.length <= 48);
      const sq = (c) => c.replace(/[\s·•\-–—:,.()[\]"'׳״/|⌄✦◈]/g, "");
      const candSet = statics(b.opened).map(sq);
      const o2 = base2?.interactions?.[key]?.[label]; const noiseSet = new Set(o2 ? [...(a.opened || []).filter((c) => !(o2.opened || []).includes(c)), ...(o2.opened || []).filter((c) => !(a.opened || []).includes(c))].map(sq) : []);
      const lost = statics(a.opened).filter((c) => !candSet.includes(sq(c)) && !noiseSet.has(sq(c))); if (lost.length) blockers.push({ key: k, kind: "opened-controls.removed", removed: lost });
      const rl = (a.rpcs || []).filter((c) => !(b.rpcs || []).includes(c)); if (rl.length) blockers.push({ key: k, kind: "action-rpc.removed", removed: rl });
    }
  }
  const unverified = { roles: cand.rolesUnverified || {}, note: "registered / admin / write paths: only in the isolated QA environment (site-qa-2029.yml); never against production" };
  const report = { base: { label: base.label, tier: base.tier }, candidate: { label: cand.label, tier: cand.tier }, probes: Object.keys(base.probes).length, covered: Object.keys(cand.probes), skippedOptionalDiscovery: skipped, noise: noiseLog, noiseSource: noiseFile ? base2.label : null, blockers, deltas, unverified, verdict: blockers.length ? "BLOCKED" : "PARITY (guest, local server)" };
  if (out) { fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true }); fs.writeFileSync(out, JSON.stringify(report, null, 2)); }
  console.log(`families verdict: ${report.verdict} · probes ${report.probes} · blockers ${blockers.length} · deltas ${deltas.filter((d) => d.kind !== "perf").length}`);
  for (const x of blockers.slice(0, 60)) console.log(" BLOCKER", JSON.stringify(x).slice(0, 320));
  process.exit(blockers.length ? 1 : 0);
}

// ACTIONS parity (ZURIEL 337, cc9a1ef2): the original action must EXECUTE, not only appear. Guest, read-only guard, per side; outcome signature compared.
async function actionsRun() {
  const { chromium } = await loadPlaywright(); const origin = opt("origin"); const side = opt("side"); const out = opt("out");
  const only = opt("only") ? new Set(opt("only").split(",")) : null;
  const manifest = JSON.parse(fs.readFileSync("docs/reviews/royal-unified-preview-20261217/parity-actions.json", "utf8"));
  const browser = await chromium.launch(); const record = { side, origin, actions: {} };
  for (const a of manifest.actions) {
    if (only && !only.has(a.id)) continue;
    const audit = { blocked: [] }; const seen = [];
    const context = await browser.newContext({ viewport: manifest.viewport, locale: "he-IL" });
    await context.addInitScript(() => { try { localStorage.setItem("sod2029:theme-preset", "dark"); localStorage.setItem("sod2029:theme-preset-seeded", "1"); } catch {} });
    await guard(context, origin, audit);
    const page = await context.newPage(); const errors = []; page.on("pageerror", (e) => errors.push(String(e).slice(0, 120)));
    page.on("request", (r) => { const u = new URL(r.url()); if (/\/(?:functions\/v1|rest\/v1\/rpc)\//.test(u.pathname)) seen.push(`${r.method()} ${u.pathname.replace(/^.*?(functions\/v1\/|rest\/v1\/rpc\/)/, "$1")}`); });
    await page.goto(origin + a.path, { waitUntil: "load", timeout: 60000 }).catch(() => {});
    await page.waitForSelector("h1, main", { timeout: 15000 }).catch(() => {}); await page.waitForTimeout(6000);
    const before = seen.length; const result = { steps: [], error: null };
    for (const st of [...(a.steps.both || []), ...(a.steps[side] || [])]) {
      try { const loc = page.locator(st.click).nth(st.nth || 0); await loc.waitFor({ state: "visible", timeout: 20000 }); await loc.click({ timeout: 10000 }); await page.waitForTimeout(2500); result.steps.push("ok"); }
      catch (e) { result.steps.push("fail"); result.error = String(e).split("\n")[0].slice(0, 140); break; }
    }
    const o = a.observe || {}; const obs = {};
    if (o.visible) obs.visible = Object.fromEntries(await Promise.all(o.visible.map(async (sel) => [sel, await page.locator(sel).first().isVisible().catch(() => false)])));
    if (o.pressed) obs.pressedCount = await page.locator(o.pressed).count();
    if (o.count) obs.count = (await page.locator(o.count).count()) > 0;
    if (o.tabs) obs.tabs = await page.locator(o.tabs).count();
    if (o.buttons) obs.buttons = (await page.locator(o.buttons).evaluateAll((els) => els.map((e) => (e.textContent || "").trim().replace(/\s+/g, " ").slice(0, 40)).filter(Boolean))).length;
    if (o.attr) obs.attr = await page.locator(o.attr.sel).first().getAttribute(o.attr.name).catch(() => null);
    if (o.path) obs.path = await page.evaluate(() => location.pathname.replace(/^\/2029/, ""));
    if (o.attempts) { const re = new RegExp(o.attempts); obs.attempts = [...new Set([...seen.slice(before), ...audit.blocked.map((b) => b.replace(/^[A-Z]+ https?:\/\/[^/]+\//, "$&"))].filter((x) => re.test(x) && !/ingest_event|link_identity|track_visit|research_pulse_2029|record_event|page_view/.test(x)).map((x) => x.replace(/^(\w+) https?:\/\/[^/]+\//, "$1 ")))].sort(); }
    record.actions[a.id] = { ...result, observed: obs, pageErrors: errors };
    await context.close();
  }
  await browser.close();
  if (out) { fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true }); fs.writeFileSync(out, JSON.stringify(record, null, 2)); }
  for (const [id, r] of Object.entries(record.actions)) console.log(`${r.steps.every((x) => x === "ok") ? "RAN " : "FAIL"} ${id} ${JSON.stringify(r.observed).slice(0, 200)}${r.error ? " :: " + r.error : ""}`);
}
function actionsCompare() {
  const base = JSON.parse(fs.readFileSync(args[1], "utf8")); const cand = JSON.parse(fs.readFileSync(args[2], "utf8"));
  const blockers = [];
  for (const [id, a] of Object.entries(base.actions)) {
    const b = cand.actions[id];
    if (!b) { blockers.push({ id, kind: "action-missing" }); continue; }
    if (!a.steps.every((x) => x === "ok")) { blockers.push({ id, kind: "baseline-action-did-not-run", error: a.error }); continue; }
    if (!b.steps.every((x) => x === "ok")) { blockers.push({ id, kind: "candidate-action-cannot-run", error: b.error }); continue; }
    if (JSON.stringify(a.observed) !== JSON.stringify(b.observed)) blockers.push({ id, kind: "outcome-differs", base: a.observed, candidate: b.observed });
    if (b.pageErrors.length > a.pageErrors.length) blockers.push({ id, kind: "page-errors", candidate: b.pageErrors });
  }
  const out = opt("out"); const report = { actions: Object.keys(base.actions).length, blockers, verdict: blockers.length ? "BLOCKED" : "ACTIONS PARITY (guest, local server)" };
  if (out) { fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true }); fs.writeFileSync(out, JSON.stringify(report, null, 2)); }
  console.log(`actions verdict: ${report.verdict} · ${report.actions} actions · blockers ${blockers.length}`);
  for (const x of blockers) console.log(" BLOCKER", JSON.stringify(x).slice(0, 400));
  process.exit(blockers.length ? 1 : 0);
}

if (mode === "census") {
  // Functional preservation + page families (static, two git refs, no network). See scripts/royal-parity-census-2029.mjs.
  const { census } = await import("./royal-parity-census-2029.mjs");
  const result = census({ base: opt("base", "origin/main"), head: opt("head", "HEAD") });
  const out = opt("out"); if (out) { fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true }); fs.writeFileSync(out, JSON.stringify(result, null, 2)); }
  const blockers = { lostTokens: result.lostTokens.length, newMechanisms: result.newMechanisms.length, uncoveredFamilies: result.uncoveredFamilies.length, unmappedRoutes: result.unmappedRoutes.length, routeDiff: result.routeDiff.removed.length + result.routeDiff.added.length, surface: result.surface.length };
  console.log(`census ${result.base}..${result.head}: routes ${result.routesBase}->${result.routesHead} · shared files ${result.sharedFiles} (changed ${result.sharedChanged.length}) · affected families ${result.affectedFamilies.length}`);
  console.log(JSON.stringify(blockers));
  process.exit(0);
} else if (mode === "actions") await actionsRun();
else if (mode === "actions-compare") actionsCompare();
else if (mode === "urls") {
  // The address inventory (every URL class the sitemaps and redirects publish) against the router and the page families. Static, two git refs.
  const { urlInventory } = await import("./royal-parity-census-2029.mjs");
  const result = urlInventory({ base: opt("base", "origin/main"), head: opt("head", "HEAD") });
  const out = opt("out"); if (out) { fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true }); fs.writeFileSync(out, JSON.stringify(result, null, 2)); }
  console.log(`url classes ${result.classesBase}->${result.classesHead} · removed ${result.removed.length} · added ${result.added.length} · redirects removed ${result.redirectsRemoved.length} / added ${result.redirectsAdded.length} · ${JSON.stringify(result.byStatus)}`);
  for (const r of result.rows.filter((x) => x.status === "unmatched" || x.status === "route-without-family")) console.log(" UNCOVERED", JSON.stringify(r));
  process.exit(0);
} else if (mode === "release-check") {
  // DESIGN IN PLACE (ZURIEL 337, cc9a1ef2): the release verdict. Exit 1 while any existing capability is unproven or lost without an exact approval.
  const { releaseCheck, loadFamilies } = await import("./royal-parity-census-2029.mjs");
  const { execFileSync } = await import("node:child_process");
  const read = (f, d) => { try { return JSON.parse(fs.readFileSync(f, "utf8")); } catch { return d; } };
  const headSha = execFileSync("git", ["rev-parse", opt("head", "HEAD")], { encoding: "utf8" }).trim();
  const dir = "docs/reviews/royal-unified-preview-20261217";
  const result = releaseCheck({
    census: read(opt("census", "docs/reviews/royal-functional-preservation-20261217/census-report.json"), null),
    families: read(opt("families", "docs/reviews/royal-functional-preservation-20261217/families-report-full.json"), null),
    manifest: loadFamilies(), approvals: read(`${dir}/parity-approvals.json`, {}).approvals || [], headSha,
    evidence: [...(read(opt("evidence", `${dir}/parity-evidence.json`), {}).evidence || []),
      // the address inventory is produced by this gate itself (mode "urls"), so it is read from its report, not claimed by hand
      ...((u) => u ? [{ kind: "urls", head: u.headSha, uncovered: u.uncovered + u.removed.length + u.redirectsRemoved.length, result: "PASS" }] : [])(read(opt("urls", "docs/reviews/royal-functional-preservation-20261217/url-inventory-report.json"), null))],
    changedSince: (sha) => { try { return execFileSync("git", ["diff", "--name-only", `${sha}..${headSha}`], { encoding: "utf8" }).split("\n").filter(Boolean); } catch { return ["<unreadable>"]; } },
  });
  console.log(`release-check @${headSha.slice(0, 9)}: ${result.ok ? "OK" : "BLOCKED"} · ${result.blockers.length} blockers`);
  for (const b of result.blockers.slice(0, 80)) console.log(" ", JSON.stringify(b).slice(0, 240));
  process.exit(result.ok ? 0 : 1);
} else if (mode === "families-capture") await familiesCapture();
else if (mode === "families-compare") familiesCompare();
else if (mode === "capture") await capture();
else if (mode === "compare") compare();
else { console.error("usage: capture --origin URL --out FILE | compare BASE CANDIDATE | release-check | census [--base REF --head REF --out FILE]"); process.exit(2); }
