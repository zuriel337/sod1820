// Package 8 in a real Chromium against the BUILT public-reading artifact (real service worker, real Supabase client, the fixture's in-memory Auth and a
// compare-and-set research RPC). Nothing leaves the machine and nothing is written to production. For a phone (night, parchment) and a desktop (day):
//   guest keeps a post -> the sign-in panel says it waits here -> sign-in returns to the same address and selection -> ONE question -> "yes" -> the server holds one copy;
//   a reload and a second sign-in ask nothing and add nothing; another account on the same browser sees nothing; the page under the question does not move.
// Run `node scripts/build-public-reading-production.mjs` first.   node --test --test-concurrency=1 test/guest-keep-337.browser.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { startFixture } from "./helpers/authBrowserFixture.mjs";
import { siteAction } from "../scripts/lib/pageActions2029.mjs";
import { applyResearchOps, emptyResearchState } from "../src/lib/research/researchSyncState.js";
import { METHODS } from "../src/lib/gematria.js";

const require = createRequire(import.meta.url);
let pw; for (const name of ["playwright", "@playwright/test"]) { try { pw = require(name); break; } catch { /* optional tooling */ } }
assert.ok(pw, "the guest-keep acceptance requires the pinned browser; never skip.");
const executablePath = process.env.CHROMIUM_PATH || process.env.CHROMIUM_EXECUTABLE_PATH;
const SHOTS = process.env.GUEST_KEEP_SHOTS || "";
const SLUG = "mah-kore-wild-animals-hyena-jackals-boar", PATH = `/post/${SLUG}?from=stream#sod29-reading`;
const TITLE = "פלישת חיות הבר: צבוע במודיעין, תנים בתל אביב וחזיר בר בחיפה";
const ROW = { id: 5144, wp_id: null, slug: SLUG, source: "ai", link: null, title: TITLE, excerpt: "פוסט לבדיקה", author: "SOD1820", date: "2026-11-16T20:00:00+00:00",
  modified: "2026-11-16T20:05:00+00:00", tags: ["מה קורה"], categories: ["רמזים"], image_url: null, content: Array.from({ length: 6 }, (_, i) => `<p>פסקה ${i + 1}: מה קורה כשהחיות מגיעות אל העיר, צעד אחר צעד, עד התמונה המלאה.</p>`).join("\n") };
const GUEST_RECORD = "sod_research_v2:guest:localonly";
const OTHER = { key: "אתבש", value: METHODS.find(m => m.key === "אתבש").fn("משיח") };

// One research state per account; the account is read from the bearer token the page really sends.
function researchServer() {
  const s = { accounts: new Map(), applies: 0 };
  const account = headers => {
    const token = String(headers?.authorization || "").replace(/^Bearer /, "");
    let sub = "anon"; try { sub = JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString()).sub || "anon"; } catch { /* anon */ }
    if (!s.accounts.has(sub)) s.accounts.set(sub, { state: emptyResearchState(), revision: 0, receipts: new Map() });
    return s.accounts.get(sub);
  };
  s.handle = async ({ url, body, req, headers }) => {
    if (url.pathname === "/rest/v1/users") return { body: { id: url.searchParams.get("id")?.slice(3), role: "member", tier: "member" } };
    if (url.pathname === "/rest/v1/posts" && /slug|wp_id|id=/.test(url.search) && !/order=|limit=(?:[2-9]|\d\d)/.test(url.search)) return { body: [ROW] };
    if (url.pathname.endsWith("/fn_method_profile")) { const phrase = JSON.parse(body).p_phrase; return { body: METHODS.map(m => ({ method_key: m.key, display_label: m.label || m.key, computed_value: m.fn(phrase) })) }; }
    const own = () => account(headers || req?.headers), snap = a => ({ ...a.state, revision: a.revision });
    if (url.pathname.endsWith("/research_state_snapshot_v1")) return { body: snap(own()) };
    if (url.pathname.endsWith("/research_state_apply_ops_v1")) {
      const q = JSON.parse(body), a = own(); s.applies += 1;
      if (!a.receipts.has(q.p_batch_id)) { a.state = applyResearchOps(a.state, q.p_ops); a.revision += 1; a.receipts.set(q.p_batch_id, a.revision); }
      return { body: { ok: true, batch_id: q.p_batch_id, applied_revision: a.receipts.get(q.p_batch_id), snapshot: snap(a) } };
    }
    return null;
  };
  s.saved = id => (s.accounts.get(id)?.state.saved || []).map(x => x.type + ":" + x.ref);
  s.values = id => (s.accounts.get(id)?.state.saved || []).map(x => x.metadata?.value).sort((a, b) => a - b);
  return s;
}

