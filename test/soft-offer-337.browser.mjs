// Soft registration in a real Chromium against the BUILT public-reading artifact (ZURIEL c08bae20, 204f0209, ed569d3b, 0325048e, 12136f3c, 072593a4).
// Real service worker and real Supabase client; the fixture's in-memory Auth and a compare-and-set research RPC. Nothing leaves the machine.
//   a chosen finding on the number page stays 12 seconds -> ONE small offer to save it -> it is kept on the device, no sign-in opens;
//   a second item -> the card "הגילוי הזה שלך" -> "כאן" shows both, "on this device only" -> sign-in -> attach -> the personal area opens with the research.
// Run `node scripts/build-public-reading-production.mjs` first.   node --test --test-concurrency=1 test/soft-offer-337.browser.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { startFixture } from "./helpers/authBrowserFixture.mjs";
import { METHODS } from "../src/lib/gematria.js";
import { applyResearchOps, emptyResearchState } from "../src/lib/research/researchSyncState.js";

const require = createRequire(import.meta.url);
let pw; for (const name of ["playwright", "@playwright/test"]) { try { pw = require(name); break; } catch { /* optional tooling */ } }
assert.ok(pw, "the soft-offer acceptance requires the pinned browser; never skip.");
const executablePath = process.env.CHROMIUM_PATH || process.env.CHROMIUM_EXECUTABLE_PATH;
const SHOTS = process.env.SOFT_OFFER_SHOTS || "";
const EXPRESSION = "אור", NUMBER = `/2029/number/207?focus=${encodeURIComponent(EXPRESSION)}&method=${encodeURIComponent("רגיל")}`;
const SLUG = "mah-kore-wild-animals-hyena-jackals-boar", TITLE = "פלישת חיות הבר: צבוע במודיעין, תנים בתל אביב וחזיר בר בחיפה";
const ROW = { id: 5144, wp_id: null, slug: SLUG, source: "ai", link: null, title: TITLE, excerpt: "פוסט לבדיקה", author: "SOD1820", date: "2026-11-16T20:00:00+00:00", modified: "2026-11-16T20:05:00+00:00",
  tags: ["מה קורה"], categories: ["רמזים"], image_url: null, content: Array.from({ length: 6 }, (_, i) => `<p>פסקה ${i + 1}: מה קורה כשהחיות מגיעות אל העיר.</p>`).join("") };

