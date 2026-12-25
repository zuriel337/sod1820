// "כאן · קהילה אחת" (ZURIEL 25.12.2026, 337) in a real Chromium against the BUILT public-reading artifact: the real service worker, the real Supabase client and the
// fixture's in-memory Auth. Nothing leaves the machine and nothing is written to production.
//   guest: "כאן" opens the sign-in, never a community form.
//   member on a post: the community tab sends ONE plain comment through the real gateway to add_contribution, and the room shows the server's row.
//   member on a number, as shipped: reading only. With the one write switch turned on in the served chunk, the seven kinds are there and the gateway, which is still
//   closed for a number, refuses: the writer's words stay on the screen and after a reload.
// Run `node scripts/build-public-reading-production.mjs` first.   node --test --test-concurrency=1 test/here-one-community-337.browser.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { dist, startFixture } from "./helpers/authBrowserFixture.mjs";

const require = createRequire(import.meta.url);
let pw; for (const name of ["playwright", "@playwright/test"]) { try { pw = require(name); break; } catch { /* optional tooling */ } }
assert.ok(pw, "the here-community acceptance requires the pinned browser; never skip.");
const executablePath = process.env.CHROMIUM_PATH || process.env.CHROMIUM_EXECUTABLE_PATH, SHOTS = process.env.HERE_SHOTS || "";
const SUPABASE = "https://linswmnnkjxvweumprav.supabase.co", NEW_ID = "50000000-0000-4000-8000-000000000001", OPEN = ["lock_heichal", "lock_books", "lock_number", "lock_world", "lock_els", "lock_number_reading"];
const SLUG = "here-one-community-fixture", CLOSED = "number:!1,post:!1,topic:!1,book:!1,journey:!1";   // the one write table, as the build prints it
const POST = { id: 5144, wp_id: null, slug: SLUG, source: "ai", link: null, title: "פוסט לבדיקת כאן", excerpt: "פוסט לבדיקה", author: "SOD1820", date: "2026-11-16T20:00:00+00:00", modified: "2026-11-16T20:05:00+00:00",
  tags: ["מה קורה"], categories: ["רמזים"], image_url: null, content: Array.from({ length: 6 }, (_, i) => `<p>פסקה ${i + 1} לבדיקה.</p>`).join("") };
const row = over => ({ id: "10000000-0000-4000-8000-000000000001", parent_id: null, origin: "community_2029", target_type: "number", target_id: "358", status: "approved", deleted_at: null, thread_hidden_at: null,
  research_state: "discussion", intent: "תצפית", author_name: "נועה", title: null, body: "רמז קיים לבדיקה", image_url: null, gematria_claim: null, reactions: {}, created_at: "2026-12-24T10:00:00Z", ...over });