const saveButton = page => page.locator(".post-action-bar [data-save-action=save]");
const question = page => page.locator("[data-guest-keep-offer]");
async function signIn(page, fx, email, scope = page) {
  await scope.getByRole("textbox", { name: "כתובת מייל" }).fill(email);
  const sent = page.waitForResponse(r => new URL(r.url()).pathname === "/auth/v1/otp" && r.status() === 200);
  await scope.getByRole("button", { name: "שלחו לי קוד כניסה" }).click(); await sent;
  await scope.getByRole("textbox", { name: "קוד כניסה מהמייל" }).fill(fx.auth.lastCode(email));
  await scope.getByRole("button", { name: /כניסה לחשבון/ }).click();
}
const signedInAs = (page, id) => page.waitForFunction(want => Object.keys(localStorage).some(k => { try { return JSON.parse(localStorage.getItem(k))?.user?.id === want; } catch { return false; } }), id, { timeout: 30000 });

const PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 };
for (const [name, theme, profile] of [["390", "dark", PHONE], ["390-parchment", "parchment", PHONE], ["1440", "light", { viewport: { width: 1440, height: 900 } }]]) {
  test(`[${name}] keep as a guest, sign in, one question, one copy, and nothing for another account`, { timeout: 180000 }, async () => {
    const srv = researchServer(), fx = await startFixture({ supabase: srv.handle });
    const browser = await pw.chromium.launch({ ...(executablePath ? { executablePath } : {}), headless: true, args: fx.chromiumArgs, env: fx.browserEnv });
    try {
      const context = await browser.newContext({ ...profile, ignoreHTTPSErrors: true, locale: "he-IL", serviceWorkers: "allow" });
      await context.addInitScript(`try{localStorage.setItem("sod2029:theme-preset","${theme}");localStorage.setItem("sod2029:theme-preset-seeded","1")}catch(e){}`);
      const page = await context.newPage(), errors = []; page.on("pageerror", e => errors.push(String(e.message)));
      const shot = async step => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}-${step}.png` }); };
      const first = fx.auth.newUser("first@example.invalid", true), second = fx.auth.newUser("second@example.invalid", true);
      await page.goto(fx.origin + PATH); await saveButton(page).waitFor({ timeout: 30000 });

      // The first item is only kept: no sign-in opens and nothing is asked (ZURIEL 204f0209). The guest's own second click on it opens the entry.
      await saveButton(page).click(); await page.locator('.post-action-bar [data-guest-kept="true"]').waitFor({ timeout: 15000 }); await page.waitForTimeout(900);
      const panel = page.locator('[data-workspace-section="account"]');
      assert.equal(await panel.count(), 0, "the first item opens no sign-in"); assert.equal(await page.locator("[data-soft-offer]").count(), 0, "and brings no offer");
      await shot("0-first-kept");
      await saveButton(page).click(); await panel.waitFor({ timeout: 15000 });
      await page.locator('[data-guest-kept-count="1"]').waitFor({ timeout: 15000 });
      await shot("1-guest-panel");
      assert.equal(await saveButton(page).getAttribute("data-guest-kept"), "true");
      assert.match(await saveButton(page).getAttribute("aria-label"), /במכשיר בלבד/, "the button never claims an account save");
      assert.equal(srv.applies, 0, "a guest's click sends nothing");
      const kept = await page.evaluate(k => JSON.parse(localStorage.getItem(k)).items.length, GUEST_RECORD); assert.equal(kept, 1);

      const before = page.url();
      await signIn(page, fx, "first@example.invalid", panel); await signedInAs(page, first.id);
      await question(page).waitFor({ timeout: 30000 });
      assert.equal(new URL(page.url()).pathname + new URL(page.url()).search + new URL(page.url()).hash, new URL(before).pathname + new URL(before).search + new URL(before).hash, "back at the same address and selection");
      assert.equal(await question(page).count(), 1, "one question");
      assert.match(await question(page).innerText(), new RegExp(TITLE.slice(0, 16)));
      assert.equal(srv.applies, 0, "signing in alone moves nothing");
      await shot("2-question");
      const box = await question(page).boundingBox(), size = page.viewportSize();
      assert.ok(box.x >= 0 && box.x + box.width <= size.width + 1 && box.y >= 0 && box.y + box.height <= size.height, "the whole question is on the screen");
      assert.deepEqual(await question(page).evaluate(el => { const b = el.getBoundingClientRect(); return [...el.querySelectorAll("p,li,button")].filter(x => { const r = x.getBoundingClientRect(); return r.left < b.left - 1 || r.right > b.right + 1; }).map(x => x.tagName); }), [], "no word runs out of the question");
      assert.equal(await question(page).evaluate(el => getComputedStyle(el).position), "fixed", "it covers no layout, so the page under it does not move");

      await question(page).locator('[data-guest-keep="attach"]').click();
      await page.locator('[data-guest-keep-offer="done"]').waitFor({ timeout: 20000 });
      await shot("3-done");
      assert.equal(srv.saved(first.id).length, 1); const applies = srv.applies;
      assert.equal(await page.evaluate(k => localStorage.getItem(k), GUEST_RECORD), null, "the guest record is empty");

      await page.reload(); await saveButton(page).waitFor({ timeout: 30000 }); await page.waitForTimeout(1500);
      assert.equal(await question(page).count(), 0, "answered once, never asked again"); assert.equal(srv.applies, applies); assert.equal(srv.saved(first.id).length, 1);
      assert.equal(await saveButton(page).getAttribute("aria-pressed"), "true", "and the post shows as saved");

      // Another account on the same browser, after a real sign-out.
      await page.goto(fx.origin + "/login?returnTo=" + encodeURIComponent(PATH)); await page.locator('[data-auth-state="signed-in"]').waitFor({ timeout: 20000 });
      await siteAction(page, "account.leave").click(); await page.locator('[data-auth-state="guest"]').waitFor({ timeout: 20000 });
      await signIn(page, fx, "second@example.invalid"); await signedInAs(page, second.id);
      await page.waitForURL(u => u.pathname === `/post/${SLUG}`, { timeout: 30000 }); await saveButton(page).waitFor({ timeout: 30000 }); await page.waitForTimeout(1500);
      assert.equal(await question(page).count(), 0); assert.equal(await saveButton(page).getAttribute("aria-pressed"), "false"); assert.deepEqual(srv.saved(second.id), []);

      // The first account on a second device.
      fx.auth.forgetSendTimes();
      const phone = await browser.newContext({ ...profile, ignoreHTTPSErrors: true, locale: "he-IL" }), other = await phone.newPage();
      await other.goto(fx.origin + "/login?returnTo=" + encodeURIComponent("/2029/me/research")); await signIn(other, fx, "first@example.invalid"); await signedInAs(other, first.id);
      await other.waitForURL(u => u.pathname === "/2029/me/research", { timeout: 30000 });
      await other.getByText(TITLE.slice(0, 20)).first().waitFor({ timeout: 30000 });
      if (SHOTS) await other.screenshot({ path: `${SHOTS}/${name}-4-second-device.png` });
      assert.deepEqual(errors, []);
    } finally { await browser.close(); await fx.close(); }
  });
}

// What a visitor does with real clicks: keeps a finding as a guest, enters an account and leaves it.
function steps(page, fx, users) {
  const finding = (number, method) => `/number/${number}?focus=${encodeURIComponent("משיח")}&method=${encodeURIComponent(method)}`, guestHolds = count => page.waitForFunction(([key, n]) => (JSON.parse(localStorage.getItem(key) || '{"items":[]}').items || []).length === n, [GUEST_RECORD, count]);
  const keep = async (number, method, count) => { await page.goto(fx.origin + finding(number, method)); const button = page.locator(".research337 button").first(); await button.waitFor(); await page.waitForTimeout(800); await button.click(); await guestHolds(count); };
  const enter = async who => { fx.auth.forgetSendTimes(); await page.goto(fx.origin + "/login?returnTo=" + encodeURIComponent(PATH)); await signIn(page, fx, `${who}@example.invalid`); await signedInAs(page, users[who].id); await page.waitForURL(u => u.pathname === `/post/${SLUG}`); await saveButton(page).waitFor(); };
  const leave = async () => { await page.goto(fx.origin + "/login?returnTo=" + encodeURIComponent(PATH)); await page.locator('[data-auth-state="signed-in"]').waitFor(); await siteAction(page, "account.leave").click(); await page.locator('[data-auth-state="guest"]').waitFor(); };
  // "Not now", from a person who leaves the moment the question is gone: at that very moment the answer is already written on the device.
  const later = async () => {
    await page.evaluate(([key, sel]) => {
      const holds = () => (JSON.parse(localStorage.getItem(key) || '{"items":[]}').items || []).filter(row => !row.declined && row.asked).length;
      window.__openWhenGone = null; new MutationObserver((_, seen) => { if (!document.querySelector(sel)) { window.__openWhenGone = holds(); seen.disconnect(); } }).observe(document.body, { childList: true, subtree: true });
    }, [GUEST_RECORD, "[data-guest-keep-offer]"]);
    await question(page).locator('[data-guest-keep="later"]').click(); await question(page).waitFor({ state: "detached" });
    assert.equal(await page.evaluate(() => window.__openWhenGone), 0, "the answer is on the device before the question leaves the screen");
  };
  return { keep, enter, leave, guestHolds, later };
}

// Journal de30039c, case 1, exactly as it was found: a guest keeps 358 and account A says "not now"; a guest keeps the same word in another method, 352;
// A says yes to the one item on the screen. Only 352 enters the account. 358 waits for A in the personal area, and another account sees neither.
for (const [name, theme, profile] of [["390", "dark", PHONE], ["1440", "light", { viewport: { width: 1440, height: 900 } }]]) test(`[${name}] "yes" adds only the finding on the screen; one declined before waits for an explicit return`, { timeout: 180000 }, async () => {
  const srv = researchServer(), fx = await startFixture({ supabase: srv.handle }), browser = await pw.chromium.launch({ ...(executablePath ? { executablePath } : {}), headless: true, args: fx.chromiumArgs, env: fx.browserEnv });
  try {
    const context = await browser.newContext({ ...profile, ignoreHTTPSErrors: true, locale: "he-IL", serviceWorkers: "allow" }); await context.addInitScript(`try{localStorage.setItem("sod2029:theme-preset","${theme}");localStorage.setItem("sod2029:theme-preset-seeded","1")}catch(e){}`);
    const page = await context.newPage(), errors = []; page.on("pageerror", e => errors.push(String(e.message))); page.setDefaultTimeout(30000);
    const users = { first: fx.auth.newUser("first@example.invalid", true), second: fx.auth.newUser("second@example.invalid", true) }, shot = async step => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}-exact-${step}.png` }); };
    const { keep, enter, leave, guestHolds, later } = steps(page, fx, users);

    await keep(358, "רגיל", 1); await enter("first"); await question(page).waitFor(); await later();
    await leave(); await keep(352, "אטבח_רבנו_חנאל", 2); await enter("first"); await question(page).waitFor(); await shot("1-question");
    assert.deepEqual(await question(page).locator("li").allInnerTexts(), ["משיח · אטב״ח = 352"], "one item is asked about, by its word, method and value"); assert.equal(srv.applies, 0);
    await question(page).locator('[data-guest-keep="attach"]').click(); await page.locator('[data-guest-keep-offer="done"]').waitFor();
    assert.deepEqual(srv.values(users.first.id), [352], "only what was on the screen is in the account"); await guestHolds(1);
    await leave(); await enter("second"); await page.waitForTimeout(1500); assert.equal(await question(page).count(), 0); assert.deepEqual(srv.values(users.second.id), []);
    await page.goto(fx.origin + "/2029/me/research"); await page.locator('[data-research-bucket="saved"]').waitFor(); await page.waitForTimeout(1000); assert.equal(await question(page).count(), 0, "nor in the other account's personal area");
    await leave(); await enter("first"); await page.waitForTimeout(1500); assert.equal(await question(page).count(), 0, "the declined one is not asked about again");
    await page.goto(fx.origin + "/2029/me/research"); await question(page).waitFor(); assert.deepEqual(await question(page).locator("li").allInnerTexts(), ["משיח · רגיל = 358"]); await shot("2-waiting");
    await question(page).locator('[data-guest-keep="attach"]').click(); await page.locator('[data-guest-keep-offer="done"]').waitFor();
    assert.deepEqual(srv.values(users.first.id), [352, 358], "an explicit return adds it"); assert.equal(await page.evaluate(k => localStorage.getItem(k), GUEST_RECORD), null); assert.deepEqual(errors, []);
  } finally { await browser.close(); await fx.close(); }
});

