// Foundation 21 (ZURIEL 337) in a real Chromium against the BUILT public-reading artifact: the real service worker, the real Supabase client, an in-memory account.
// Nothing leaves the machine and nothing is written to production.
//   a choice made on the phone is there on the computer, and its next page opens with it from the first frame; "saved" appears only after the server answered;
//   a refused save says so and is not lost; while the database cannot keep choices the site behaves exactly as before; a guest sends nothing.
// Run `node scripts/build-public-reading-production.mjs` first.   node --test --test-concurrency=1 test/display-account-337.browser.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { startFixture } from "./helpers/authBrowserFixture.mjs";

const require = createRequire(import.meta.url);
let pw; for (const name of ["playwright", "@playwright/test"]) { try { pw = require(name); break; } catch { /* optional tooling */ } }
assert.ok(pw, "the display acceptance requires the pinned browser; never skip.");
const executablePath = process.env.CHROMIUM_PATH || process.env.CHROMIUM_EXECUTABLE_PATH, SUPABASE = "https://linswmnnkjxvweumprav.supabase.co";
const until = async (check, what) => { for (let i = 0; i < 100; i += 1) { if (await check()) return; await new Promise(done => setTimeout(done, 100)); } assert.fail(what); };

async function site(run) {
  const db = { display: {}, ready: true, refuse: false, reads: 0, writes: [], errors: [] };
  let user;
  const fx = await startFixture({ supabase: async ({ url, body, headers }) => {
    if (url.pathname === "/rest/v1/profiles" && url.searchParams.get("select") === "display") {
      db.reads += 1; assert.equal(url.searchParams.get("user_id"), `eq.${user.id}`); assert.notEqual(headers.authorization, `Bearer ${headers.apikey}`);
      return db.ready ? { body: { display: db.display } } : { status: 400, body: { code: "42703", message: "column profiles.display does not exist" } };
    }
    if (url.pathname === "/rest/v1/rpc/set_my_display_v1") {
      const { p_display } = JSON.parse(body); db.writes.push(p_display);
      if (db.refuse) return { status: 503, body: { message: "try later" } };
      db.display = { ...db.display, ...p_display }; return { body: db.display };
    }
    if (url.pathname === "/rest/v1/users") return { body: { id: user.id, role: "member", tier: "member", display_name: "חבר", username: "member" } };
    return null;
  } });
  const browser = await pw.chromium.launch({ ...(executablePath ? { executablePath } : {}), headless: true, args: fx.chromiumArgs, env: fx.browserEnv });
  try {
    user = fx.auth.newUser("member@example.invalid", true, "fixture-password");
    const device = async ({ width, signedIn = true }) => {
      const session = signedIn ? await (await fx.auth.handle(new Request(`${SUPABASE}/auth/v1/token?grant_type=password`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: user.email, password: "fixture-password" }) }))).json() : null;
      const context = await browser.newContext({ ignoreHTTPSErrors: true, locale: "he-IL", viewport: { width, height: width < 700 ? 844 : 900 }, isMobile: width < 700, hasTouch: width < 700, serviceWorkers: "allow" });
      await context.addCookies([{ name: "vb", value: "browser", domain: "sod1820.co.il", path: "/", secure: true }]);
      await context.addInitScript(sess => {
        if (window !== top) return;
        if (sess && !localStorage.getItem("sb-linswmnnkjxvweumprav-auth-token")) localStorage.setItem("sb-linswmnnkjxvweumprav-auth-token", JSON.stringify(sess));
        window.__themes = []; new MutationObserver(() => { const now = document.documentElement?.getAttribute("data-theme-2029"); if (now && now !== window.__themes.at(-1)) window.__themes.push(now); }).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ["data-theme-2029"] });
      }, session);
      const page = await context.newPage(); page.setDefaultTimeout(12000); page.on("pageerror", error => db.errors.push(error.message));
      const open = async () => { await page.goto(fx.origin + "/contact", { waitUntil: "domcontentloaded" }); await page.locator("h1").first().waitFor({ timeout: 40000 }); };
      await open();
      const palace = page.locator("[data-more-section=palace]");
      return { page, open, palace, theme: () => page.evaluate(() => document.documentElement.getAttribute("data-theme-2029")), note: () => palace.getByRole("status").innerText(),
        more: async () => { if (await palace.isVisible()) return; await page.getByRole("button", { name: /^עוד · פעולות/ }).first().click();
          await page.locator(".sod29-more").getByRole("button", { name: /תצוגה ונגישות/ }).click(); await palace.waitFor({ timeout: 20000 }); } };
    };
    await run(db, device);
    assert.deepEqual(db.errors, []);
  } finally { await browser.close(); await fx.close(); }
}

test("chosen on the phone, there on the computer, and the next page opens with it", { timeout: 150000 }, () => site(async (db, device) => {
  const phone = await device({ width: 390 }); await until(() => db.reads === 1, "the account was not read");
  await phone.more(); await until(async () => /נשמרו בחשבון/.test(await phone.note()), "the account's state is not told");
  await phone.palace.locator("[data-palace-light=parchment]").click();
  assert.match(await phone.note(), /שומר בחשבון/, "nothing is called saved before the server answered");
  await until(() => db.display.theme === "parchment", "the choice did not reach the account");
  await until(async () => /נשמרו בחשבון/.test(await phone.note()), "the confirmation is missing");
  assert.deepEqual(db.writes, [{ theme: "parchment" }]);
  const computer = await device({ width: 1440 }); await until(async () => await computer.theme() === "parchment", "the computer did not follow");
  await computer.open(); assert.equal(await computer.theme(), "parchment");
  assert.deepEqual(await computer.page.evaluate(() => window.__themes), ["parchment"], "no other colours appear first");
  assert.equal(db.reads, 2, "one read for a visit, not one for every page"); assert.equal(db.writes.length, 1);
}));

test("a refused save says so and goes with the next visit; without the database step, and for a guest, the site is as before", { timeout: 150000 }, () => site(async (db, device) => {
  const phone = await device({ width: 390 }); await until(() => db.reads === 1, "the account was not read"); await phone.more();
  await until(async () => /נשמרו בחשבון/.test(await phone.note()), "not ready");
  db.refuse = true; await phone.palace.locator("[data-palace-light=light]").click();
  await until(async () => /עוד לא נשמרה בחשבון/.test(await phone.note()), "a refused save must be told");
  assert.equal(await phone.theme(), "light"); db.refuse = false; await phone.open();
  await until(() => db.display.theme === "light", "the choice was lost");
  db.ready = false; const writes = db.writes.length, computer = await device({ width: 1440 }); await until(() => db.reads === 2, "no read");
  await computer.more(); await computer.palace.locator("[data-palace-light=light]").click();
  assert.equal(await computer.theme(), "light"); await computer.page.waitForTimeout(1500);
  assert.match(await computer.note(), /במכשיר הזה/); assert.equal(db.writes.length, writes);
  const guest = await device({ width: 390, signedIn: false }); await guest.page.waitForTimeout(2500); await guest.more(); await guest.palace.locator("[data-palace-light=light]").click(); await guest.page.waitForTimeout(1500);
  assert.match(await guest.note(), /במכשיר הזה/); assert.deepEqual([db.reads, db.writes.length], [2, writes]);
}));
