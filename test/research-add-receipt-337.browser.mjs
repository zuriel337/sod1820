// "Added to the research" in a real Chromium, on the built public artifact and a synthetic account (foundation 14).
// A press waits for the server; only the server's receipt says the finding is in the research; a server that fails is named and the next press sends it again.
// Run `node scripts/build-public-reading-production.mjs` first.   node --test --test-concurrency=1 test/research-add-receipt-337.browser.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { startFixture } from "./helpers/authBrowserFixture.mjs";
import { METHODS } from "../src/lib/gematria.js";
import { applyResearchOps, emptyResearchState } from "../src/lib/research/researchSyncState.js";

const require = createRequire(import.meta.url);
let pw; for (const name of ["playwright", "@playwright/test"]) { try { pw = require(name); break; } catch { /* optional tooling */ } }
assert.ok(pw, "this acceptance requires the pinned browser; never skip.");
const executablePath = process.env.CHROMIUM_PATH || process.env.CHROMIUM_EXECUTABLE_PATH, SHOTS = process.env.RESEARCH_ADD_SHOTS || "";
const NUMBER = `/number/207?focus=${encodeURIComponent("אור")}&method=${encodeURIComponent("רגיל")}`;

// One synthetic account and a server that can fail, or hold its answer back.
async function member(name, viewport, walk, start = {}, role = "member") {
  let state = { ...emptyResearchState(), ...start }, revision = 0; const server = { applies: 0, fail: false, hold: ["cart"], release: null, cart: () => state.cart || [], saved: () => state.saved || [], pinned: () => state.pinned || [] }; const receipts = new Map();
  const snap = () => ({ ...state, revision });
  const supabase = async ({ url, body }) => {
    const p = url.pathname;
    if (p.endsWith("/fn_method_profile")) { const phrase = JSON.parse(body).p_phrase; return { body: METHODS.map(m => ({ method_key: m.key, display_label: m.label || m.key, computed_value: m.fn(phrase) })) }; }
    // The Hall's switch, open: an unread switch keeps the room closed for everyone.
    if (role === "admin" && p.endsWith("/site_flags")) return { body: [{ key: "lock_heichal", enabled: false, mode: null, message: null }] };
    if (p === "/rest/v1/users") return { body: { id: url.searchParams.get("id")?.slice(3), role, tier: "member" } };
    if (p.endsWith("/research_state_snapshot_v1")) return { body: snap() };
    if (p.endsWith("/research_state_apply_ops_v1")) {
      const q = JSON.parse(body); server.applies += 1;
      const adds = q.p_ops.filter(op => op.kind === "item_upsert").map(op => op.bucket);
      if (adds.some(bucket => server.hold.includes(bucket)) && !server.fail) await new Promise(done => { server.release = () => { server.release = null; done(); }; });
      if (adds.length && server.fail) return { status: 503, body: { message: "synthetic outage" } };
      if (!receipts.has(q.p_batch_id)) { state = applyResearchOps(state, q.p_ops); revision += 1; receipts.set(q.p_batch_id, revision); }
      return { body: { ok: true, batch_id: q.p_batch_id, applied_revision: receipts.get(q.p_batch_id), snapshot: snap() } };
    }
    return null;
  };
  const fx = await startFixture({ supabase });
  const browser = await pw.chromium.launch({ ...(executablePath ? { executablePath } : {}), headless: true, args: fx.chromiumArgs, env: fx.browserEnv });
  try {
    const context = await browser.newContext({ viewport, isMobile: name === "390", hasTouch: name === "390", deviceScaleFactor: SHOTS ? 2 : 1, ignoreHTTPSErrors: true, locale: "he-IL", serviceWorkers: "allow" });
    const user = fx.auth.newUser("member@example.invalid", true, "fixture-password");
    const signed = await (await fx.auth.handle(new Request("https://linswmnnkjxvweumprav.supabase.co/auth/v1/token?grant_type=password", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: user.email, password: "fixture-password" }) }))).json();
    await context.addInitScript(session => localStorage.setItem("sb-linswmnnkjxvweumprav-auth-token", JSON.stringify(session)), signed);
    if (process.env.RESEARCH_ADD_THEME) await context.addInitScript(theme => { localStorage.setItem("sod2029:theme-preset", theme); localStorage.setItem("sod2029:theme-preset-seeded", "1"); }, process.env.RESEARCH_ADD_THEME);
    const page = await context.newPage(), errors = []; page.on("pageerror", e => errors.push(String(e.message)));
    await walk({ page, fx, server, errors });
    assert.deepEqual(errors, []);
  } finally { await browser.close(); await fx.close(); }
}
const SIZES = [["390", { width: 390, height: 844 }], ["1440", { width: 1440, height: 900 }]];
const sentAgain = async (page, server) => { for (let i = 0; i < 100 && !server.release; i++) await page.waitForTimeout(100); assert.ok(server.release, "the waiting item was sent again"); };

