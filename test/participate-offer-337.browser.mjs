// "Take part" as the third soft offer (ZURIEL 25.12.2026, 337) in a real Chromium against the BUILT public-reading artifact: the real service worker, the real Supabase client,
// an in-memory registered member and a compare-and-set research RPC. Nothing leaves the machine and nothing is written to production.
//   a member saves a finding -> after a quiet pause ONE small card invites to write in the community on that number's page -> "not now" is remembered, and the page is not asked again;
//   a number whose page is not public today is not offered; a finding that was already kept when the page opened asks nothing; nothing is sent to add_contribution.
// Run `node scripts/build-public-reading-production.mjs` first.   node --test --test-concurrency=1 test/participate-offer-337.browser.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { startFixture } from "./helpers/authBrowserFixture.mjs";
import { METHODS } from "../src/lib/gematria.js";
import { applyResearchOps, emptyResearchState } from "../src/lib/research/researchSyncState.js";

const require = createRequire(import.meta.url);
let pw; for (const name of ["playwright", "@playwright/test"]) { try { pw = require(name); break; } catch { /* optional tooling */ } }
assert.ok(pw, "the participation acceptance requires the pinned browser; never skip.");
const executablePath = process.env.CHROMIUM_PATH || process.env.CHROMIUM_EXECUTABLE_PATH, SUPABASE = "https://linswmnnkjxvweumprav.supabase.co";
const EXPRESSION = "אור", NUMBER = `/2029/number/207?focus=${encodeURIComponent(EXPRESSION)}&method=${encodeURIComponent("רגיל")}`;
const offer = (page, kind) => page.locator(`[data-soft-offer="${kind}"]`);
const act = (page, id) => page.locator(`[data-action-id="${id}"]`);

async function member({ width, palette, publicPage = true, kept = false, memory = null }) {
  const s = { state: emptyResearchState(), revision: 0, receipts: new Map(), events: [], writes: [], indexable: [] }, errors = [];
  const snap = () => ({ ...s.state, revision: s.revision });
  if (kept) { s.state = applyResearchOps(s.state, [{ kind: "item_upsert", bucket: "library", entity: { id: "phrase:" + EXPRESSION, type: "phrase", ref: EXPRESSION, title: EXPRESSION, link: "/gematria?q=x", metadata: { value: 207, method: "רגיל", methodLabel: "רגיל", expression: EXPRESSION } } }]); s.revision = 1; }
  let user;
  const fx = await startFixture({ supabase: async ({ url, body }) => {
    const p = url.pathname;
    if (p.endsWith("/rpc/ingest_event")) { s.events.push(String(body)); return { status: 204, body: "" }; }
    if (p === "/rest/v1/rpc/is_number_indexable") { s.indexable.push(JSON.parse(body)); return { body: publicPage }; }
    if (p === "/rest/v1/rpc/add_contribution" || p === "/rest/v1/rpc/approve_contribution" || p === "/rest/v1/research_contributions") { s.writes.push(p); return { status: 403, body: { message: "never from the offer" } }; }
    if (p === "/rest/v1/rpc/fn_method_profile") { const phrase = JSON.parse(body).p_phrase; return { body: METHODS.map(m => ({ method_key: m.key, display_label: m.label || m.key, computed_value: m.fn(phrase) })) }; }
    if (p === "/rest/v1/users") return { body: [{ id: user.id, role: "member", tier: "member", display_name: "חבר", username: "member" }] };
    if (p.endsWith("/research_state_snapshot_v1")) return { body: snap() };
    if (p.endsWith("/research_state_apply_ops_v1")) {
      const q = JSON.parse(body);
      if (!s.receipts.has(q.p_batch_id)) { s.state = applyResearchOps(s.state, q.p_ops); s.revision += 1; s.receipts.set(q.p_batch_id, s.revision); }
      return { body: { ok: true, batch_id: q.p_batch_id, applied_revision: s.receipts.get(q.p_batch_id), snapshot: snap() } };
    }
    return null;
  } });
  const browser = await pw.chromium.launch({ ...(executablePath ? { executablePath } : {}), headless: true, args: fx.chromiumArgs, env: fx.browserEnv });
  const close = async () => { await browser.close(); await fx.close(); };
  try {
    user = fx.auth.newUser("member@example.invalid", true, "fixture-password");
    const session = await (await fx.auth.handle(new Request(`${SUPABASE}/auth/v1/token?grant_type=password`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: user.email, password: "fixture-password" }) }))).json();
    const context = await browser.newContext({ ignoreHTTPSErrors: true, locale: "he-IL", viewport: { width, height: width < 700 ? 844 : 900 }, isMobile: width < 700, hasTouch: width < 700, serviceWorkers: "allow" });
    await context.addCookies([{ name: "vb", value: "browser", domain: "sod1820.co.il", path: "/", secure: true }]);
    await context.addInitScript(([sess, v, seed]) => { if (window !== top) return; if (seed && !localStorage.getItem("sod2029:soft-offer")) localStorage.setItem("sod2029:soft-offer", JSON.stringify(seed)); localStorage.setItem("sb-linswmnnkjxvweumprav-auth-token", JSON.stringify(sess)); localStorage.setItem("sod2029:theme-preset", v); localStorage.setItem("sod2029:theme-preset-seeded", "1"); }, [session, palette, memory]);
    const page = await context.newPage(); page.on("pageerror", e => errors.push(e.message));
    await page.goto(fx.origin + NUMBER, { waitUntil: "domcontentloaded" });
    await page.locator(".research337 [data-save-finding]").waitFor({ timeout: 40000 });
    return { page, s, errors, close };
  } catch (e) { await close(); throw e; }
}
const save = page => page.locator(".research337 [data-save-action=save]");

