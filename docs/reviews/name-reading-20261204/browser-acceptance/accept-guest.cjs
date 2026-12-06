// Browser acceptance for the guest quota flow (real preview build; the server is a stateful, contract-faithful fake: 1 reading per guest per "day").
const { chromium, devices } = require("playwright");
const fs = require("fs");
const BASE = process.env.BASE || "http://127.0.0.1:5311";
const OUT = process.env.OUT || "./out-guest/";
fs.mkdirSync(OUT, { recursive: true });
const INVITATION = "רוצה לגלות עוד על השם שלך? הירשם בחינם וקבל ניתוח נוסף היום וניתוח חדש בכל יום.";
const REG = { א:1,ב:2,ג:3,ד:4,ה:5,ו:6,ז:7,ח:8,ט:9,י:10,כ:20,ך:20,ל:30,מ:40,ם:40,נ:50,ן:50,ס:60,ע:70,פ:80,ף:80,צ:90,ץ:90,ק:100,ר:200,ש:300,ת:400 };
const val = (s) => [...s].reduce((a, c) => a + (REG[c] || 0), 0);
const rows = (p) => ["רגיל","מילוי","מסתתר","גדול"].map((k) => ({ method_key: k, display_label: k, category: "base", computed_value: val(p), definition_version: 1, lifecycle_active: true }));
const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" };
const SURFACES = [
  { name: "community", url: (w) => `/community/calculator?w=${encodeURIComponent(w)}` },
  { name: "pro", url: (w) => `/2029/calculator?q=${encodeURIComponent(w)}` },
];
const VIEWS = [
  { name: "phone-iphone13", ctx: { ...devices["iPhone 13"], locale: "he-IL" } },
  { name: "phone-390", ctx: { viewport: { width: 390, height: 900 }, deviceScaleFactor: 2, locale: "he-IL" } },
  { name: "desktop-1440", ctx: { viewport: { width: 1440, height: 1100 }, deviceScaleFactor: 1, locale: "he-IL" } },
];
const report = [];
const check = (scope, name, ok, extra = "") => { report.push({ scope, name, ok: !!ok, extra: String(extra) }); if (!ok) console.log("FAIL", scope, name, extra); };