for (const [name, viewport] of SIZES) test(`[${name}] a finding enters the research on the server's word`, { timeout: 120000 }, () => member(name, viewport, async ({ page, fx, server }) => {
  await page.goto(fx.origin + NUMBER);
  const row = page.locator(".research337").first(), add = row.getByRole("button", { name: /^(למחקר|במחקר)$/ }), says = row.locator("[data-research-add]");
  await add.waitFor({ timeout: 40000 });
  assert.equal(await says.count(), 0, "nothing is said before a press");
  const step = async s => { if (SHOTS) await row.screenshot({ path: `${SHOTS}/${name}-${s}.png` }); };

  server.fail = true; await add.click();
  await row.locator('[data-research-add="failed"]').waitFor({ timeout: 20000 }); await step("failed");
  assert.match(await says.innerText(), /השרת לא אישר/); assert.equal(await add.isEnabled(), true); assert.equal(server.cart().length, 0);

  server.fail = false; const before = server.applies; await add.click();
  await sentAgain(page, server);
  assert.equal(await says.innerText(), "ממתין לאישור מהשרת…"); assert.equal(await add.getAttribute("aria-pressed"), "false", "no mark before the answer"); await step("waiting"); server.release();
  await row.locator('[data-research-add="confirmed"]').waitFor({ timeout: 20000 }); await step("confirmed");
  assert.equal(await says.innerText(), "נוסף למחקר בחשבון ✓"); assert.equal(await add.innerText(), "במחקר"); assert.equal(await add.isDisabled(), true);
  assert.equal(server.cart().length, 1, "one item, once"); assert.ok(server.applies > before);
  const box = await says.boundingBox(); assert.ok(box.x >= 0 && box.x + box.width <= viewport.width, "the sentence fits the screen");
  await page.reload(); await add.waitFor({ timeout: 40000 }); await page.waitForFunction(() => /במחקר/.test(document.querySelector(".research337")?.innerText || ""), null, { timeout: 20000 });
  assert.equal(await says.count(), 0, "a return is quiet");
}));

const VERSE = { id: "verse:בראשית א א", type: "verse", ref: "בראשית א א", title: "בראשית א א", link: null, metadata: {} };
// The item window of the frame (here: a verse the person looked at, opened from the personal area). Two buttons, and each says only what the server answered about it.
const KINDS = { research: { list: "cart", off: /למחקר/, on: /✓ במחקר/, name: "הוספה למחקר" }, save: { list: "library", off: /＋ שמור/, on: /✓ שמור/, name: "שמירה" } };
const windowOf = page => {
  const button = kind => page.locator(`[data-inspect-action="${kind}"]`), failed = kind => page.locator(`[data-inspect-failed="${kind}"]`), said = kind => page.locator(`[data-inspect-said="${kind}"]`);
  const openRow = async () => { await page.locator('[data-research-bucket="history"] .sod29-workspace-follow-open', { hasText: VERSE.title }).first().click({ timeout: 40000 }); await button("save").waitFor({ timeout: 20000 }); };
  return { button, failed, said,
    marked: async (kind, on, why) => { assert.match(await button(kind).innerText(), KINDS[kind][on ? "on" : "off"], why); assert.equal(await button(kind).getAttribute("aria-pressed"), String(on), why); },
    becomes: (kind, on) => page.waitForFunction(([k, v]) => document.querySelector(`[data-inspect-action="${k}"]`)?.getAttribute("aria-pressed") === v, [kind, String(on)], { timeout: 20000 }),
    fromArea: async () => { await page.goto(page.fxOrigin + "/2029/me/research"); await openRow(); },
    // Closed and opened again from its row, without a reload: whatever the window itself remembered is gone.
    reopen: async () => { await page.keyboard.press("Escape"); await button("save").waitFor({ state: "detached", timeout: 10000 }); await openRow(); } };
};
const lists = { research: server => server.cart(), save: server => server.saved() };

