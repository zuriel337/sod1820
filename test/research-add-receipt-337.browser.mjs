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

for (const [name, viewport] of [["390", { width: 390, height: 844 }], ["1440", { width: 1440, height: 900 }]]) test(`[${name}] a finding enters the research on the server's word`, { timeout: 120000 }, async () => {
  let state = emptyResearchState(), revision = 0, applies = 0, fail = false, release = null; const receipts = new Map();
  const snap = () => ({ ...state, revision });
  const supabase = async ({ url, body }) => {
    const p = url.pathname;
    if (p.endsWith("/fn_method_profile")) { const phrase = JSON.parse(body).p_phrase; return { body: METHODS.map(m => ({ method_key: m.key, display_label: m.label || m.key, computed_value: m.fn(phrase) })) }; }
    if (p === "/rest/v1/users") return { body: { id: url.searchParams.get("id")?.slice(3), role: "member", tier: "member" } };
    if (p.endsWith("/research_state_snapshot_v1")) return { body: snap() };
    if (p.endsWith("/research_state_apply_ops_v1")) {
      const q = JSON.parse(body); applies += 1;
      const cart = JSON.stringify(q.p_ops).includes('"cart"');
      if (cart && fail) return { status: 503, body: { message: "synthetic outage" } };
      if (cart) await new Promise(done => { release = done; });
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
    const page = await context.newPage(), errors = []; page.on("pageerror", e => errors.push(String(e.message)));
    await page.goto(fx.origin + NUMBER);
    const row = page.locator(".research337").first(), add = row.getByRole("button", { name: /^(למחקר|במחקר)$/ }), says = row.locator("[data-research-add]");
    await add.waitFor({ timeout: 40000 });
    assert.equal(await says.count(), 0, "nothing is said before a press");
    const step = async s => { if (SHOTS) await row.screenshot({ path: `${SHOTS}/${name}-${s}.png` }); };

    fail = true; await add.click();
    await row.locator('[data-research-add="failed"]').waitFor({ timeout: 20000 }); await step("failed");
    assert.match(await says.innerText(), /השרת לא אישר/); assert.equal(await add.isEnabled(), true); assert.equal((state.cart || []).length, 0);

    fail = false; const before = applies; await add.click();
    await assert.doesNotReject(async () => { for (let i = 0; i < 100 && !release; i++) await page.waitForTimeout(100); assert.ok(release, "the waiting item was sent again"); });
    assert.equal(await says.innerText(), "ממתין לאישור מהשרת…"); await step("waiting"); release();
    await row.locator('[data-research-add="confirmed"]').waitFor({ timeout: 20000 }); await step("confirmed");
    assert.equal(await says.innerText(), "נוסף למחקר בחשבון ✓"); assert.equal(await add.innerText(), "במחקר"); assert.equal(await add.isDisabled(), true);
    assert.equal(state.cart.length, 1, "one item, once"); assert.ok(applies > before);
    const box = await says.boundingBox(); assert.ok(box.x >= 0 && box.x + box.width <= viewport.width, "the sentence fits the screen");
    await page.reload(); await add.waitFor({ timeout: 40000 }); await page.waitForFunction(() => /במחקר/.test(document.querySelector(".research337")?.innerText || ""), null, { timeout: 20000 });
    assert.equal(await says.count(), 0, "a return is quiet"); assert.deepEqual(errors, []);
  } finally { await browser.close(); await fx.close(); }
});
