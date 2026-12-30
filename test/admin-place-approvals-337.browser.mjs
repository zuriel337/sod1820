// What visitors sent and waits for an approval (337), inside the one centre of messages and approvals, in a real Chromium against the BUILT public-reading artifact: the real service worker, the real Supabase client and an in-memory
// administrator. Nothing leaves the machine and nothing is written to production. A phone in the night palette and a desktop in the day palette:
// the waiting list shows who wrote, where and what; "אישור" approves the SAME row without a copy, "הסתרה" hides it; a read that failed says so.
// Run `node scripts/build-public-reading-production.mjs` first.   node --test --test-concurrency=1 test/admin-place-approvals-337.browser.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { startFixture } from "./helpers/authBrowserFixture.mjs";

const require = createRequire(import.meta.url);
let pw; for (const name of ["playwright", "@playwright/test"]) { try { pw = require(name); break; } catch { /* optional tooling */ } }
assert.ok(pw, "the place approvals acceptance requires the pinned browser; never skip.");
const executablePath = process.env.CHROMIUM_PATH || process.env.CHROMIUM_EXECUTABLE_PATH, SUPABASE = "https://linswmnnkjxvweumprav.supabase.co";
const id = n => `10000000-0000-4000-8000-00000000000${n}`;
const base = { origin: "community_2029", status: "pending", deleted_at: null, thread_hidden_at: null, title: null, image_url: null, gematria_claim: null };
const WAITING = [
  { ...base, id: id(1), target_type: "number", target_id: "358", intent: "תצפית", author_name: "נועה", body: "ראיתי את המספר הזה היום", created_at: "2026-12-25T15:00:00Z" },
  { ...base, id: id(2), target_type: "topic", target_id: "geula", intent: "גימטריה", author_name: "דוד", body: "אותו מספר", gematria_claim: { value: 358, claim: "נחש", method: "רגיל" }, created_at: "2026-12-25T15:10:00Z" },
  { ...base, id: id(3), target_type: "post", target_id: "5144", intent: "חידוש", author_name: "מרים", body: "תובנה על הפוסט", created_at: "2026-12-25T15:20:00Z" }];

async function inbox({ width, palette, broken = false }) {
  let rows = [...WAITING], user; const calls = [], errors = [];
  const fx = await startFixture({ supabase: async ({ url, body }) => {
    const p = url.pathname;
    if (p === "/rest/v1/users") return { body: [{ id: user.id, role: "admin", display_name: "מנהל", username: "admin" }] };
    if (p === "/rest/v1/rpc/admin_pending_contributions") return broken ? { status: 500, body: { message: "unavailable" } } : { body: rows };
    if (p === "/rest/v1/rpc/community_guest_unreviewed") return { body: [] };   // nothing is held for a review here
    if (p === "/rest/v1/rpc/approve_contribution" || p === "/rest/v1/rpc/moderate_contribution") {
      const sent = JSON.parse(body); calls.push([p.split("/").pop(), sent]); rows = rows.filter(r => r.id !== sent.p_id); return { body: {} };
    }
    return null;
  } });
  const browser = await pw.chromium.launch({ headless: true, executablePath, args: fx.chromiumArgs, env: fx.browserEnv });
  const close = async () => { await browser.close(); await fx.close(); };
  try {
    user = fx.auth.newUser("admin@example.invalid", true, "fixture-password");
    const session = await (await fx.auth.handle(new Request(`${SUPABASE}/auth/v1/token?grant_type=password`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: user.email, password: "fixture-password" }) }))).json();
    const context = await browser.newContext({ ignoreHTTPSErrors: true, locale: "he-IL", viewport: { width, height: width < 700 ? 844 : 900 }, isMobile: width < 700, hasTouch: width < 700 });
    await context.addInitScript(([s, v]) => { if (window !== top) return; localStorage.setItem("sb-linswmnnkjxvweumprav-auth-token", JSON.stringify(s)); localStorage.setItem("sod2029:theme-preset", v); localStorage.setItem("sod2029:theme-preset-seeded", "1"); }, [session, palette]);
    const page = await context.newPage(); page.on("pageerror", e => errors.push(e.message));
    await page.goto(`${fx.origin}/admin?gate=inbox`, { waitUntil: "domcontentloaded" });
    return { page, calls, errors, close };
  } catch (e) { await close(); throw e; }
}

for (const [width, palette] of [[390, "dark"], [1440, "light"]]) test(`an administrator approves and hides from the waiting list at ${width}`, { timeout: 90000 }, async () => {
  const { page, calls, errors, close } = await inbox({ width, palette });
  try {
    const list = page.locator("[data-admin-place-approvals]"), rows = list.locator("[data-place-approval]");
    await rows.nth(2).waitFor({ timeout: 30000 });
    const text = await list.innerText(); for (const word of ["נועה", "דוד", "מרים", "358", "ראיתי את המספר הזה היום"]) assert.ok(text.includes(word), `the list shows ${word}`);
    // Read first: the full text, the claim and the place are in the opened row, and only there are the decisions offered.
    const open = async row => { const head = row.locator(".adm29-item-head"); if (await head.getAttribute("aria-expanded") !== "true") await head.click(); await row.getByRole("button", { name: "אישור", exact: true }).waitFor(); };
    assert.equal(await rows.getByRole("button", { name: "אישור", exact: true }).count(), 0, "no decision before reading");
    await open(rows.nth(1)); assert.match(await rows.nth(1).innerText(), /נחש/); assert.equal(await rows.nth(1).locator("[data-decision-place]").getAttribute("href"), "/topic/geula"); await open(rows.first());
    for (const b of await list.getByRole("button").all()) { const r = await b.boundingBox(); assert.ok(r.height >= 44 && r.width >= 44, `a 44px target, got ${JSON.stringify(r)}`); }
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), "no sideways scroll");
    await rows.first().getByRole("button", { name: "אישור", exact: true }).click(); await page.waitForFunction(() => document.querySelectorAll("[data-place-approval]").length === 2, null, { timeout: 15000 });
    await open(rows.first()); await rows.first().getByRole("button", { name: "הסתרה", exact: true }).click(); await page.waitForFunction(() => document.querySelectorAll("[data-place-approval]").length === 1, null, { timeout: 15000 });
    assert.deepEqual(calls, [["approve_contribution", { p_id: id(1), p_canonical: false, p_project: false }], ["moderate_contribution", { p_id: id(2), p_status: "hidden" }]]);
    assert.deepEqual(errors, []);
  } finally { await close(); }
});

test("a waiting list that could not be read never looks empty", { timeout: 90000 }, async () => {
  const { page, close } = await inbox({ width: 390, palette: "parchment", broken: true });
  try {
    const list = page.locator("[data-admin-place-approvals]"); await list.waitFor({ timeout: 30000 }); await page.waitForTimeout(2500);
    assert.equal(await list.locator("[data-place-approval]").count(), 0); assert.match(await list.innerText(), /לא נקר|לא ניתן|נכשל/);
  } finally { await close(); }
});