for (const [name, viewport] of SIZES) for (const kind of ["research", "save"]) test(`[${name}] the item window, ${kind}: refused, closed and opened, sent again by one press, delayed, confirmed, reloaded`, { timeout: 120000 }, () => member(name, viewport, async ({ page, fx, server }) => {
  page.fxOrigin = fx.origin; page.setDefaultTimeout(20000); const w = windowOf(page), button = w.button(kind), step = async s => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}-${kind}-${s}.png` }); };
  server.hold = [KINDS[kind].list]; await w.fromArea(); await w.reopen();
  assert.equal(await w.said(kind).count() + await w.failed(kind).count(), 0, "nothing is said before a press");

  server.fail = true; await button.click(); await w.failed(kind).waitFor({ timeout: 20000 }); await page.waitForTimeout(300); await step("1-refused");
  assert.ok(await w.failed(kind).evaluate(el => { const b = el.getBoundingClientRect(), at = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return el.contains(at) || at?.contains(el); }), "the reason is in view, not under the bottom bar");
  await w.marked(kind, false, "no mark while the server refused"); assert.ok((await w.failed(kind).innerText()).startsWith(`${KINDS[kind].name}: `), "the message names the action that failed"); assert.equal(lists[kind](server).length, 0);
  // While the account cannot be read the area names the trouble instead of its lists, so the person comes back to the item after a reload.
  await w.fromArea(); await w.marked(kind, false, "a window opened again does not turn a refusal into success");
  assert.equal(await w.failed(kind).innerText(), `${KINDS[kind].name}: עוד לא אושר בחשבון. לחצו שוב כדי לשלוח.`); await step("2-reopened");

  server.fail = false; const before = server.applies; await button.click(); await sentAgain(page, server); assert.equal(server.applies, before + 1, "one press, one request");
  await w.marked(kind, false, "no mark while the answer is delayed"); assert.equal(await w.said(kind).innerText(), "ממתין לאישור מהשרת…"); await step("3-delayed");
  await button.click(); await button.click(); await w.reopen(); await w.marked(kind, false, "nor in a window opened meanwhile");
  server.release(); await w.becomes(kind, true); await step("4-confirmed"); assert.equal(await w.failed(kind).count(), 0);
  await w.button(kind).click(); await page.waitForTimeout(1200);
  assert.equal(server.applies, before + 1, "presses while it waited, and one after it was confirmed, sent nothing"); assert.equal(server.release, null);
  assert.deepEqual(lists[kind](server).map(row => [row.type, row.ref]), [[VERSE.type, VERSE.ref]], "one item, by its own type and reference");
  await w.fromArea(); await w.marked(kind, true, "after a reload"); await w.marked(kind === "save" ? "research" : "save", false, "the other list was not touched");
}, { history: [{ ...VERSE, t: 1 }] }));

for (const [name, viewport] of SIZES) test(`[${name}] the item window, both buttons at once: each waits, fails and is confirmed for itself`, { timeout: 120000 }, () => member(name, viewport, async ({ page, fx, server }) => {
  page.fxOrigin = fx.origin; page.setDefaultTimeout(20000); const w = windowOf(page), step = async s => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}-both-${s}.png` }); };
  server.hold = ["cart", "library"]; await w.fromArea(); await w.button("save").click(); await sentAgain(page, server); await w.button("research").click();
  assert.equal(await w.said("save").innerText(), "שמירה: ממתין לאישור מהשרת…"); assert.equal(await w.said("research").innerText(), "הוספה למחקר: ממתין לאישור מהשרת…"); await step("1-waiting");
  server.release(); await w.becomes("save", true); await w.marked("research", false, "the save was confirmed, the research was not"); await sentAgain(page, server); await step("2-one-confirmed");
  server.fail = true; server.release(); await w.failed("research").waitFor({ timeout: 20000 }); await step("3-other-refused");
  await w.marked("save", true, "a refused research does not take the confirmed save back"); assert.equal(await w.failed("save").count(), 0); await w.marked("research", false, "refused");
  server.fail = false; server.hold = []; await w.button("research").click(); await w.becomes("research", true); await step("4-both");
  assert.deepEqual([server.cart().length, server.saved().length], [1, 1]);
}, { history: [{ ...VERSE, t: 1 }] }));