for (const [width, palette] of [[390, "dark"], [1440, "light"]]) test(`a member who saved a finding is invited once, and "not now" is remembered at ${width}`, { timeout: 150000 }, async () => {
  const { page, s, errors, close } = await member({ width, palette });
  try {
    assert.equal(await page.locator("[data-soft-offer]").count(), 0, "nothing is offered on arrival");
    const asked = s.indexable.length;   // the number page's own admission read comes first
    await save(page).click();
    await page.waitForTimeout(2500); assert.equal(await offer(page, "participate").count(), 0, "not at the moment of the click");
    await offer(page, "participate").waitFor({ timeout: 25000 });
    const text = await offer(page, "participate").innerText();
    for (const line of [/לשתף את הגילוי הזה עם הקהילה\?/, /אור/, /207/, /נבדקת לפני שהיא מתפרסמת/, /לכתוב בקהילה/, /לא עכשיו/, /בלי הצעות כאלה/]) assert.match(text, line);
    assert.doesNotMatch(text, /בעל(?:ים|\s+האתר)|צוריאל/);
    assert.ok(s.indexable.length - asked <= 1 && s.indexable.every(q => q.p_value === 207), "at most one more read-only admission check, for this number");
    const box = await offer(page, "participate").boundingBox(), size = page.viewportSize();
    assert.ok(box.x >= 0 && box.x + box.width <= size.width + 1 && box.y >= 0 && box.y + box.height <= size.height, `the card is on the screen: ${JSON.stringify(box)}`);
    for (const b of await offer(page, "participate").getByRole("button").all()) { const r = await b.boundingBox(); assert.ok(r.height >= 44, "a 44px target"); }
    await act(page, "offer.later").click(); await offer(page, "participate").waitFor({ state: "detached", timeout: 5000 });
    // The event is sent by a small file loaded on the press; a reload in the same instant would cut it off, so it is awaited here (up to 10 seconds) and judged below.
    for (let i = 0; i < 100 && !s.events.some(e => e.includes("soft_offer_later")); i++) await page.waitForTimeout(100);
    await page.reload(); await page.locator(".research337 [data-save-finding]").waitFor({ timeout: 40000 }); await page.waitForTimeout(7000);
    assert.equal(await page.locator("[data-soft-offer]").count(), 0, "a finding that was already kept asks nothing, and not now rests");
    assert.deepEqual(s.writes, [], "nothing is added, approved or published from the offer");
    assert.ok(s.events.some(e => e.includes("soft_offer_shown")) && s.events.some(e => e.includes("soft_offer_later")), "the existing fixed-token events");
    assert.deepEqual(errors, []);
  } finally { await close(); }
});

