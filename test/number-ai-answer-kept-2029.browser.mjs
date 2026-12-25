// A visitor who asks for the analysis in the first seconds of the number page, while the page is still reading its expressions (live finding, 25.12.2026):
// the request carries the complete facts, one request is sent, and the answer is shown.
// Run after the public build: node test/number-ai-answer-kept-2029.browser.mjs   (synthetic data; no request leaves the machine)
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
const root = process.env.FIXTURE_ROOT ? resolve(process.env.FIXTURE_ROOT) : resolve(import.meta.dirname, "..");
const load = (path) => import(pathToFileURL(resolve(root, path)).href);
const { startFixture } = await load("test/helpers/authBrowserFixture.mjs");
const { METHODS } = await load("src/lib/gematria.js");
const require = createRequire(import.meta.url);
let playwright; try { playwright = require("playwright"); } catch { playwright = createRequire("/")("playwright"); }
const sleep = (ms) => new Promise((next) => setTimeout(next, ms));
const LATE_MS = 4000, ANSWER_MS = 3500, PHRASES = ["משיח", "נחש", "חשן", "השמחה"], OPEN = ["lock_heichal", "lock_books", "lock_number", "lock_world", "lock_els", "lock_number_reading"];
const sent = [];
const fixture = await startFixture({ supabase: async ({ url, body }) => {
  if (url.pathname.endsWith("/rpc/fn_method_profile")) return { body: METHODS.map((m) => ({ method_key: m.key, display_label: m.label || m.key, computed_value: m.fn(JSON.parse(body).p_phrase) })) };
  if (url.pathname.endsWith("/rpc/fn_number_lookup")) { await sleep(LATE_MS); return { body: PHRASES.map((phrase) => ({ method: "רגיל", phrase, atomic_or_composite: "atomic", method_governed: true })) }; }
  if (url.pathname.endsWith("/site_flags")) return { body: OPEN.map((key) => ({ key, enabled: false, mode: null, message: null })) };
  if (url.pathname.endsWith("/gematria_words")) return { body: PHRASES.map((phrase, i) => ({ id: i + 1, phrase, ragil: 358, is_verified: true, is_published: true, lead_rank: i + 1 })) };
  if (url.pathname.endsWith("/ai-analyze")) { sent.push(JSON.parse(body).number_request); await sleep(ANSWER_MS);
    return { body: { reading_contract: "number-ai-v1", reading_kind: "number", analysis: "תשובת בדיקה.\nשורה שנייה.", reading_quota: { tier: "anon", used: 1, limit: 3 } } }; }
  return null;
} });
const browser = await playwright.chromium.launch({ headless: true, args: fixture.chromiumArgs, env: fixture.browserEnv, ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}) });
try {
  const context = await browser.newContext({ ignoreHTTPSErrors: true, locale: "he-IL", viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  await page.goto(`${fixture.origin}/number/358`, { waitUntil: "domcontentloaded" });
  const header = page.locator(".rf-ai-header").first(); await header.waitFor({ timeout: 15000 });
  if (await header.getAttribute("aria-expanded") !== "true") await header.click();
  const card = page.locator(".sod29-number-ai-analysis").first();
  await card.getByRole("button", { name: "ניתוח", exact: true }).click({ timeout: 8000 });
  await page.waitForTimeout(300);
  const stage = (await card.locator('p[role="status"]').first().innerText()).replace(/\s+/g, " ");
  const shown = await card.getByText("תשובת בדיקה.").waitFor({ timeout: LATE_MS + ANSWER_MS + 6000 }).then(() => true, () => false);
  console.log(JSON.stringify({ stage, shown, requests: sent.length, parallels: sent[0]?.parallels }));
  assert.match(stage, /\d+ שניות/, "the press shows a live stage with real seconds");
  assert.equal(sent.length, 1, "one press sends one request");
  assert.equal(shown, true, "the answer the visitor asked for is shown");
  assert.ok(sent[0].parallels.length > 0, "the request waited for the page's expressions");
  console.log("PASS an early press keeps its answer and sends the complete facts");
} finally { await browser.close(); await fixture.close(); }
process.exit(0);