(async () => {
  const browser = await chromium.launch();
  for (const surface of SURFACES) for (const view of VIEWS) {
    const scope = `${surface.name}/${view.name}`;
    const ctx = await browser.newContext(view.ctx);
    const page = await ctx.newPage();
    const asked = []; const errors = []; let spent = false;
    page.on("pageerror", (e) => errors.push(String(e).slice(0, 200)));
    await page.addInitScript(() => { window.__cls = 0; try { new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: "layout-shift", buffered: true }); } catch {} });
    await page.route("https://linswmnnkjxvweumprav.supabase.co/**", async (route) => {
      const req = route.request(); const url = req.url();
      if (req.method() === "OPTIONS") return route.fulfill({ status: 204, headers: cors });
      const json = (b) => route.fulfill({ status: 200, headers: { ...cors, "content-type": "application/json" }, body: JSON.stringify(b) });
      if (url.includes("/rpc/fn_method_profile")) { const d = JSON.parse(req.postData() || "{}"); return json(rows(d.p_phrase || "")); }
      if (url.includes("/functions/v1/ai-analyze")) {
        const d = JSON.parse(req.postData() || "{}");
        asked.push({ kind: d.kind, visitor: !!d.visitor_id, hasFacts: d.facts !== undefined });
        await new Promise((r) => setTimeout(r, 2300));
        if (spent) return json({ analysis: null, error: "quota", surface: "name", tier: "anon", used: 1, limit: 1, message: "הניתוח ללא הרשמה נוצל. הירשמו בחינם לניתוח נוסף היום." });
        spent = true;
        return json({ analysis: "החוט המשותף — \"הצלה\" ו\"צדק\" מדברים על חיזוק.\nמסר — יש בשם רמז לנתינה.", engine: "claude", reading_contract: "name-reading-v1", reading_kind: d.kind, reading_domain: (d.name_request && d.name_request.domain) || null,
          evidence: { method: { key: "רגיל", label: "רגיל", value: 100 }, whole: [], equals: { value: 100, total: 2, phrases: ["הצלה", "צדק"] }, words: [] }, reading_quota: { tier: "anon", used: 1, limit: 1 } });
      }
      return json([]);
    });
    const open = async () => {
      await page.goto(BASE + surface.url("דני ממן"), { waitUntil: "load" });
      const sec = page.locator('[data-experience-capability="calculator-name-analysis"]');
      await sec.waitFor({ timeout: 25000 });
      await page.waitForTimeout(3000);
      await sec.scrollIntoViewIfNeeded();
      return sec;
    };
    let sec = await open();
    check(scope, "no invitation before anything is spent", (await page.locator(".sod29-name-ai-invite").count()) === 0);
    check(scope, "no request on load", asked.length === 0);
    const clsBefore = await page.evaluate(() => window.__cls);
    // 1) the guest's one reading
    await sec.locator(".sod29-name-ai-actions button").first().click();
    await page.locator(".sod29-name-ai-result").first().waitFor({ timeout: 15000 });
    await page.waitForTimeout(1500);
    check(scope, "one request, the reading is shown", asked.length === 1 && (await page.locator(".sod29-name-ai-result").count()) === 1);
    const invite = page.locator(".sod29-name-ai-invite");
    check(scope, "invitation shown with the approved text", (await invite.count()) === 1 && (await invite.locator("p").innerText()).trim() === INVITATION, await invite.count());
    const href = await invite.locator("a").getAttribute("href");
    check(scope, "link goes to the existing sign-in with a return to this page", /^\/login\?returnTo=/.test(href || "") && decodeURIComponent(href).includes(surface.name === "pro" ? "/2029/calculator" : "/community/calculator"), href);
    const box = await invite.boundingBox();
    check(scope, "invitation is content-width and short (no tall box)", box && box.height <= (view.name.startsWith("desktop") && surface.name === "community" ? 70 : 150) && box.width <= (view.ctx.viewport ? view.ctx.viewport.width : 430), JSON.stringify(box));
    check(scope, "CLS from the click through the invitation stays tiny", (await page.evaluate(() => window.__cls)) - clsBefore <= 0.01, ((await page.evaluate(() => window.__cls)) - clsBefore).toFixed(4));
    await page.screenshot({ path: `${OUT}${scope.replace("/", "-")}-1-after-first.png`, fullPage: false });
    // 2) another lens and "another angle": no request, a clear note, invitation stays
    await sec.locator(".sod29-name-ai-actions button").nth(1).click();
    await page.locator(".sod29-name-ai-result footer button").first().click();
    await page.waitForTimeout(600);
    check(scope, "no further request after the guest unit is spent", asked.length === 1, asked.length);
    check(scope, "the spent lens explains itself", (await sec.innerText()).includes("הניתוח ללא הרשמה כבר נוצל"));
    // 3) re-opening the finished reading is free
    await sec.locator(".sod29-name-ai-actions button").first().click();
    await page.waitForTimeout(400);
    check(scope, "re-opening a finished reading sends nothing", asked.length === 1 && (await page.locator(".sod29-name-ai-result").count()) === 1);
    // 4) refresh: nothing stored locally, the server (not the browser) refuses, the invitation returns
    sec = await open();
    check(scope, "after refresh: no stored reading and no stored invitation", (await page.locator(".sod29-name-ai-result").count()) === 0 && (await page.locator(".sod29-name-ai-invite").count()) === 0);
    check(scope, "after refresh: no reading text is kept in browser storage (the calculator's own typed-name context is separate and pre-existing)", await page.evaluate(() => !JSON.stringify([localStorage, sessionStorage].map((s) => Object.entries(s))).includes("רמז לנתינה")));
    await sec.locator(".sod29-name-ai-actions button").first().click();
    await page.locator(".sod29-name-ai-invite").waitFor({ timeout: 15000 });
    check(scope, "refresh did not reset the quota: the server was asked and refused", asked.length === 2 && (await page.locator(".sod29-name-ai-result").count()) === 0);
    check(scope, "invitation returns after the refusal", (await page.locator(".sod29-name-ai-invite p").innerText()).trim() === INVITATION);
    // 5) a new visitor id (storage cleared) does not change what the browser shows; the server still decides
    await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
    sec = await open();
    await sec.locator(".sod29-name-ai-actions button").first().click();
    await page.locator(".sod29-name-ai-invite").waitFor({ timeout: 15000 });
    check(scope, "a cleared visitor id still reaches the server's decision", asked.length === 3 && asked.every((a) => a.visitor && !a.hasFacts));
    check(scope, "no page errors", errors.length === 0, errors.join(" | "));
    await ctx.close();
  }
  await browser.close();
  const fails = report.filter((r) => !r.ok);
  fs.writeFileSync(OUT + "report.json", JSON.stringify({ passed: report.length - fails.length, failed: fails.length, rows: report }, null, 1));
  console.log(`quota acceptance: ${report.length - fails.length}/${report.length} passed`);
  process.exit(fails.length ? 1 : 0);
})();