// Journal 59fbb37a, case 1: everything a yes would add can be read before the yes, the fourth item and on with its method and value, and exactly that is added.
// Case 2: two windows of one account; one says "not now", and the old question in the other adds nothing and says so.
for (const [name, theme, profile] of [["390", "dark", PHONE], ["1440", "light", { viewport: { width: 1440, height: 900 } }]]) test(`[${name}] a yes adds what can be read, all of it and only it, and an answer in one window ends the question in the other`, { timeout: 180000 }, async () => {
  const srv = researchServer(), fx = await startFixture({ supabase: srv.handle }), browser = await pw.chromium.launch({ ...(executablePath ? { executablePath } : {}), headless: true, args: fx.chromiumArgs, env: fx.browserEnv });
  try {
    const context = await browser.newContext({ ...profile, ignoreHTTPSErrors: true, locale: "he-IL", serviceWorkers: "allow" }); await context.addInitScript(`try{localStorage.setItem("sod2029:theme-preset","${theme}");localStorage.setItem("sod2029:theme-preset-seeded","1")}catch(e){}`);
    const page = await context.newPage(), errors = []; page.on("pageerror", e => errors.push(String(e.message))); page.setDefaultTimeout(30000);
    const users = { first: fx.auth.newUser("first@example.invalid", true), second: fx.auth.newUser("second@example.invalid", true) }, shot = async (step, at = page) => { if (SHOTS) await at.screenshot({ path: `${SHOTS}/${name}-all-${step}.png` }); };
    const { keep, enter, leave, guestHolds } = steps(page, fx, users), lines = at => question(at).locator("li").allInnerTexts();
    // Every line is inside the question and no word of it is cut; a long list is reached by scrolling inside it, and the floating question itself stays on the screen.
    const readable = () => question(page).evaluate(el => {
      const list = el.querySelector("ul"), box = el.getBoundingClientRect(), bad = [];
      if (box.left < 0 || box.right > innerWidth + 1 || (getComputedStyle(el).position === "fixed" && (box.top < 0 || box.bottom > innerHeight))) bad.push("the question leaves the screen");
      for (const li of list.children) { li.scrollIntoView({ block: "nearest" }); const a = li.getBoundingClientRect(), b = list.getBoundingClientRect(); if (li.scrollWidth > li.clientWidth + 1 || a.top < b.top - 1 || a.bottom > b.bottom + 1 || a.left < b.left - 1 || a.right > b.right + 1) bad.push(li.textContent); }
      list.scrollTop = 0; return bad;
    });

    await page.goto(fx.origin + PATH); await saveButton(page).waitFor(); await saveButton(page).click(); await guestHolds(1);
    await keep(358, "רגיל", 2); await keep(OTHER.value, OTHER.key, 3); await keep(352, "אטבח_רבנו_חנאל", 4);
    await enter("first"); await question(page).waitFor();
    const read = await lines(page); assert.equal(read.length, 4, "all four are named"); assert.ok(!read.some(text => /ועוד/.test(text)), "nothing is only counted");
    assert.equal(read[0], TITLE); assert.equal(read[1], "משיח · רגיל = 358"); assert.match(read[2], new RegExp(` = ${OTHER.value}$`)); assert.equal(read[3], "משיח · אטב״ח = 352", "the fourth by its method and value too");
    assert.deepEqual(await readable(), []); assert.doesNotMatch(await question(page).innerText(), /גוללים/); assert.equal(srv.applies, 0); await shot("1-four");
    await question(page).locator('[data-guest-keep="attach"]').click(); await page.locator('[data-guest-keep-offer="done"]').waitFor();
    assert.equal(srv.saved(users.first.id).length, 4, "as many as were read"); assert.deepEqual(srv.values(users.first.id).filter(Boolean), [352, 358, OTHER.value].sort((a, b) => a - b), "and the same ones");

    // A long list with long names, for the other account.
    await leave(); await keep(358, "רגיל", 1);
    await page.evaluate(([key, title]) => { const record = JSON.parse(localStorage.getItem(key)), [row] = record.items;
      record.items = [...Array.from({ length: 11 }, (_, i) => ({ bucket: "library", entity: { id: `post:${7001 + i}`, type: "post", ref: String(7001 + i), title: i < 2 ? "אותה כותרת" : `${title} · ${title} · ${i}` } })), row]; localStorage.setItem(key, JSON.stringify(record)); }, [GUEST_RECORD, TITLE]);
    await enter("second"); await question(page).waitFor(); const long = await lines(page);
    assert.equal(long.length, 12); assert.equal(new Set(long).size, 12, "two items with one title are told apart"); assert.equal(long[11], "משיח · רגיל = 358"); assert.deepEqual(await readable(), []); assert.match(await question(page).innerText(), /גוללים ברשימה כדי לראות את כל 12 הפריטים/, "and the question says that there is more to read"); await shot("2-long");

    // Another window of the same account answers "not now" while the question still stands here.
    const other = await context.newPage(); other.on("pageerror", e => errors.push(String(e.message))); await other.goto(fx.origin + PATH); await question(other).waitFor();
    await question(other).locator('[data-guest-keep="later"]').click(); await question(other).waitFor({ state: "detached" });
    const applies = srv.applies; await question(page).locator('[data-guest-keep="attach"]').click(); await page.locator('[data-guest-keep-offer="answered"]').waitFor();
    assert.match(await question(page).innerText(), /שום דבר לא צורף/); await shot("3-answered"); await page.waitForTimeout(800);
    assert.equal(srv.applies, applies, "nothing was sent"); assert.deepEqual(srv.saved(users.second.id), []);
    // The explicit return is still there.
    await question(page).getByRole("link").click(); await page.waitForURL(u => u.pathname === "/2029/me/research"); await page.locator('[data-guest-keep-offer="ask"]').waitFor(); assert.equal((await lines(page)).length, 12); assert.deepEqual(await readable(), []); await shot("4-area");
    // Here the question is a part of the page: it is scrolled to, away from the fixed bars, as a reader does.
    await question(page).locator('[data-guest-keep="attach"]').evaluate(el => el.scrollIntoView({ block: "center" })); await question(page).locator('[data-guest-keep="attach"]').click(); await page.locator('[data-guest-keep-offer="done"]').waitFor(); assert.equal(srv.saved(users.second.id).length, 12); assert.deepEqual(errors, []);
  } finally { await browser.close(); await fx.close(); }
});
