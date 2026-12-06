// Browser acceptance (4.12.2026) for the REGISTERED and ADMIN quota flow of the name reading, in BOTH calculators (community + Pro), three viewports.
// The page is the real production-mode build of the branch head; the server is a stateful, contract-faithful fake that applies the approved policy:
//   guest 1 reading ever per visitor id; registered 1 per day; admin unlimited; a new Israeli day resets only the registered unit.
// Scenario A: guest spends the unit -> signs in on the same device (session appears, as after /login?returnTo=) -> one more reading the same day
//             -> the next is refused with the registered message and NO invitation -> refresh does not reset -> next day: one new reading.
// Scenario B: admin: three readings in a row, no refusal, no invitation.
// Everything is synthetic: no real account, no secret, no request leaves the machine (all hosts are routed to the fake).
// usage: BASE=http://127.0.0.1:5311 OUT=/some/dir node accept-registered.cjs   (needs `playwright`; serve the built dist with any static server + SPA fallback)
const { chromium, devices } = require("playwright");
const fs = require("fs");
const BASE = process.env.BASE || "http://127.0.0.1:5311";
const OUT = process.env.OUT || "./out-registered/";
fs.mkdirSync(OUT, { recursive: true });
const INVITATION = "רוצה לגלות עוד על השם שלך? הירשם בחינם וקבל ניתוח נוסף היום וניתוח חדש בכל יום.";
const USER_MSG = "ניתוח קריאת השם להיום נוצל. ניתוח חדש יתאפשר מחר.";
const REG = { א:1,ב:2,ג:3,ד:4,ה:5,ו:6,ז:7,ח:8,ט:9,י:10,כ:20,ך:20,ל:30,מ:40,ם:40,נ:50,ן:50,ס:60,ע:70,פ:80,ף:80,צ:90,ץ:90,ק:100,ר:200,ש:300,ת:400 };
const val = (s) => [...s].reduce((a, c) => a + (REG[c] || 0), 0);
const rows = (p) => ["רגיל", "מילוי", "מסתתר", "גדול"].map((k) => ({ method_key: k, display_label: k, category: "base", computed_value: val(p), definition_version: 1, lifecycle_active: true }));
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
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const FAR = Math.floor(Date.now() / 1000) + 3 * 365 * 86400;
const session = (uid, role) => {
  const token = `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ sub: uid, role: "authenticated", exp: FAR })}.synthetic-signature-${role}`;
  return { token, json: { access_token: token, token_type: "bearer", expires_in: 3 * 365 * 86400, expires_at: FAR, refresh_token: "synthetic-refresh",
    user: { id: uid, aud: "authenticated", role: "authenticated", email: `synthetic-${role}@example.invalid`, app_metadata: {}, user_metadata: {}, created_at: "2026-01-01T00:00:00Z" } } };
};
const report = [];
const check = (scope, name, ok, extra = "") => { report.push({ scope, name, ok: !!ok, extra: String(extra) }); if (!ok) console.log("FAIL", scope, name, extra); };