function server() {
  const s = { state: emptyResearchState(), revision: 0, receipts: new Map(), applies: 0, events: [] };
  const snap = () => ({ ...s.state, revision: s.revision });
  s.handle = async ({ url, body }) => {
    const p = url.pathname;
    if (p.endsWith("/rpc/ingest_event")) { s.events.push(String(body)); return { status: 204, body: "" }; }
    if (p === "/rest/v1/rpc/fn_method_profile") { const phrase = JSON.parse(body).p_phrase; return { body: METHODS.map(m => ({ method_key: m.key, display_label: m.label || m.key, computed_value: m.fn(phrase) })) }; }
    if (p === "/rest/v1/users") return { body: { id: url.searchParams.get("id")?.slice(3), role: "member", tier: "member" } };
    if (p === "/rest/v1/posts" && /slug|wp_id|id=/.test(url.search) && !/order=|limit=(?:[2-9]|\d\d)/.test(url.search)) return { body: [ROW] };
    if (p.endsWith("/research_state_snapshot_v1")) return { body: snap() };
    if (p.endsWith("/research_state_apply_ops_v1")) {
      const q = JSON.parse(body); s.applies += 1;
      if (!s.receipts.has(q.p_batch_id) && s.strict && q.p_expected_revision !== s.revision) return { status: 409, body: { code: "P0001", message: "RESEARCH_SYNC_CONFLICT" } };
      if (!s.receipts.has(q.p_batch_id)) { s.state = applyResearchOps(s.state, q.p_ops); s.revision += 1; s.receipts.set(q.p_batch_id, s.revision); }
      return { body: { ok: true, batch_id: q.p_batch_id, applied_revision: s.receipts.get(q.p_batch_id), snapshot: snap() } };
    }
    return null;
  };
  return s;
}
const offer = (page, kind) => page.locator(kind ? `[data-soft-offer="${kind}"]` : "[data-soft-offer]");
const act = (page, id) => page.locator(`[data-action-id="${id}"]`);
const shiftOf = page => page.evaluate(() => window.__cls || 0);
// Design V2 §14.3 (owner, 24.12.2026): the card stands in the middle, its actions are centred as a group, and buttons that share a row are equally wide with their whole label inside.
async function centred(card) {
  const found = await card.evaluate(el => {
    const mid = r => r.left + r.width / 2, box = el.getBoundingClientRect(), rows = new Map(), out = [];
    if (Math.abs(mid(box) - document.documentElement.clientWidth / 2) > 2) out.push("the card is not in the middle");
    for (const button of el.querySelectorAll("button,a.r29-btn")) { const r = button.getBoundingClientRect(), y = Math.round(r.top); rows.set(y, [...(rows.get(y) || []), r]); if (button.scrollWidth > button.clientWidth + 1) out.push("cut label: " + button.textContent); }
    for (const row of rows.values()) {
      const left = Math.min(...row.map(r => r.left)), right = Math.max(...row.map(r => r.right)), wide = row.map(r => r.width);
      if (Math.abs((left + right) / 2 - mid(box)) > 2) out.push(`a row of ${row.length} is off the centre by ${Math.round((left + right) / 2 - mid(box))}px`);
      if (Math.max(...wide) - Math.min(...wide) > 2) out.push(`unequal widths ${wide.map(Math.round)}`);
    }
    return out;
  });
  assert.deepEqual(found, []);
}
// The whole card is on the screen, above the bottom bar, and every line and button is inside it.
async function onScreen(page, card) {
  await page.waitForTimeout(450);
  const box = await card.boundingBox(), size = page.viewportSize();
  assert.ok(box.x >= 0 && box.x + box.width <= size.width + 1 && box.y >= 0 && box.y + box.height <= size.height, `on the screen: ${JSON.stringify(box)}`);
  const broken = await card.evaluate(el => { const b = el.getBoundingClientRect();
    return [...el.querySelectorAll("p,button")].filter(x => { const r = x.getBoundingClientRect(), hit = x.matches("button") && document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return r.left < b.left - 1 || r.right > b.right + 1 || (x.matches("button") && (r.height < 44 || !x.contains(hit))); }).map(x => x.textContent); });
  assert.deepEqual(broken, [], "no line is cut, every button is 44px and can be pressed");
  assert.equal(await card.evaluate(el => getComputedStyle(el).position), "fixed");
  await centred(card);
}

const PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: SHOTS ? 2 : 1 };
const PROFILES = [["390", "dark", PHONE], ["390-parchment", "parchment", PHONE], ["1440", "light", { viewport: { width: 1440, height: 900 } }]];
// The three screens are independent (own server, own browser), so they run side by side: most of the time is the wait of the offer itself.
test("soft offer, the card, the strip and the personal area", { timeout: 200000, concurrency: 3 }, t => Promise.all(PROFILES.map(([name, theme, profile]) =>
  t.test(`[${name}] a chosen finding, the second item, the card, "כאן" and the personal area`, { timeout: 150000 }, async () => {
    const srv = server(), fx = await startFixture({ supabase: srv.handle });
    const browser = await pw.chromium.launch({ ...(executablePath ? { executablePath } : {}), headless: true, args: fx.chromiumArgs, env: fx.browserEnv });
    try {
      const context = await browser.newContext({ ...profile, ignoreHTTPSErrors: true, locale: "he-IL", serviceWorkers: "allow" });
      await context.addCookies([{ name: "vb", value: "browser", domain: "sod1820.co.il", path: "/", secure: true }]);   // the edge's verdict for a person, as in measurement-visit-once-2029
      await context.addInitScript(`try{localStorage.setItem("sod2029:theme-preset","${theme}");localStorage.setItem("sod2029:theme-preset-seeded","1")}catch(e){}
        window.__cls=0;new PerformanceObserver(l=>{for(const e of l.getEntries())if(!e.hadRecentInput)window.__cls+=e.value}).observe({type:"layout-shift",buffered:true})`);
      const page = await context.newPage(), errors = []; page.on("pageerror", e => errors.push(String(e.message)));
      const shot = async step => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}-${step}.png` }); };

      await page.goto(fx.origin + NUMBER); await page.locator(".research337 [data-save-finding]").waitFor({ timeout: 40000 });
      assert.equal(await offer(page).count(), 0, "nothing is offered on arrival");
      await page.waitForTimeout(9000); assert.equal(await offer(page).count(), 0, "nor before the finding stayed chosen");
      const before = await shiftOf(page);
      await offer(page, "save").waitFor({ timeout: 20000 });
      assert.match(await offer(page, "save").innerText(), /לשמור את הגילוי הזה\?[\s\S]*אור[\s\S]*207/);
      await onScreen(page, offer(page, "save")); await shot("1-save-offer");
      assert.ok(await shiftOf(page) - before < 0.001, "the page under it did not move");
      await act(page, "offer.save").click(); await offer(page).waitFor({ state: "detached", timeout: 5000 });
      await page.locator('.research337 [data-guest-kept="true"]').waitFor({ timeout: 15000 }); await page.waitForTimeout(800);
      assert.equal(await page.locator('[data-workspace-section="account"]').count(), 0, "keeping the first item opens no sign-in");
      assert.equal(await offer(page).count(), 0);

      await page.goto(fx.origin + `/post/${SLUG}`); const save = page.locator(".post-action-bar [data-save-action=save]"); await save.waitFor({ timeout: 30000 });
      // Another visit, a day later: the visit's one offer and the gap between two different offers (offerDecision2029.js) are over. In the same visit, right after the offer to keep, this card would wait.
      assert.equal(await page.evaluate(() => sessionStorage.getItem("sod2029:soft-offer-shown")), "1", "the visit already asked once");
      await page.evaluate(() => { sessionStorage.removeItem("sod2029:soft-offer-shown"); const m = JSON.parse(localStorage.getItem("sod2029:soft-offer") || "{}"); m.last = ["save", Date.now() - 25 * 3600000]; localStorage.setItem("sod2029:soft-offer", JSON.stringify(m)); });
      await save.click(); await offer(page, "account").waitFor({ timeout: 15000 });
      // The line about signing in without a password appears once the available sign-in methods were read; a slow machine reads them a moment after the card.
      await offer(page, "account").getByText("חינם · ללא צורך בסיסמה").waitFor({ timeout: 15000 });
      const text = await offer(page, "account").innerText();
      for (const line of [/הגילוי הזה שלך/, /2 פריטים שמורים במכשיר הזה/, /מקום אישי לכל הגילויים/, /חינם · ללא צורך בסיסמה/, /המשך עם המייל שלי/, /אולי מאוחר יותר/, /עדכוני אתר במייל/]) assert.match(text, line);
      await onScreen(page, offer(page, "account")); await shot("2-account-offer");
      await act(page, "offer.later").click(); await offer(page).waitFor({ state: "detached", timeout: 5000 });
      assert.equal(srv.applies, 0, "a guest's clicks send no research");

      await page.getByRole("button", { name: /^כאן/ }).first().click();
      const strip = page.locator('[data-saved-strip="device"]'); await strip.waitFor({ timeout: 15000 });
      assert.match(await strip.innerText(), /במכשיר הזה בלבד/); assert.equal(await strip.locator('[data-action-id="saved.open"]').count(), 2);
      const inside = q => page.locator(q).first().evaluate(el => { const b = el.getBoundingClientRect(); return [...el.querySelectorAll("button,b,small")].filter(x => { const r = x.getBoundingClientRect(); return r.left < b.left - 1 || r.right > b.right + 1; }).map(x => x.textContent); });
      assert.deepEqual(await inside('[data-saved-strip="device"]'), [], "a long title is shortened inside the window, and its number stays visible");
      await strip.scrollIntoViewIfNeeded(); await page.waitForTimeout(350); await shot("3-here");
      await strip.locator('[data-action-id="saved.open"]', { hasText: EXPRESSION }).click();
      await page.waitForURL(u => u.pathname.endsWith("/number/207") && u.searchParams.get("focus") === EXPRESSION, { timeout: 20000 });

      // The person's own click on the kept item opens the entry; the one question attaches both items; the personal area opens with them.
      fx.auth.newUser("first@example.invalid", true);
      const kept = page.locator('.research337 [data-guest-kept="true"]'); await kept.waitFor({ timeout: 30000 });
      await page.locator(".research337 [data-save-action=save]").click();
      const panel = page.locator('[data-workspace-section="account"]'); await panel.getByRole("textbox", { name: "כתובת מייל" }).fill("first@example.invalid", { timeout: 20000 });
      const sent = page.waitForResponse(r => new URL(r.url()).pathname === "/auth/v1/otp" && r.status() === 200);
      await panel.getByRole("button", { name: "שלחו לי קוד כניסה" }).click(); await sent;
      await panel.getByRole("textbox", { name: "קוד כניסה מהמייל" }).fill(fx.auth.lastCode("first@example.invalid")); await panel.getByRole("button", { name: /כניסה לחשבון/ }).click();
      await page.locator('[data-guest-keep="attach"]').waitFor({ timeout: 40000 }); await page.waitForTimeout(300);
      await centred(page.locator("[data-guest-keep-offer]")); await shot("5-question");
      await page.locator('[data-guest-keep="attach"]').click({ timeout: 40000 }); await page.locator('[data-guest-keep-offer="done"]').waitFor({ timeout: 20000 });
      assert.equal(srv.state.saved.length, 2);
      // The step is sent when the card says done; the page is reloaded only after it arrived, so a slow machine does not cut the request in the middle.
      for (let i = 0; i < 100 && !srv.events.some(e => e.includes("kept_items_attached")); i++) await page.waitForTimeout(100);
      await page.reload(); await page.locator(".sod29-header-workspace:visible").first().click({ timeout: 30000 }); await page.locator('[data-personal-area][data-signed-in="true"]').waitFor({ timeout: 30000 });
      await page.locator('[data-saved-strip="account"]').waitFor({ timeout: 20000 });
      const order = await page.evaluate(() => { const y = q => document.querySelector(q)?.getBoundingClientRect().top; return [y(".pa29-treasure"), y('[data-saved-strip="account"]'), y('[data-pa29-group="research"]'), y('[data-pa29-group="settings"]')]; });
      assert.ok(order.every((v, i) => Number.isFinite(v) && (!i || v > order[i - 1])), `research first, account last: ${order}`);
      assert.deepEqual(await inside('[data-saved-strip="account"]'), []);
      await page.waitForTimeout(500); await shot("4-personal");

      // Measurement: the steps are there, and nothing personal is.
      const log = srv.events.join("\n");
      for (const step of ["soft_offer_shown", "soft_offer_accepted", "soft_offer_later", "signin_started", "signin_completed", "kept_items_attached"]) assert.ok(log.includes(step), `measured: ${step}`);
      const soft = srv.events.filter(e => /soft_offer|signin_|kept_items/.test(e)).join("\n");
      assert.doesNotMatch(soft, /אור|\\u05d0|example\.invalid|פלישת|focus=/, "no expression, title, address or e-mail");
      assert.deepEqual(errors, []);
    } finally { await browser.close(); await fx.close(); }
  }))));

// The account's own library is read when the personal area opens, on any page: a member with saved items never reads "nothing saved" (072593a4).
test("the personal area opened from the Home shows what the account holds, and says empty only after it was read", { timeout: 120000 }, async () => {
  const srv = server(); let hold = true, release; const held = new Promise(done => { release = done; });
  srv.state = applyResearchOps(srv.state, [{ kind: "item_upsert", bucket: "library", entity: { id: "number:358", type: "number", ref: "358", title: "358", link: "/number/358", addedAt: 1 } },
    { kind: "collection_add", collection: { id: "c1", name: "אוסף לבדיקה", createdAt: 1 } }]);
  assert.equal(srv.state.saved.length, 1); assert.equal(srv.state.collections.length, 1);
  const fx = await startFixture({ supabase: async request => { if (hold && request.url.pathname.endsWith("/research_state_snapshot_v1")) await held; return srv.handle(request); } });
  const browser = await pw.chromium.launch({ ...(executablePath ? { executablePath } : {}), headless: true, args: fx.chromiumArgs, env: fx.browserEnv });
  try {
    const context = await browser.newContext({ ...PHONE, ignoreHTTPSErrors: true, locale: "he-IL" });
    const user = fx.auth.newUser("member@example.invalid", true, "fixture-password");
    const signed = await fx.auth.handle(new Request("https://linswmnnkjxvweumprav.supabase.co/auth/v1/token?grant_type=password", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: user.email, password: "fixture-password" }) }));
    await context.addInitScript(session => localStorage.setItem("sb-linswmnnkjxvweumprav-auth-token", JSON.stringify(session)), await signed.json());
    const page = await context.newPage();
    await page.goto(fx.origin + "/", { waitUntil: "domcontentloaded" });
    await page.locator(".sod29-header-workspace:visible").first().click({ timeout: 40000 });
    const panel = page.locator('[data-personal-area][data-signed-in="true"]'); await panel.waitFor({ timeout: 30000 });
    await panel.getByText("קורא את השמורים מהחשבון").first().waitFor({ timeout: 20000 });
    assert.doesNotMatch(await panel.innerText(), /עוד לא שמרת|אין עדיין פריטים שמורים/, "before the account answered nothing is called empty");
    hold = false; release();
    await panel.locator('[data-saved-strip="account"] [data-action-id="saved.open"]', { hasText: "358" }).waitFor({ timeout: 20000 });
    assert.match(await panel.innerText(), /שמור בחשבון/); assert.equal(srv.applies, 0, "opening the area only reads");
    // The opened list on a phone: the title has the whole line and its actions stand under it. It used to share one row with them and fell to one letter a line.
    await panel.locator('[data-action-id="saved.all"]').click();
    const row = panel.locator('[data-research-bucket="saved"] .sod29-workspace-follow-row').first(); await row.waitFor({ timeout: 15000 });
    const at = await row.evaluate(el => { const r = q => el.querySelector(q).getBoundingClientRect(), line = el.getBoundingClientRect(), title = r(".sod29-workspace-follow-open");
      return { share: title.width / line.width, under: [...el.querySelectorAll(".sod29-workspace-unfollow")].every(x => x.getBoundingClientRect().top >= title.bottom - 1), tall: [...el.querySelectorAll("button,select")].every(x => x.getBoundingClientRect().height >= 44), actions: el.querySelectorAll(".sod29-workspace-unfollow").length }; });
    assert.ok(at.share > 0.97 && at.under && at.tall && at.actions === 3, JSON.stringify(at));
  } finally { release(); await browser.close(); await fx.close(); }
});

// A second device changed the account while this one was open. The treasury is not lost and not called empty: one press joins what this device added to the
// account's newer version. Then the collection is renamed and removed, and its items stay (072593a4, packages 8, 10 and 12).
test("a member joins this device to the account's newer version by one press, then renames and removes a collection", { timeout: 120000 }, async () => {
  const srv = server(), seed = ref => ({ kind: "item_upsert", bucket: "library", entity: { id: `number:${ref}`, type: "number", ref: String(ref), title: String(ref), link: `/number/${ref}`, addedAt: 1 } });
  srv.strict = true; srv.state = applyResearchOps(srv.state, [seed(358)]);
  const fx = await startFixture({ supabase: request => srv.handle(request) });
  const browser = await pw.chromium.launch({ ...(executablePath ? { executablePath } : {}), headless: true, args: fx.chromiumArgs, env: fx.browserEnv });
  try {
    const context = await browser.newContext({ ...PHONE, ignoreHTTPSErrors: true, locale: "he-IL" }), user = fx.auth.newUser("member@example.invalid", true, "fixture-password");
    const signed = await fx.auth.handle(new Request("https://linswmnnkjxvweumprav.supabase.co/auth/v1/token?grant_type=password", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: user.email, password: "fixture-password" }) }));
    await context.addInitScript(session => localStorage.setItem("sb-linswmnnkjxvweumprav-auth-token", JSON.stringify(session)), await signed.json());
    const page = await context.newPage(); await page.goto(fx.origin + "/", { waitUntil: "domcontentloaded" });
    await page.locator(".sod29-header-workspace:visible").first().click({ timeout: 40000 });
    const panel = page.locator('[data-personal-area][data-signed-in="true"]'); await panel.waitFor({ timeout: 30000 });
    await panel.locator('[data-action-id="saved.all"]').click({ timeout: 20000 });
    const room = panel.locator('[data-research-bucket="collections"]'); await room.waitFor({ timeout: 15000 });
    srv.state = applyResearchOps(srv.state, [seed(1820)]); srv.revision += 1;
    await room.locator("input").first().fill("גאולה"); await room.getByRole("button", { name: "יצירת אוסף" }).click();
    const join = panel.locator('[data-save-action="resolve"]'); await join.waitFor({ timeout: 20000 });
    assert.match(await panel.innerText(), /המכשיר והחשבון אינם באותה גרסה/); assert.doesNotMatch(await panel.innerText(), /אין עדיין פריטים שמורים/);
    assert.ok((await join.boundingBox()).height >= 44);
    const lay = await join.evaluate(el => { const box = el.closest(".sod29-frame-state").getBoundingClientRect(), b = el.getBoundingClientRect(), words = el.previousElementSibling.getBoundingClientRect(); return { words: words.width / box.width, off: Math.abs((b.left + b.right - box.left - box.right) / 2) }; });
    assert.ok(lay.words > 0.7 && lay.off <= 2, `the words take the width and the button stands centred below them: ${JSON.stringify(lay)}`); if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/conflict.png` });
    await join.click();
    const made = room.locator("details").first(); await made.waitFor({ timeout: 20000 });
    await page.waitForFunction(() => document.querySelector("[data-research-sync]")?.dataset.researchSync === "synced", null, { timeout: 20000 });
    assert.deepEqual([srv.state.collections.map(c => c.name), srv.state.saved.map(s => s.id).sort()], [["גאולה"], ["number:1820", "number:358"]], "both devices' work is in the account");
    await made.locator("summary").click(); await made.getByRole("button", { name: "שינוי שם" }).click(); await made.locator("input").fill("אור הגאולה"); await made.getByRole("button", { name: "שמירת השם" }).click();
    await room.getByText("אור הגאולה").first().waitFor();
    await made.getByRole("button", { name: "מחיקה" }).click(); await made.getByRole("button", { name: "מחיקת האוסף" }).click();
    await room.locator("details").waitFor({ state: "detached" });
    await page.waitForFunction(() => document.querySelector("[data-research-sync]")?.dataset.researchSync === "synced", null, { timeout: 20000 });
    assert.deepEqual([srv.state.collections.length, srv.state.saved.length], [0, 2], "the collection is gone, its items are not");
  } finally { await browser.close(); await fx.close(); }
});