// The same two actions beside a finding on the number page, where the save is the shared save button.
for (const [name, viewport] of SIZES) test(`[${name}] a finding: after one action failed, the other one is sent by its own single press`, { timeout: 120000 }, () => member(name, viewport, async ({ page, fx, server }) => {
  await page.goto(fx.origin + NUMBER); const row = page.locator(".research337").first(), add = row.getByRole("button", { name: /^(למחקר|במחקר)$/ }), keep = row.locator("button").first();
  await add.waitFor({ timeout: 40000 }); server.hold = []; server.fail = true; await add.click(); await row.locator('[data-research-add="failed"]').waitFor({ timeout: 20000 });
  assert.equal(await add.getAttribute("aria-pressed"), "false");
  server.fail = false; await keep.click(); await row.locator('[data-research-add="confirmed"]').waitFor({ timeout: 20000 });
  for (let i = 0; i < 100 && !server.saved().length; i++) await page.waitForTimeout(100);
  assert.deepEqual([server.cart().length, server.saved().length], [1, 1], "one press each"); assert.equal(await add.getAttribute("aria-pressed"), "true"); if (SHOTS) await row.screenshot({ path: `${SHOTS}/${name}-finding.png` });
}));

// Journal 1db7b115, cases 2 and 4: one word in two methods is two findings in every list, and the same finding under points is the one already kept.
for (const [name, viewport] of SIZES) test(`[${name}] one word in two methods: each list marks, keeps and releases only the finding that was chosen`, { timeout: 120000 }, () => member(name, viewport, async ({ page, fx, server }) => {
  server.hold = []; page.setDefaultTimeout(30000);
  const at = async (number, word, method) => { await page.goto(`${fx.origin}/number/${number}?focus=${encodeURIComponent(word)}&method=${encodeURIComponent(method)}`);
    const row = page.locator(".research337").first(), add = row.getByRole("button", { name: /^(למחקר|במחקר)$/ }), pin = row.getByRole("button", { name: /^(הצמדה|מוצמד)$/ }); await add.waitFor({ timeout: 40000 });
    return { add, pin, says: async (research, pinned, why) => { await page.waitForFunction(([r, p]) => { const text = document.querySelector(".research337")?.innerText || ""; return /במחקר/.test(text) === r && /מוצמד/.test(text) === p; }, [research, pinned], { timeout: 20000 }).catch(() => assert.fail(why)); } }; };
  const server2 = async (cart, pinned) => { for (let i = 0; i < 100 && (server.cart().length !== cart || server.pinned().length !== pinned); i++) await page.waitForTimeout(100); assert.deepEqual([server.cart().length, server.pinned().length], [cart, pinned]); };
  const first = await at(358, "משיח", "רגיל"); await first.add.click(); await server2(1, 0); await first.pin.click(); await server2(1, 1); await first.says(true, true, "the first finding is marked");
  const kept = [server.cart()[0], server.pinned()[0]];
  const second = await at(352, "משיח", "אטבח_רבנו_חנאל"); await page.waitForTimeout(1500); await second.says(false, false, "the other method is not marked by the first");
  await second.add.click(); await server2(2, 1); await second.pin.click(); await server2(2, 2); await second.says(true, true, "now it is marked for itself");
  await second.pin.click(); await server2(2, 1); await second.says(true, false, "only its own pin was removed");
  assert.deepEqual([server.cart()[0], server.pinned()[0]].map(x => [x.type, x.ref, x.metadata.value]), kept.map(x => [x.type, x.ref, x.metadata.value]), "the first finding did not change");
  if (SHOTS) await page.locator(".research337").first().screenshot({ path: `${SHOTS}/${name}-two-methods.png` });
  const pointed = await at(358, "מָשִׁיחַ", "רגיל"); await pointed.says(true, true, "the same finding under points is the one that is kept"); await server2(2, 1);
}));

