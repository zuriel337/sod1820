const { chromium } = require("/opt/node22/lib/node_modules/playwright");
const LONG = "משיח חכמת שלמה המלך נבואת משה רבינו";
(async () => { const b = await chromium.launch();
  for (const [route, method, expr, root, name] of [["page","משולש מילה",LONG,2368,"tri-long"],["drawer","משולש מדרגות",LONG,2368,"stairs-long"],["page","ריבוע","תפרצי בתשפז",1569,"square-tafretsi"]]) {
    const ctx = await b.newContext({ viewport: { width: 320, height: 760 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    await ctx.route("**/rpc/{ingest_event,track_visit,record_feedback}", r => r.abort()); await ctx.route(/google-analytics|googletagmanager|facebook/, r => r.abort());
    const p = await ctx.newPage();
    await p.goto(`http://127.0.0.1:8890/number/${root}?focus=${encodeURIComponent(expr)}&method=${encodeURIComponent(method)}`, { waitUntil: "networkidle" });
    let scope = ".sod29-number-core2029.is-page";
    if (route === "drawer") { await p.locator("button, a").filter({ hasText: /^\s*עוד\s*$/ }).last().click(); await p.locator("[data-royal-tile=number]").first().click(); scope = ".sod29-number-core2029.is-drawer"; await p.waitForSelector(scope); }
    await p.waitForFunction(([s, m]) => (document.querySelector(s)?.textContent || "").includes(m), [`${scope} .sod29-number-v10-calculation-card strong`, method]);
    await p.locator(`${scope} .sod29-number-v10-calculation-card`).first().click();
    await p.waitForSelector(`${scope} .sod29-spatial-method-stage .sod29-ms-word`); await p.waitForTimeout(1200);
    await p.locator(`${scope} .sod29-spatial-method-stage .sod29-ms-word`).first().screenshot({ path: `${process.argv[2]}/full-320-${route}-${name}.png` });
    await ctx.close(); }
  await b.close(); })();