async function start({ member = true, width = 390, palette = "dark", open = false } = {}) {
  const sent = [];
  const fx = await startFixture({
    asset: open ? ({ path }) => { if (!/\.js$/.test(path)) return null; const code = readFileSync(dist + path, "utf8"); return code.includes(CLOSED) ? { type: "application/javascript", body: code.replace(CLOSED, CLOSED.replace("number:!1,post:!1", "number:!0,post:!0")) } : null; } : null,
    supabase: async ({ url, body }) => {
      const p = url.pathname;
      if (p === "/rest/v1/posts" && /slug|wp_id|id=/.test(url.search) && !/order=|limit=(?:[3-9]|\d\d)/.test(url.search)) return { body: [POST] };
      if (p === "/rest/v1/site_flags") return { body: OPEN.map(key => ({ key, enabled: false, mode: null, message: null })) };
      if (p === "/rest/v1/rpc/add_contribution") { sent.push(JSON.parse(body)); return { body: JSON.stringify(NEW_ID) }; }
      if (p === "/rest/v1/research_contributions") {
        const post = /target_type=eq\.post/.test(url.search), pending = /status=eq\.pending/.test(url.search);
        if (pending) return { body: [] };
        return { body: post ? sent.map(s => row({ id: NEW_ID, target_type: "post", target_id: s.p_target_id, intent: s.p_intent, body: s.p_body, author_name: "חבר" })) : [row()] };
      }
      return null;
    } });
  const browser = await pw.chromium.launch({ executablePath, headless: true, args: fx.chromiumArgs, env: fx.browserEnv });
  const phone = width < 700, context = await browser.newContext({ ignoreHTTPSErrors: true, locale: "he-IL", viewport: { width, height: phone ? 844 : 900 }, isMobile: phone, hasTouch: phone });
  await context.addInitScript(v => { if (window !== top) return; localStorage.setItem("sod2029:theme-preset", v); localStorage.setItem("sod2029:theme-preset-seeded", "1"); }, palette);
  if (member) {
    const user = fx.auth.newUser("here.member@example.invalid", true, "fixture-password");
    const res = await fx.auth.handle(new Request(SUPABASE + "/auth/v1/token?grant_type=password", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: user.email, password: "fixture-password" }) }));
    await context.addInitScript(s => { if (window === top) localStorage.setItem("sb-linswmnnkjxvweumprav-auth-token", JSON.stringify(s)); }, await res.json());
  }
  const page = await context.newPage(), errors = []; page.on("pageerror", e => errors.push(e.message));
  return { fx, page, sent, errors, close: async () => { await browser.close(); await fx.close(); } };
}
const dock = page => page.locator(".sod29-command-island .sod29-dock-here");
const panel = page => page.locator(".sod29-frame-panel");
async function openTab(page) {
  await page.waitForFunction(() => /המסע שלי/.test(document.querySelector(".sod29-dock-here")?.getAttribute("aria-label") || ""), null, { timeout: 20000 });
  await dock(page).click();
  await panel(page).locator('[data-action-id="here.tab"]', { hasText: "קהילה" }).click();
  await panel(page).locator(".here-com .ucr-head").waitFor({ timeout: 15000 });
}
const shot = async (page, name) => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}.png` }); };

test("a guest's press opens the sign-in and no community form", { timeout: 60000 }, async () => {
  const s = await start({ member: false });
  try {
    await s.page.goto(s.fx.origin + "/number/358", { waitUntil: "domcontentloaded" });
    await dock(s.page).waitFor({ timeout: 20000 });
    await s.page.waitForFunction(() => !document.querySelector(".sod29-dock-here").disabled, null, { timeout: 15000 });
    assert.equal(await dock(s.page).getAttribute("aria-label"), "כאן · לחברים רשומים");
    await dock(s.page).click();
    await s.page.getByRole("textbox", { name: "כתובת מייל" }).first().waitFor({ timeout: 15000 });
    assert.equal(await s.page.locator(".here-com").count(), 0); assert.deepEqual(s.sent, []); assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});

test("a member comments on a post from כאן: one record through the real gateway, shown from the server's row", { timeout: 75000 }, async () => {
  const s = await start({ palette: "parchment" });
  try {
    await s.page.goto(`${s.fx.origin}/post/${SLUG}`, { waitUntil: "domcontentloaded" });
    await s.page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
    await openTab(s.page);
    const form = panel(s.page).locator(".here-com-form");
    assert.equal(await form.locator(".here-com-kind").count(), 0, "a post takes a plain comment only, so there is nothing to choose");
    await form.getByRole("textbox", { name: "מה דעתך?" }).fill("תגובה מתוך כאן");
    await shot(s.page, "post-parchment");
    await form.locator('[data-action-id="here.send"]').click();
    await panel(s.page).getByText("זה עלה, כאן ובקהילת הרמז.").waitFor({ timeout: 15000 });
    const [said, button] = await Promise.all([form.getByRole("status").boundingBox(), form.locator('[data-action-id="here.send"]').boundingBox()]);
    assert.ok(button.y - said.y >= 0 && button.y - said.y < 120, "the answer to the press is right above the button that was pressed");
    await panel(s.page).locator(".ucr-thread", { hasText: "תגובה מתוך כאן" }).waitFor();
    assert.equal(s.sent.length, 1);
    assert.deepEqual(s.sent[0], { p_intent: "תגובה", p_origin: "community_2029", p_body: "תגובה מתוך כאן", p_target_type: "post", p_target_id: "5144", p_parent_id: null, p_title: null, p_gematria_claim: null, p_author_name: null, p_image_url: null });
    assert.equal(await form.getByRole("textbox", { name: "מה דעתך?" }).inputValue(), "");
    assert.equal(await s.page.evaluate(() => localStorage.getItem("sod2029:here-draft")), null, "a sent text leaves no draft");
    assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});

test("a number as shipped is read only; nothing can be sent there", { timeout: 60000 }, async () => {
  const s = await start({ width: 1440, palette: "light" });
  try {
    await s.page.goto(s.fx.origin + "/number/358", { waitUntil: "domcontentloaded" });
    await openTab(s.page);
    const tab = panel(s.page).locator(".here-com");
    await tab.getByText("רמז קיים לבדיקה").waitFor({ timeout: 15000 });
    assert.equal(await tab.locator("form").count(), 0); assert.match(await tab.innerText(), /כרגע אפשר לקרוא כאן/); assert.match(await tab.innerText(), /השיחה על המספר 358/);
    await shot(s.page, "number-light"); assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});

test("with the write switch on: seven kinds, the value comes from the site's engine, and a refusal keeps every word, also after a reload", { timeout: 90000 }, async () => {
  const s = await start({ open: true });
  try {
    await s.page.goto(s.fx.origin + "/number/358", { waitUntil: "domcontentloaded" });
    await s.page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
    await openTab(s.page);
    const form = panel(s.page).locator(".here-com-form");
    assert.deepEqual((await form.locator(".here-com-kind > span").allInnerTexts()), ["תגובה", "רמז", "גימטריה", "תובנה", "תמונה", "תיעוד", "קשר"]);
    const kind = name => form.locator(".here-com-kind", { hasText: name });
    for (const box of await form.locator(".here-com-kind").all()) { const b = await box.boundingBox(); assert.ok(b.width >= 44 && b.height >= 44); }
    await kind("קשר").click(); await form.locator('[data-action-id="here.send"]').click();
    assert.match(await form.getByRole("alert").innerText(), /למה זה מתחבר/);
    assert.equal(await s.page.evaluate(() => document.activeElement?.name), "to", "the focus goes to the field that is missing");
    await kind("גימטריה").click();
    await form.getByRole("textbox", { name: "הביטוי" }).fill("נחש");
    assert.match(await form.locator(".here-com-value").innerText(), /נחש.*358/s);
    await form.getByRole("textbox", { name: "מה רואים בשוויון הזה?" }).fill("המילים שלי נשארות");
    await shot(s.page, "number-open-dark");
    await form.locator('[data-action-id="here.send"]').click();
    await form.getByRole("alert").waitFor({ timeout: 15000 });
    assert.match(await form.getByRole("alert").innerText(), /נשאר כאן/); assert.deepEqual(s.sent, [], "the gateway is still closed for a number");
    await s.page.reload({ waitUntil: "domcontentloaded" });
    await openTab(s.page);
    assert.equal(await form.getByRole("textbox", { name: "מה רואים בשוויון הזה?" }).inputValue(), "המילים שלי נשארות");
    assert.equal(await form.getByRole("textbox", { name: "הביטוי" }).inputValue(), "נחש");
    assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});