(async () => {
  const browser = await chromium.launch();
  for (const surface of SURFACES) for (const view of VIEWS) for (const scenario of ["registered", "admin"]) {
    const scope = `${surface.name}/${view.name}/${scenario}`;
    const ctx = await browser.newContext(view.ctx);
    const page = await ctx.newPage();
    const UID = scenario === "admin" ? "00000000-0000-4000-8000-0000000000ad" : "00000000-0000-4000-8000-0000000000e1";
    const S = session(UID, scenario);
    const asked = []; const errors = []; let day = 1; const guestSpent = new Set(); const userSpent = new Set(); let adminCount = 0;
    page.on("pageerror", (e) => errors.push(String(e).slice(0, 200)));
    await page.route("https://linswmnnkjxvweumprav.supabase.co/**", async (route) => {
      const req = route.request(); const url = req.url();
      if (req.method() === "OPTIONS") return route.fulfill({ status: 204, headers: cors });
      const json = (b) => route.fulfill({ status: 200, headers: { ...cors, "content-type": "application/json" }, body: JSON.stringify(b) });
      if (url.includes("/auth/v1/user")) return json(S.json.user);
      if (url.includes("/auth/v1/token")) return json(S.json);
      if (url.includes("/rest/v1/users")) {
        const profile = { id: UID, display_name: "בודק", role: scenario === "admin" ? "admin" : "member" };
        return json((req.headers().accept || "").includes("application/vnd.pgrst.object+json") ? profile : [profile]);
      }
      if (url.includes("/rpc/fn_method_profile")) { const d = JSON.parse(req.postData() || "{}"); return json(rows(d.p_phrase || "")); }
      if (url.includes("/functions/v1/ai-analyze")) {
        const d = JSON.parse(req.postData() || "{}");
        const auth = (req.headers().authorization || "").replace(/^Bearer\s+/i, "");
        const signedIn = auth === S.token;
        asked.push({ kind: d.kind, signedIn, visitor: !!d.visitor_id, hasFacts: d.facts !== undefined, day });
        await new Promise((r) => setTimeout(r, 500));
        const ok = (tier, used, limit) => json({ analysis: "החוט המשותף — \"הצלה\" ו\"צדק\" מדברים על חיזוק.\nמסר — יש בשם רמז לנתינה.", engine: "claude", reading_contract: "name-reading-v1",
          reading_kind: d.kind, reading_domain: (d.name_request && d.name_request.domain) || null,
          evidence: { method: { key: "רגיל", label: "רגיל", value: 100 }, whole: [], equals: { value: 100, total: 2, phrases: ["הצלה", "צדק"] }, words: [] }, reading_quota: { tier, used, limit } });
        if (signedIn && scenario === "admin") { adminCount += 1; return ok("admin", adminCount, null); }
        if (signedIn) {
          const key = `${day}`;
          if (userSpent.has(key)) return json({ analysis: null, error: "quota", surface: "name", tier: "user", used: 1, limit: 1, message: USER_MSG });
          userSpent.add(key); return ok("user", 1, 1);
        }
        const g = String(d.visitor_id || "");
        if (guestSpent.has(g)) return json({ analysis: null, error: "quota", surface: "name", tier: "anon", used: 1, limit: 1, message: "הניתוח ללא הרשמה נוצל. הירשמו בחינם לניתוח נוסף היום." });
        guestSpent.add(g); return ok("anon", 1, 1);
      }
      return json([]);
    });
    const open = async () => {
      await page.goto(BASE + surface.url("דני ממן"), { waitUntil: "load" });
      const sec = page.locator('[data-experience-capability="calculator-name-analysis"]');
      await sec.waitFor({ timeout: 25000 });
      await page.waitForTimeout(2500);
      await sec.scrollIntoViewIfNeeded();
      return sec;
    };
    const lens = (sec, i) => sec.locator(".sod29-name-ai-actions button").nth(i);
    const invites = () => page.locator(".sod29-name-ai-invite").count();
    let sec;
    if (scenario === "registered") {
      // A) guest spends the single unit, then registers on the same device
      sec = await open();
      await lens(sec, 0).click();
      await page.locator(".sod29-name-ai-result").first().waitFor({ timeout: 15000 });
      check(scope, "guest: one reading, anonymous request", asked.length === 1 && !asked[0].signedIn && asked[0].visitor);
      check(scope, "guest: the invitation is shown after the unit is spent", (await invites()) === 1);
      const href = await page.locator(".sod29-name-ai-invite a").getAttribute("href");
      check(scope, "guest: the invitation leads to the existing sign-in with a return to this page", /^\/login\?returnTo=/.test(href || ""), href);
      await page.screenshot({ path: `${OUT}${scope.replace(/\//g, "-")}-1-guest-spent.png` });
      // the session appears on the same device (what /login?returnTo= leaves behind); the page is opened again as the return would
      await page.evaluate((s) => localStorage.setItem("sb-linswmnnkjxvweumprav-auth-token", JSON.stringify(s)), S.json);
      sec = await open();
      check(scope, "signed in: no invitation, no stored reading", (await invites()) === 0 && (await page.locator(".sod29-name-ai-result").count()) === 0);
      await lens(sec, 0).click();
      await page.locator(".sod29-name-ai-result").first().waitFor({ timeout: 15000 });
      check(scope, "registered: one more reading the same day, sent with the account token", asked.length === 2 && asked[1].signedIn && !asked[1].hasFacts, JSON.stringify(asked[1]));
      check(scope, "registered: no invitation to register", (await invites()) === 0);
      await page.screenshot({ path: `${OUT}${scope.replace(/\//g, "-")}-2-registered-first.png` });
      // the next lens (and "another angle") is the same unit: refused by the server with the registered message
      await lens(sec, 1).click();
      await page.waitForTimeout(1500);
      const text = await sec.innerText();
      check(scope, "registered: second reading the same day is refused with the daily message", text.includes(USER_MSG) && asked.length === 3 && asked[2].signedIn, `asked=${asked.length}`);
      check(scope, "registered: the refusal never shows the guest invitation or the guest message", (await invites()) === 0 && !text.includes("הניתוח ללא הרשמה"));
      await page.screenshot({ path: `${OUT}${scope.replace(/\//g, "-")}-3-registered-refused.png` });
      // refresh: the server (not the browser) decides; nothing resets
      sec = await open();
      await lens(sec, 0).click();
      await page.waitForTimeout(1500);
      check(scope, "refresh does not reset: the server was asked again and refused", asked.length === 4 && (await page.locator(".sod29-name-ai-result").count()) === 0 && (await sec.innerText()).includes(USER_MSG));
      // a new Israeli day: exactly one new reading
      day = 2;
      sec = await open();
      await lens(sec, 0).click();
      await page.locator(".sod29-name-ai-result").first().waitFor({ timeout: 15000 });
      check(scope, "next day: a new reading is allowed", asked.length === 5 && asked[4].day === 2);
      await lens(sec, 2).click();
      await page.waitForTimeout(1500);
      check(scope, "next day: and again only one", asked.length === 6 && (await sec.innerText()).includes(USER_MSG));
      check(scope, "reading text is not kept in browser storage", await page.evaluate(() => !JSON.stringify([localStorage, sessionStorage].map((s) => Object.fromEntries(Object.entries(s)))).includes("החוט המשותף")));
    } else {
      await page.addInitScript((s) => localStorage.setItem("sb-linswmnnkjxvweumprav-auth-token", JSON.stringify(s)), S.json);
      sec = await open();
      for (let i = 0; i < 3; i += 1) {
        await lens(sec, i).click();
        await page.waitForTimeout(1500);
      }
      check(scope, "admin: three readings in a row, all sent with the account token", asked.length === 3 && asked.every((a) => a.signedIn), JSON.stringify(asked.map((a) => a.signedIn)));
      const text = await sec.innerText();
      check(scope, "admin: no refusal message and no invitation", (await invites()) === 0 && !text.includes(USER_MSG) && !text.includes("הניתוח ללא הרשמה"));
      check(scope, "admin: a reading is shown", (await page.locator(".sod29-name-ai-result").count()) >= 1);
    }
    check(scope, "no page errors", errors.length === 0, errors.join(" | "));
    await ctx.close();
  }
  await browser.close();
  const fails = report.filter((r) => !r.ok);
  fs.writeFileSync(OUT + "report.json", JSON.stringify({ passed: report.length - fails.length, failed: fails.length, rows: report }, null, 1));
  console.log(`registered/admin quota acceptance: ${report.length - fails.length}/${report.length} passed`);
  process.exit(fails.length ? 1 : 0);
})();