test("the card leads to the number's page and sends nothing", { timeout: 120000 }, async () => {
  const { page, s, errors, close } = await member({ width: 390, palette: "dark" });
  try {
    await save(page).click(); await offer(page, "participate").waitFor({ timeout: 30000 });
    await act(page, "offer.participate").click(); await offer(page, "participate").waitFor({ state: "detached", timeout: 5000 });
    await page.waitForURL(u => u.pathname.endsWith("/number/207"), { timeout: 15000 });
    // The event travels on its own request, a moment after the address changed.
    for (let i = 0; i < 100 && !s.events.some(e => e.includes("soft_offer_accepted")); i++) await page.waitForTimeout(100);
    assert.ok(s.events.some(e => e.includes("soft_offer_accepted") && e.includes("participate")));
    assert.deepEqual(s.writes, []); assert.deepEqual(errors, []);
  } finally { await close(); }
});

test("a number whose page is not public today is not offered", { timeout: 120000 }, async () => {
  const { page, s, close } = await member({ width: 390, palette: "dark", publicPage: false });
  try {
    await save(page).click(); await page.waitForTimeout(7000);
    assert.ok(s.indexable.length >= 1 && s.indexable.every(q => q.p_value === 207), "the admission was asked");
    assert.equal(await page.locator("[data-soft-offer]").count(), 0);
    await page.waitForTimeout(500); assert.equal(await page.locator("[data-soft-offer]").count(), 0);
  } finally { await close(); }
});

test("a finding that was already kept when the page opened asks nothing", { timeout: 120000 }, async () => {
  const { page, s, close } = await member({ width: 390, palette: "dark", kept: true });
  try { await page.waitForTimeout(9000); assert.equal(await page.locator("[data-soft-offer]").count(), 0); assert.equal(await offer(page, "participate").count(), 0); } finally { await close(); }
});

// The one decision (offerDecision2029.js) reads the visitor's own earlier answers in this browser: another offer within the day, a "not now" within the day, or an invitation already taken on this number rest the card;
// a day later the same member is asked.
const HOUR = 3600000;
for (const [why, memory] of [["another offer was shown an hour ago", { last: ["save", Date.now() - HOUR] }], ['"not now" was answered an hour ago', { later: [Date.now() - HOUR] }], ["the invitation was already taken on this number", { took: ["207"] }]]) {
  test(`a member who saved a finding is not invited when ${why}`, { timeout: 120000 }, async () => {
    const { page, s, close } = await member({ width: 390, palette: "dark", memory });
    try {
      const asked = s.indexable.length;
      await save(page).click(); await page.waitForTimeout(11000);
      assert.equal(await page.locator("[data-soft-offer]").count(), 0, "nothing opens");
      assert.equal(s.indexable.length, asked, "and nothing was even checked for it");
      assert.deepEqual(s.writes, []);
    } finally { await close(); }
  });
}
test("a member whose last offer was shown more than a day ago is invited", { timeout: 120000 }, async () => {
  const { page, close } = await member({ width: 390, palette: "dark", memory: { last: ["save", Date.now() - 25 * HOUR], later: [Date.now() - 25 * HOUR] } });
  try { await save(page).click(); await offer(page, "participate").waitFor({ timeout: 30000 }); } finally { await close(); }
});