// The way back (journal de30039c, case 2): a finding saved to the account is opened from the personal area at its own expression AND its own method, after a reload,
// and the number page there marks that finding, and not the other method of the same word.
for (const [name, viewport] of SIZES) test(`[${name}] a saved finding opens from the personal area at its exact expression and method`, { timeout: 120000 }, () => member(name, viewport, async ({ page, fx, server }) => {
  server.hold = []; page.setDefaultTimeout(30000);
  const findings = [[358, "משיח", "רגיל"], [352, "משיח", "אטבח_רבנו_חנאל"]], at = (number, word, method) => `${fx.origin}/number/${number}?focus=${encodeURIComponent(word)}&method=${encodeURIComponent(method)}`;
  const row = page.locator(".research337").first(), saved = () => page.waitForFunction(() => document.querySelector(".research337 button")?.getAttribute("aria-pressed") === "true", null, { timeout: 20000 });
  for (const [index, finding] of findings.entries()) {
    await page.goto(at(...finding)); await row.waitFor({ timeout: 40000 }); await page.waitForTimeout(1200);
    assert.equal(await row.locator("button").first().getAttribute("aria-pressed"), "false", "the other method does not mark this one as saved");
    await row.locator("button").first().click(); await saved(); for (let i = 0; i < 100 && server.saved().length <= index; i++) await page.waitForTimeout(100);
    assert.equal(server.saved().length, index + 1);
  }
  for (const [number, word, method] of findings) {
    await page.goto(fx.origin + "/2029/me/research"); const open = page.locator('[data-research-bucket="saved"] .sod29-workspace-follow-open'); await open.first().waitFor({ timeout: 40000 }); assert.equal(await open.count(), 2, "two findings, two rows");
    const index = server.saved().findIndex(x => x.metadata.value === number); await open.nth(index).click();
    await page.waitForURL(url => url.pathname === `/number/${number}`, { timeout: 20000 }); const url = new URL(page.url());
    assert.deepEqual([url.searchParams.get("focus"), url.searchParams.get("method")], [word, method], "the address names the expression and the method");
    await row.waitFor({ timeout: 40000 }); await saved(); assert.match(await page.locator("main").first().innerText(), new RegExp(word)); if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}-return-${number}.png` });
  }
}));

// The Hall's own button (foundation 14). The Hall's workspace is an administrator's, so the synthetic account is one.
for (const [name, viewport] of SIZES) test(`[${name}] the Hall: the anchor enters the research on the server's word`, { timeout: 120000 }, () => member(name, viewport, async ({ page, fx, server }) => {
  page.setDefaultTimeout(30000);
  await page.goto(fx.origin + "/heichal?workspace=research"); // the Hall's research room; the bare address shows its gates
  const field = page.getByLabel("נושא למחקר בהיכל");
  await field.waitFor({ timeout: 40000 }); await field.fill("207"); await page.getByRole("button", { name: "קבע עוגן מחקר" }).click();
  const add = page.getByRole("button", { name: /^(＋ הוסף למחקר|במחקר)$/ }).first(), says = page.locator("[data-research-add]");
  await add.waitFor(); assert.equal(await says.count(), 0, "nothing is said before a press");
  const step = async s => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}-hall-${s}.png` }); };

  server.fail = true; await add.click(); await page.locator('[data-research-add="failed"]').waitFor({ timeout: 20000 }); await step("failed");
  assert.match(await says.innerText(), /השרת לא אישר/); assert.equal(await add.isEnabled(), true); assert.equal(await add.getAttribute("aria-pressed"), "false"); assert.equal(server.cart().length, 0);
  server.fail = false; await add.click(); await sentAgain(page, server);
  assert.equal(await says.innerText(), "ממתין לאישור מהשרת…"); assert.equal(await add.getAttribute("aria-pressed"), "false", "no mark before the answer"); await step("waiting"); server.release();
  await page.locator('[data-research-add="confirmed"]').waitFor({ timeout: 20000 }); await step("confirmed");
  assert.equal(await says.innerText(), "נוסף למחקר בחשבון ✓"); assert.equal(await add.innerText(), "במחקר"); assert.equal(await add.isDisabled(), true);
  assert.deepEqual(server.cart().map(row => [row.type, row.id]), [["number", "number:207"]], "one item, once, by its own identity");
  const box = await says.boundingBox(); assert.ok(box.x >= 0 && box.x + box.width <= viewport.width, "the sentence fits the screen");
  await page.reload(); await add.waitFor({ timeout: 40000 }); await page.waitForFunction(() => document.querySelector('[aria-pressed="true"]')?.textContent === "במחקר", null, { timeout: 20000 });
  assert.equal(await says.count(), 0, "a return is quiet");
}, {}, "admin"));
