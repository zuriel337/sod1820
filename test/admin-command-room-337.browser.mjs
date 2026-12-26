// The royal command room at /admin (337) in a real Chromium against the BUILT public-reading artifact: the real service worker, the real Supabase client and an in-memory administrator.
// Every answer is synthetic, nothing leaves the machine and nothing is written. A phone, a small desktop and a wide one, in the three palettes: what waits for an approval is named once and leads
// to the one approval gate, the gauges of the site stand in the room, the eight gates are here, the page does not move while it is read, and a read that failed is never a zero.
// Run `node scripts/build-public-reading-production.mjs` first.   node --test --test-concurrency=1 test/admin-command-room-337.browser.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { startFixture } from "./helpers/authBrowserFixture.mjs";
import { RESEARCH_SOURCES } from "../src/lib/research/researchMetrics2029.js";

const require = createRequire(import.meta.url), { RPC, REST } = require("../tests/fixtures/admin-center-2029-fixture.cjs");
let pw; for (const name of ["playwright", "@playwright/test"]) { try { pw = require(name); break; } catch { /* optional tooling */ } }
assert.ok(pw, "the command room acceptance requires the pinned browser; never skip.");
const executablePath = process.env.CHROMIUM_PATH || process.env.CHROMIUM_EXECUTABLE_PATH, SUPABASE = "https://linswmnnkjxvweumprav.supabase.co", SHOTS = process.env.ADMIN_SHOTS || null;
const ago = hours => new Date(Date.now() - hours * 36e5).toISOString(), day = days => new Date(Date.now() - days * 864e5).toISOString().slice(0, 10);
const place = { origin: "community_2029", status: "pending", deleted_at: null, thread_hidden_at: null, title: null, image_url: null, gematria_claim: null };
const WAITING = [
  { ...place, id: "10000000-0000-4000-8000-000000000001", target_type: "number", target_id: "358", intent: "תצפית", author_name: "נועה", body: "ראיתי את המספר הזה היום", created_at: ago(30) },
  { ...place, id: "10000000-0000-4000-8000-000000000002", target_type: "post", target_id: "5144", intent: "חידוש", author_name: "מרים", body: "תובנה על הפוסט", created_at: ago(3) }];
const sample = JSON.parse(readFileSync(new URL("./fixtures/pulse-live-shape-20261208.json", import.meta.url), "utf8")).sample;
const pulse = hours => hours === 336 ? { ...sample, hours, floor: 3, numbers: [{ n: 358, place: 1, turn: 1 }, { n: 26, place: 2, turn: 0 }], phrases: [{ phrase: "אור הגנוז", value: 277, place: 3, turn: 0 }] }
  : { ...sample, hours, researchers: { window: 53, hour: null } };
const findings = { version: 1, scope: "all", ref: null, generated_at: ago(0), latest_at: ago(5), findings: 21, stages: { intake: 21, calc: 18, research: 5, tree: 3, promo: 5 }, records: 21, partly_approved: 0,
  awaiting_research: 16, no_review: 0, relations: 0, in_several_sources: 0, added: { day: 0, week: 2, month: 9 }, evidence: { approved: 5, awaiting: 16, no_review: 0 },
  sources: Object.fromEntries(Object.keys(RESEARCH_SOURCES).map(key => [key, 0])) };
const rhythm = { version: 1, after: day(55), through: day(0), total: 224, cal: { [day(3)]: 12, [day(2)]: 3, [day(0)]: 12 }, hours: Array.from({ length: 7 }, () => Array.from({ length: 24 }, (_, h) => (h === 7 ? 9 : 1))) };
// The fixture's days end on 1.12.2026; here they end today, so "today" and the river are drawn whenever the test runs.
const days = RPC.admin_entries_daily.map((row, i, all) => ({ ...row, day: day(all.length - 1 - i) }));

