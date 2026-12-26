// The structure of the priestly blessing in the built public product, on a local fixture (no request leaves the machine):
//   node scripts/build-public-reading-production.mjs && node --test test/birkat-kohanim-2029.browser.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { startFixture } from "./helpers/authBrowserFixture.mjs";
const pw = createRequire(import.meta.url)("playwright"), shots = process.env.BIRKAT_SHOTS;
const line = "<p>פסקה של המאמר, שממלאת את הדף כדי שתהיה בו גלילה אמיתית.</p>".repeat(6);
const row = { id: 90084, slug: "birkat-kohanim-fixture", title: "ברכת כהנים במרחב", source: "ai", categories: [], status: "publish",
  content: `<p>כשמסדרים את חמש-עשרה המילים כמשולש, נפתחת שכבה נוספת.</p>${line}<div data-spatial-reveal="sg_birkat_kohanim_outer_inner_v1"></div><p id="after">המעטפת החיצונית של המשולש עולה <b>1820</b>.</p>${line}` };
async function visit(width, path, run, reducedMotion = "no-preference", theme = "dark") {
  const fixture = await startFixture({ supabase: async ({ url }) => (url.pathname.endsWith("/site_flags") ? { body: ["world", "number", "gematria", "books", "els", "heichal"].map(area => ({ key: "lock_" + area, enabled: false, mode: "all", message: null })) } : url.pathname === "/rest/v1/posts" ? { body: (url.searchParams.get("slug") || "").includes(row.slug) ? [row] : [] } : null) });
  const browser = await pw.chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, headless: true, args: fixture.chromiumArgs, env: fixture.browserEnv });
  try {
    const context = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width, height: 900 }, locale: "he-IL", reducedMotion }), page = await context.newPage(), errors = [];
    page.on("pageerror", e => errors.push(e.message));
    await page.addInitScript(t => { if (window !== top) return; localStorage.setItem("sod2029:theme-preset", t); window.__cls = 0; new PerformanceObserver(l => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: "layout-shift", buffered: true }); }, theme);
    // The fixture serves the files of the product without a page type; the document of the laboratories is a page.
    await context.route(/\/royal337\/heichal-lab\.html/, route => route.fulfill({ contentType: "text/html; charset=utf-8", body: readFileSync(new URL("../public-reading-deploy/dist/royal337/heichal-lab.html", import.meta.url), "utf8") }));
    await page.goto(fixture.origin + path, { waitUntil: "domcontentloaded" }); await run(page); assert.deepEqual(errors, []);
  } finally { await browser.close(); await fixture.close(); }
}
const said = page => page.locator(".bk-meet").innerText();
for (const width of [390, 1440]) {
  test(`[${width}] the Post: the structure stands in its place, the heart comes out, and a stone can be chosen`, { timeout: 90000 }, () => visit(width, "/post/" + row.slug, async page => {
    await page.locator("#after").waitFor({ timeout: 40000 }); const stage = page.locator(".sod29-reading-source .bk-stage");
    await page.locator("[data-spatial-reveal]").scrollIntoViewIfNeeded(); await stage.waitFor({ timeout: 15000 }); await stage.evaluate(node => node.scrollIntoView({ block: "center" }));
    const top = await page.locator("#after").evaluate(n => n.offsetTop); await page.waitForFunction(() => document.querySelector(".bk-stage")?.dataset.view === "heart", null, { timeout: 8000 });
    await page.waitForTimeout(1200); assert.match(await said(page), /898[\s\S]*פנים חדשות/); assert.ok((await page.locator(".bk .r29-btn").evaluateAll(all => all.map(b => b.getBoundingClientRect().height))).every(h => h >= 44), "touch height"); assert.equal(await page.locator(".bk-stone[data-heart]>b").first().evaluate(n => getComputedStyle(n).color), "rgb(26, 20, 64)");
    assert.ok(Math.abs(top - await page.locator("#after").evaluate(n => n.offsetTop)) <= 1, "the words under it do not move");
    if (shots) await page.screenshot({ path: `${shots}/post-${width}.png` });
    await page.getByRole("button", { name: "החוץ", exact: true }).click(); assert.match(await said(page), /1,820/);
    await page.locator(".bk-stone").first().click(); assert.match(await said(page), /252[\s\S]*מילה אחת/);
    assert.equal(await page.locator(".bk-ways a").getAttribute("href"), "/heichal?lab=cross"); assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); assert.ok(await page.evaluate(() => window.__cls) <= .1, "CLS " + await page.evaluate(() => window.__cls));
  }));
  test(`[${width}] the room of the crossings opens on it, and a word that is written takes its place`, { timeout: 90000 }, () => visit(width, "/heichal?lab=cross", async page => {
    await page.locator(".hall-example .bk-stage").waitFor({ timeout: 40000 }); assert.match(await said(page), /898/); const paper = page.frameLocator(".hall-lab iframe"), box = paper.locator("#again337"); await box.waitFor({ timeout: 20000 }); await page.waitForTimeout(1500);
    assert.ok(await page.evaluate(() => window.__cls) <= .1, "CLS " + await page.evaluate(() => window.__cls)); if (shots) await page.screenshot({ path: `${shots}/hall-${width}.png` });
    await box.fill("אור"); await box.press("Enter"); await page.locator(".hall-stage").waitFor({ timeout: 15000 }); assert.equal(await page.locator(".bk").count(), 0); assert.match(await page.locator(".hall-stage").innerText(), /207/); if (shots) await page.screenshot({ path: `${shots}/word-${width}.png` });
    const at = await page.locator(".hall-stage").boundingBox(); assert.ok(at.y > 60 && at.y + at.height < 700, "the number of the word is in sight");
  }, "reduce"));
}
