// Acceptance of #1590 (head 285b891fa) in the full UI: number page and number drawer, phone emulation 320 and 390 px.
// Read-only: the local build reads live public data; this browser's measurement requests are aborted.
// usage: node accept.cjs <outdir> [baseUrl]
const { chromium } = require("/opt/node22/lib/node_modules/playwright");
const fs = require("fs");
const OUT = process.argv[2]; const BASE = process.argv[3] || "http://127.0.0.1:8890";
const BLOCK = /(\/rest\/v1\/rpc\/(ingest_event|track_visit|record_feedback)|google-analytics\.com|googletagmanager\.com|doubleclick\.net|connect\.facebook\.net|facebook\.com\/tr|\/functions\/v1\/meta-capi)/;
const LONG = "משיח חכמת שלמה המלך נבואת משה רבינו";
const CASES = [
  { expr: LONG, root: 2368, method: "משולש מילה" },
  { expr: LONG, root: 2368, method: "משולש הפוך" },
  { expr: LONG, root: 2368, method: "משולש מדרגות" },
  { expr: "תפרצי בתשפז", root: 1569, method: "ריבוע" },
  { expr: "תפרצי בתשפז", root: 1569, method: "משולש מדרגות" },
];
const WIDTHS = [320, 390];

async function measure(page, scope) {
  return page.evaluate((scopeSel) => {
    const root = document.querySelector(scopeSel) || document;
    const stage = root.querySelector(".sod29-spatial-method-stage");
    if (!stage) return { error: "no stage" };
    const out = { problems: [] };
    const held = (el) => { if (el.closest("details:not([open])") && !el.matches("summary") && !el.closest("summary")) return "closed"; for (let a = el.parentElement; a && a !== stage.parentElement; a = a.parentElement) { const o = getComputedStyle(a).overflowX; if ((o === "auto" || o === "scroll") && a.scrollWidth > a.clientWidth + 1) return "scroller"; } return null; };
    out.scrollers = [...stage.querySelectorAll("*")].filter(a => /(auto|scroll)/.test(getComputedStyle(a).overflowX) && a.scrollWidth > a.clientWidth + 1).map(a => `${a.className.toString().slice(0, 30)}${a.getAttribute("aria-label") ? "[" + a.getAttribute("aria-label") + "]" : ""}${a.closest("details:not([open])") ? "(collapsed)" : ""}`);
    const add = (m) => out.problems.push(m);
    for (const word of stage.querySelectorAll(".sod29-ms-word")) {
      const box = word.getBoundingClientRect();
      for (const el of word.querySelectorAll("*")) { const r = el.getBoundingClientRect(); if (!r.width || !r.height) continue;
        if (r.left < box.left - 1 || r.right > box.right + 1) { add(`outside card: ${el.className.toString().slice(0, 30)} ${Math.round(r.left)}..${Math.round(r.right)} vs ${Math.round(box.left)}..${Math.round(box.right)}`); break; } }
    }
    for (const sum of stage.querySelectorAll(".sod29-ms-sum")) if (sum.scrollWidth > sum.clientWidth + 1 || getComputedStyle(sum).overflowX !== "visible") add(`sum clipped/scrolls: ${sum.textContent.trim().slice(0, 40)}`);
    if (stage.scrollHeight > stage.clientHeight + 1) add(`stage hides rows ${stage.scrollHeight}>${stage.clientHeight}`);
    // horizontal: nothing in the stage beyond the viewport, no sideways page scroll
    const sr = stage.getBoundingClientRect(); if (sr.left < -1 || sr.right > innerWidth + 1) add(`stage beyond viewport ${Math.round(sr.left)}..${Math.round(sr.right)} / ${innerWidth}`);
    for (const el of stage.querySelectorAll("*")) { if (held(el)) continue; const r = el.getBoundingClientRect(); if (r.width && (r.left < -1 || r.right > innerWidth + 1)) { add(`element beyond viewport: ${el.className.toString().slice(0, 30)} ${Math.round(r.left)}..${Math.round(r.right)}`); break; } }
    if (document.documentElement.scrollWidth > innerWidth + 1) add("page scrolls sideways");
    // readability: smallest font of letters, values and sums
    let minFont = 99; for (const el of stage.querySelectorAll(".sod29-ms-tile span, .sod29-ms-letter, .sod29-ms-card b, .sod29-ms-value, .sod29-ms-sum")) { const s = parseFloat(getComputedStyle(el).fontSize); if (s < minFont) minFont = s; }
    out.minFont = minFont === 99 ? null : minFont; if (out.minFont != null && out.minFont < 14) add(`text below 14px (${out.minFont}px)`);
    out.words = stage.querySelectorAll(".sod29-ms-word").length; out.sums = stage.querySelectorAll(".sod29-ms-sum").length;
    out.sumTexts = [...stage.querySelectorAll(".sod29-ms-sum")].map(s => s.textContent.trim().replace(/\s+/g, " ")).slice(-2);
    out.stageText = stage.textContent.replace(/\s+/g, " ").trim().slice(0, 160);
    return out;
  }, scope);
}