async function room({ width, palette, broken = [], search = "" }) {
  let user; const writes = [], errors = [];
  const fx = await startFixture({ supabase: async ({ url, method, body }) => {
    const p = url.pathname, rpc = p.startsWith("/rest/v1/rpc/") ? p.split("/").pop() : null, table = !rpc && p.startsWith("/rest/v1/") ? p.split("/").pop() : null;
    if (table === "users") return { body: [{ id: user.id, role: "admin", display_name: "מנהל", username: "admin" }] };
    if (table && !["GET", "HEAD"].includes(method)) { writes.push(`${method} ${table}`); return { status: 204, body: "" }; }
    if (rpc && broken.includes(rpc)) return { status: 500, body: { message: "unavailable" } };
    if (rpc === "admin_pending_contributions") return { body: WAITING };
    if (rpc === "research_pulse_2029") return { body: pulse(JSON.parse(body || "{}").p_hours) };
    if (rpc === "research_findings_v1") return { body: findings };
    if (rpc === "community_rhythm_v1") return { body: rhythm };
    if (rpc === "admin_entries_daily") return { body: days };
    if (rpc && rpc in RPC) return { body: RPC[rpc] };
    if (table && table in REST) return { body: REST[table]() };
    return null;
  } });
  const browser = await pw.chromium.launch({ headless: true, executablePath, args: fx.chromiumArgs, env: fx.browserEnv });
  const close = async () => { await browser.close(); await fx.close(); };
  try {
    user = fx.auth.newUser("admin@example.invalid", true, "fixture-password");
    const session = await (await fx.auth.handle(new Request(`${SUPABASE}/auth/v1/token?grant_type=password`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: user.email, password: "fixture-password" }) }))).json();
    const context = await browser.newContext({ ignoreHTTPSErrors: true, locale: "he-IL", viewport: { width, height: width < 700 ? 844 : 900 }, isMobile: width < 700, hasTouch: width < 700, deviceScaleFactor: SHOTS ? 2 : 1 });
    await context.addInitScript(([s, v]) => {
      if (window !== top) return;
      localStorage.setItem("sb-linswmnnkjxvweumprav-auth-token", JSON.stringify(s)); localStorage.setItem("sod2029:theme-preset", v); localStorage.setItem("sod2029:theme-preset-seeded", "1");
      window.__shift = 0; new PerformanceObserver(list => { for (const e of list.getEntries()) if (!e.hadRecentInput) window.__shift += e.value; }).observe({ type: "layout-shift", buffered: true });
    }, [session, palette]);
    const page = await context.newPage(); page.on("pageerror", e => errors.push(e.message));
    await page.goto(`${fx.origin}/admin${search}`, { waitUntil: "domcontentloaded" });
    return { page, writes, errors, close };
  } catch (e) { await close(); throw e; }
}
const shot = async (page, name) => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: true }); };

for (const [width, palette] of [[390, "dark"], [1024, "parchment"], [1440, "light"]]) test(`the command room at ${width}, ${palette}`, { timeout: 120000 }, async () => {
  const { page, writes, errors, close } = await room({ width, palette });
  try {
    const front = page.locator('[data-admin-front="room"][data-admin-attention]'); await front.waitFor({ timeout: 45000 });
    assert.equal(await page.locator('[data-admin-tile="contributions"] .cr-fact-value').innerText(), "2");
    assert.match(await page.locator('[data-admin-priority="places"]').innerText(), /2 תרומות מהגולשים ממתינות לאישורך/);
    assert.equal(await page.locator("[data-admin-gate-card]").count(), 8, "every existing gate");
    await page.locator("[data-admin-gauges]").scrollIntoViewIfNeeded().catch(() => {}); await page.locator(".pp337-seat").scrollIntoViewIfNeeded();
    for (const form of ["searches", "people", "stages", "week"]) await page.locator(`button.pp337-gauge[data-gauge="${form}"] svg`).waitFor({ timeout: 20000 });
    assert.equal(await page.locator("[data-admin-stats]").getAttribute("href"), "/stats");
    for (const b of await page.locator(".cr button:visible, .cr a:visible").all()) { const r = await b.boundingBox(); if (r) assert.ok(r.height >= 43.5, `a 44px target: ${(await b.innerText()).slice(0, 30)} ${JSON.stringify(r)}`); }
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), "no sideways scroll");
    const over = await page.locator(".pp337-gauge").evaluateAll(list => list.filter(el => el.scrollHeight > el.clientHeight + 1).map(el => el.dataset.gauge)); assert.deepEqual(over, [], "a gauge fits its place");
    const shift = await page.evaluate(() => window.__shift); assert.ok(shift <= 0.05, `layout shift ${shift}`);
    await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(700); await shot(page, `room-${width}-${palette}`);
    await page.locator('button.pp337-gauge[data-gauge="searches"]').click(); await page.locator('[data-sheet="gauge"]').waitFor(); await page.keyboard.press("Escape"); await page.locator('[data-sheet="gauge"]').waitFor({ state: "detached" });
    await page.locator('[data-admin-priority="places"] .cr-path-go').click(); await page.locator("[data-admin-place-approvals] [data-place-approval]").first().waitFor({ timeout: 20000 });
    assert.deepEqual(writes, []); assert.deepEqual(errors, []);
  } finally { await close(); }
});

test("a waiting list and a pulse that could not be read are never a zero", { timeout: 90000 }, async () => {
  const { page, close } = await room({ width: 390, palette: "light", broken: ["admin_pending_contributions", "research_pulse_2029"] });
  try {
    await page.locator('[data-admin-front="room"][data-admin-attention]').waitFor({ timeout: 45000 });
    assert.equal(await page.locator('[data-admin-tile="contributions"] .cr-fact-value').innerText(), "—"); assert.equal(await page.locator('[data-admin-priority="places"]').count(), 0);
    await page.locator(".pp337-seat").scrollIntoViewIfNeeded(); await page.locator('button.pp337-gauge[data-gauge="stages"]').waitFor({ timeout: 20000 });
    assert.equal(await page.locator('button.pp337-gauge[data-gauge="searches"]').count(), 0); assert.match(await page.locator(".pp337").innerText(), /אין כרגע נתון ציבורי להציג/);
  } finally { await close(); }
});
