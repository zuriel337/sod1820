// ZURIEL 28.12.2026 (journal 4af9eb65) in a real Chromium against the BUILT public-reading artifact: words typed while the account is being recognized stay.
// The real service worker and Supabase client, an in-memory account; nothing leaves the machine and nothing is written to production.
//   a member who types at once keeps the words, the caret and the focus; new words win over old ones; a password never comes back;
//   the words of one account never reach another account, nor a guest after a sign-out.
// Run `node scripts/build-public-reading-production.mjs` first.   node --test --test-concurrency=1 test/typing-kept-337.browser.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { startFixture } from "./helpers/authBrowserFixture.mjs";

const require = createRequire(import.meta.url);
let pw; for (const name of ["playwright", "@playwright/test"]) { try { pw = require(name); break; } catch { /* optional tooling */ } }
assert.ok(pw, "the typing acceptance requires the pinned browser; never skip.");
const executablePath = process.env.CHROMIUM_PATH || process.env.CHROMIUM_EXECUTABLE_PATH, SUPABASE = "https://linswmnnkjxvweumprav.supabase.co", KEY = "sb-linswmnnkjxvweumprav-auth-token";
const until = async (check, what) => { for (let i = 0; i < 120; i += 1) { if (await check()) return; await new Promise(done => setTimeout(done, 100)); } assert.fail(what); };

async function site(run) {
  // The account's profile waits behind a gate, so the page is on the screen while the account is not known yet, as on a slow network.
  let release; const gate = { hold: () => { gate.wait = new Promise(done => { release = done; }); }, open: () => release?.(), wait: null, reads: [] };
  const fx = await startFixture({ supabase: async ({ url }) => {
    if (url.pathname !== "/rest/v1/users") return null;
    const id = url.searchParams.get("id")?.slice(3); gate.reads.push(id); await gate.wait;
    return { body: { id, role: "member", tier: "member", display_name: "חבר", username: `member-${id}` } };
  } });
  const browser = await pw.chromium.launch({ ...(executablePath ? { executablePath } : {}), headless: true, args: fx.chromiumArgs, env: fx.browserEnv }), errors = [];
  try {
    const session = async user => (await fx.auth.handle(new Request(`${SUPABASE}/auth/v1/token?grant_type=password`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: user.email, password: "fixture-password" }) }))).json();
    const open = async (user, path, width = 390) => {
      const context = await browser.newContext({ ignoreHTTPSErrors: true, locale: "he-IL", viewport: { width, height: width < 700 ? 844 : 900 }, isMobile: width < 700, hasTouch: width < 700, serviceWorkers: "allow" });
      await context.addCookies([{ name: "vb", value: "browser", domain: "sod1820.co.il", path: "/", secure: true }]);
      const stored = user ? await session(user) : null;
      await context.addInitScript(([key, value]) => { if (window === top && value && !localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(value)); }, [KEY, stored]);
      const page = await context.newPage(); page.setDefaultTimeout(20000); page.on("pageerror", error => errors.push(error.message));
      await page.goto(fx.origin + path, { waitUntil: "domcontentloaded" });
      return page;
    };
    // The check of one account's token waits, and is then refused.
    const refuse = id => {
      const real = fx.auth.handle, check = { asked: false }; let answer; const wait = new Promise(done => { answer = done; }); check.answer = answer;
      fx.auth.handle = async request => {
        if (!request.url.endsWith("/user") || !Buffer.from(request.headers.get("authorization")?.split(".")[1] || "", "base64url").toString().includes(id)) return real(request);
        check.asked = true; await wait; return new Response(JSON.stringify({ code: 401, error_code: "bad_jwt", msg: "invalid JWT" }), { status: 401, headers: { "content-type": "application/json" } });
      };
      return check;
    };
    await run({ gate, open, session, refuse, newUser: name => fx.auth.newUser(`${name}@example.invalid`, true, "fixture-password") });
    assert.deepEqual(errors, []);
  } finally { gate.open(); await browser.close(); await fx.close(); }
}
// The page is rebuilt for the account: the field that was typed in is no longer in the document.
const mark = field => field.evaluate(el => { window.__first = el; });
const rebuilt = page => page.waitForFunction(() => window.__first && !window.__first.isConnected);