// scroll so the LAST visible leaf of the stage (a letter, value or sum line) sits just above the bottom bar, then check that it lies fully between
// the sticky header and the bar and that nothing covers it.
async function lastRow(page, scope) {
  return page.evaluate(async (scopeSel) => {
    const root = document.querySelector(scopeSel) || document;
    const stage = root.querySelector(".sod29-spatial-method-stage");
    const inScroller = (el) => { for (let a = el.parentElement; a && a !== stage.parentElement; a = a.parentElement) { const o = getComputedStyle(a).overflowX; if ((o === "auto" || o === "scroll") && a.scrollWidth > a.clientWidth + 1) return true; } return false; };
    const leaves = [...stage.querySelectorAll("*")].filter(e => e.children.length === 0 && (e.textContent.trim() || e instanceof SVGElement) && e.getBoundingClientRect().height > 0 && !e.closest("details:not([open])") && !inScroller(e));
    const last = leaves.reduce((a, e) => (!a || e.getBoundingClientRect().bottom > a.getBoundingClientRect().bottom + 0.5) ? e : a, null);
    const fixedAt = (pred) => [...document.querySelectorAll("body *")].filter(e => ["fixed", "sticky"].includes(getComputedStyle(e).position) && pred(e.getBoundingClientRect()) && !e.contains(stage) && getComputedStyle(e).visibility !== "hidden" && e.getBoundingClientRect().height > 20 && e.getBoundingClientRect().width > innerWidth * 0.5);
    const more = [...document.querySelectorAll("button, a")].find(b => /^\s*עוד\s*$/.test(b.textContent));
    let bar = more; while (bar && bar !== document.body && !["fixed", "sticky"].includes(getComputedStyle(bar).position)) bar = bar.parentElement;
    const barTop = bar && bar !== document.body ? bar.getBoundingClientRect().top : innerHeight;
    let sc = stage.parentElement; while (sc && sc !== document.body && !(sc.scrollHeight > sc.clientHeight + 1 && /(auto|scroll)/.test(getComputedStyle(sc).overflowY))) sc = sc.parentElement;
    const scroller = sc && sc !== document.body ? sc : null;
    const headerBottom = Math.max(0, ...fixedAt(r => r.top <= 1 && r.bottom < innerHeight / 2).map(e => e.getBoundingClientRect().bottom), scroller ? scroller.getBoundingClientRect().top : 0);
    const viewBottom = Math.min(barTop, scroller ? scroller.getBoundingClientRect().bottom : innerHeight, innerHeight);
    const delta = last.getBoundingClientRect().bottom - (viewBottom - 12);
    if (scroller) scroller.scrollBy({ top: delta, behavior: "instant" }); else scrollBy({ top: delta, behavior: "instant" });
    await new Promise(r => setTimeout(r, 500));
    const r = last.getBoundingClientRect();
    const hit = document.elementFromPoint(Math.round(r.left + r.width / 2), Math.round(r.top + r.height / 2));
    const atEnd = scroller ? scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 1 : scrollY + innerHeight >= document.documentElement.scrollHeight - 1;
    return { lastText: last.textContent.trim().replace(/\s+/g, " ").slice(0, 40), lastTop: Math.round(r.top), lastBottom: Math.round(r.bottom), headerBottom: Math.round(headerBottom), barTop: Math.round(barTop),
      scroller: scroller ? scroller.className.toString().slice(0, 40) : "page", scrollEnd: atEnd,
      viewBottom: Math.round(viewBottom), reachable: r.bottom <= viewBottom + 1 && r.top >= headerBottom - 1, coveredBy: hit && !stage.contains(hit) ? (hit.className.toString().slice(0, 40) || hit.tagName) : null };
  }, scope);
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch(); const results = [];
  for (const width of WIDTHS) for (const c of CASES) for (const route of ["page", "drawer"]) {
    const ctx = await b.newContext({ viewport: { width, height: 760 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    await ctx.route("**/*", r => BLOCK.test(r.request().url()) ? r.abort() : r.continue());
    const p = await ctx.newPage(); const errors = []; p.on("pageerror", e => errors.push(e.message.slice(0, 100)));
    const row = { width, route, expr: c.expr, method: c.method };
    try {
      await p.goto(`${BASE}/number/${c.root}?focus=${encodeURIComponent(c.expr)}&method=${encodeURIComponent(c.method)}`, { waitUntil: "networkidle", timeout: 60000 });
      let scope = ".sod29-number-core2029.is-page";
      if (route === "drawer") {
        await p.locator("button, a").filter({ hasText: /^\s*עוד\s*$/ }).last().click();
        await p.locator("[data-royal-tile=number]").first().click();
        await p.waitForSelector(".sod29-number-core2029.is-drawer", { timeout: 30000 });
        scope = ".sod29-number-core2029.is-drawer";
      }
      await p.waitForSelector(`${scope} .sod29-number-v10-calculation-card`, { timeout: 30000 });
      await p.waitForFunction(([sel, m]) => { const t = document.querySelector(sel)?.textContent || ""; return t.includes(m) && /=\s*[\d,]+/.test(t); }, [`${scope} .sod29-number-v10-calculation-card strong`, c.method], { timeout: 30000 }).catch(() => {});
      row.card = (await p.locator(`${scope} .sod29-number-v10-calculation-card strong`).first().textContent()).trim();
      if (!row.card.includes(c.method)) row.cardMismatch = true;
      await p.locator(`${scope} .sod29-number-v10-calculation-card`).first().click();
      await p.waitForSelector(`${scope} .sod29-spatial-method-stage .sod29-ms-word, ${scope} .sod29-spatial-method-stage svg`, { timeout: 30000 });
      await p.waitForTimeout(1200);
      Object.assign(row, await measure(p, scope));
      if (row.cardMismatch) row.problems.push(`the ${route} did not open with the requested method (card: ${row.card})`);
      row.last = await lastRow(p, scope);
      if (!row.last.reachable) row.problems.push(`last row not fully visible between header and bar (row ${row.last.lastTop}..${row.last.lastBottom}, header ${row.last.headerBottom}, visible bottom ${row.last.viewBottom}, bar ${row.last.barTop}, scroller at end ${row.last.scrollEnd})`);
      if (row.last.coveredBy) row.problems.push(`last row covered by ${row.last.coveredBy}`);
      const shot = `${OUT}/${width}-${route}-${c.method.replace(/\s+/g, "_")}-${c.expr === LONG ? "long" : "tafretsi"}.png`;
      await p.screenshot({ path: shot }); row.shot = shot.split("/").pop();
    } catch (e) { row.error = e.message.split("\n")[0].slice(0, 160); }
    row.pageErrors = errors; results.push(row);
    console.log(`${width} ${route.padEnd(6)} ${c.method.padEnd(13)} ${c.expr === LONG ? "long" : "tafretsi"} | ${row.error ? "ERROR " + row.error : (row.problems.length ? "FAIL " + row.problems.join("; ") : "PASS")} | words ${row.words} sums ${row.sums} minFont ${row.minFont} | last "${row.last?.lastText}" ${row.last?.lastTop}..${row.last?.lastBottom} (header ${row.last?.headerBottom}, visible bottom ${row.last?.viewBottom}, bar ${row.last?.barTop}) via ${row.last?.scroller} | card: ${row.card}`);
    await ctx.close();
  }
  fs.writeFileSync(`${OUT}/results.json`, JSON.stringify(results, null, 1));
  await b.close();
})();