for (const [path, width] of [["/post", 390], ["/gematria", 1440]]) {
  test(`${path}: a member who types at once keeps the words, the caret and the focus`, { timeout: 90000 }, () => site(async ({ gate, open, newUser }) => {
    gate.hold(); const page = await open(newUser("first"), path, width);
    const field = page.locator("main input[type=search]:visible, main input[type=text]:visible, main input:not([type]):visible, main textarea:visible").first();
    await field.waitFor(); await until(() => gate.reads.length > 0, "the account was not asked for");
    await field.click(); await page.keyboard.type("אור גנוז"); await page.keyboard.press("ArrowRight"); await page.keyboard.press("ArrowRight"); await mark(field);
    const caret = await field.evaluate(el => el.selectionStart);
    gate.open(); await rebuilt(page);
    await until(async () => (await field.inputValue().catch(() => "")) === "אור גנוז", "the words were lost");
    assert.deepEqual(await field.evaluate(el => [document.activeElement === el, el.selectionStart]), [true, caret]);
    await page.keyboard.type("!"); assert.equal((await field.inputValue()).length, "אור גנוז".length + 1, "typing goes on in the same place");
  }));
}

test("a password never comes back, and a field the person emptied stays empty", { timeout: 90000 }, () => site(async ({ gate, open, newUser }) => {
  for (const [type, last] of [["password", "סוד"], ["text", ""]]) {
    gate.hold(); const reads = gate.reads.length, page = await open(newUser(`quiet-${type}`), "/post"); const field = page.locator("main input:visible").first();
    await field.waitFor(); await until(() => gate.reads.length > reads, "the account was not asked for");
    await field.fill("סוד"); await field.evaluate((el, kind) => { el.type = kind; }, type); await field.fill(last); await mark(field);
    gate.open(); await rebuilt(page); await field.waitFor(); await page.waitForTimeout(1500);
    assert.equal(await field.inputValue(), "", type); await page.context().close();
  }
}));

test("the words of one account never reach another, and are gone after a sign-out", { timeout: 120000 }, () => site(async ({ gate, open, session, newUser }) => {
  const first = newUser("first"), second = newUser("second"), page = await open(first, "/post"), field = page.locator("main input:visible").first();
  await field.waitFor(); await until(() => gate.reads.includes(first.id), "the first account was not read"); await page.waitForTimeout(1200);
  const change = async (value, who) => {
    await field.fill("מילים של הראשון"); await mark(field);
    // Another tab of the same browser signed in or out: the SDK tells this tab through its own channel.
    await page.evaluate(([key, next]) => { next ? localStorage.setItem(key, JSON.stringify(next)) : localStorage.removeItem(key);
      new BroadcastChannel(key).postMessage({ event: next ? "SIGNED_IN" : "SIGNED_OUT", session: next }); }, [KEY, value]);
    await rebuilt(page); await field.waitFor(); await page.waitForTimeout(2000);
    assert.equal(await field.inputValue(), "", who);
  };
  await change(await session(second), "the second account"); await until(() => gate.reads.includes(second.id), "the second account was not read");
  await change(null, "a guest after the sign-out");
}));

test("a refused identity is not a guest: its words return to nobody, on any page", { timeout: 120000 }, () => site(async ({ open, session, newUser, refuse }) => {
  const first = newUser("first"), second = newUser("second"), check = refuse(first.id), page = await open(first, "/post"), field = page.locator("main input:visible").first();
  await field.waitFor(); await until(() => check.asked, "the identity was not checked");
  await field.fill("מילים של הראשון"); await mark(field); check.answer(); await rebuilt(page); await field.waitFor(); await page.waitForTimeout(2000);
  assert.equal(await field.inputValue(), "", "the page nobody was confirmed on"); await mark(field);
  const next = await session(second);
  await page.evaluate(([key, value]) => { localStorage.setItem(key, JSON.stringify(value)); new BroadcastChannel(key).postMessage({ event: "SIGNED_IN", session: value }); }, [KEY, next]);
  await rebuilt(page); await field.waitFor(); await page.waitForTimeout(2000);
  assert.equal(await field.inputValue(), "", "the second account");
}));
