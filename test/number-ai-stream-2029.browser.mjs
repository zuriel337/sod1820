// The number reading on the screen while it is written (ZURIEL 25.12.2026), on the built site with the real client library.
// Run after the public build: node test/number-ai-stream-2029.browser.mjs   (synthetic data; no request leaves the machine; the stream is played by the test)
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
const PHRASES = ["משיח", "נחש", "חשן", "השמחה"], OPEN = ["lock_heichal", "lock_books", "lock_number", "lock_world", "lock_els", "lock_number_reading"];
const fixture = await startFixture({ supabase: async ({ url, body }) => {
  if (url.pathname.endsWith("/rpc/fn_method_profile")) return { body: METHODS.map((m) => ({ method_key: m.key, display_label: m.label || m.key, computed_value: m.fn(JSON.parse(body).p_phrase) })) };
  if (url.pathname.endsWith("/rpc/fn_number_lookup")) return { body: PHRASES.map((phrase) => ({ method: "רגיל", phrase, atomic_or_composite: "atomic", method_governed: true })) };
  if (url.pathname.endsWith("/site_flags")) return { body: OPEN.map((key) => ({ key, enabled: false, mode: null, message: null })) };
  if (url.pathname.endsWith("/gematria_words")) return { body: PHRASES.map((phrase, i) => ({ id: i + 1, phrase, ragil: 358, is_verified: true, is_published: true, lead_rank: i + 1 })) };
  return null;
} });
const browser = await playwright.chromium.launch({ headless: true, args: fixture.chromiumArgs, env: fixture.browserEnv, ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}) });
try {
  const context = await browser.newContext({ ignoreHTTPSErrors: true, locale: "he-IL", viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await context.addInitScript(() => {
    const real = window.fetch.bind(window);
    window.__asked = [];
    window.__shift = 0;
    new PerformanceObserver((list) => { for (const e of list.getEntries()) if (!e.hadRecentInput) window.__shift += e.value; }).observe({ type: "layout-shift", buffered: true });
    window.fetch = (input, init) => {
      const url = typeof input === "string" ? input : input.url || String(input);
      if (!url.includes("/functions/v1/ai-analyze")) return real(input, init);
      window.__asked.push(new Headers(init?.headers || input.headers).get("accept"));
      const encoder = new TextEncoder();
      const body = new ReadableStream({ start(controller) {
        window.__send = (event, data) => controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
        window.__close = () => controller.close();
      } });
      return Promise.resolve(new Response(body, { headers: { "content-type": "text/event-stream" } }));
    };
  });
  const page = await context.newPage();
  await page.goto(`${fixture.origin}/number/358`, { waitUntil: "domcontentloaded" });
  const header = page.locator(".rf-ai-header").first(); await header.waitFor({ timeout: 15000 });
  if (await header.getAttribute("aria-expanded") !== "true") await header.click();
  const card = page.locator(".sod29-number-ai-analysis").first();
  const status = async () => (await card.locator('p[role="status"]').first().innerText()).replace(/\s+/g, " ");
  const send = (event, data) => page.evaluate(([e, d]) => window.__send(e, d), [event, data]);
  const end = () => page.evaluate(() => window.__close());
  const press = async (name) => { const before = await page.evaluate(() => window.__asked.length);
    await card.getByRole("button", { name, exact: true }).click({ timeout: 8000 });
    await page.waitForFunction((n) => window.__asked.length > n, before, { timeout: 15000 }); };

  const shiftNow = () => page.evaluate(() => window.__shift);
  await page.waitForTimeout(2000);
  const atRest = await shiftNow();
  await press("ניתוח");
  assert.equal(await page.evaluate(() => window.__asked[0]), "text/event-stream");
  const stageAt = () => card.locator('.sod29-ai-wait-stations li[data-state="now"]').innerText();
  assert.equal(await stageAt(), "הניתוח בדרך");
  assert.equal(await card.locator(".sod29-ai-wait-orbit>b").innerText(), "358");
  assert.ok((await card.locator(".sod29-ai-wait-ring em").allInnerTexts()).includes("נחש"), "the expressions of the same value go round the number");
  await page.waitForTimeout(1500);
  if (process.env.SHOTS) await card.screenshot({ path: `${process.env.SHOTS}/1-waiting.png` });
  await send("text", { add: "משפט ראשון שנכתב." });
  await card.getByText("משפט ראשון שנכתב.").waitFor({ timeout: 5000 });
  assert.match(await status(), /^כותב את הניתוח · \d+ שניות$/);
  assert.equal(await stageAt(), "נכתב עכשיו");
  await page.waitForTimeout(1100);
  if (process.env.SHOTS) await card.screenshot({ path: `${process.env.SHOTS}/2-writing.png` });
  await page.waitForTimeout(700);
  await send("text", { add: "\nפסקה שנייה." });
  await card.getByText("פסקה שנייה.").waitFor({ state: "visible", timeout: 5000 });
  await send("done", { reading_contract: "number-ai-v1", reading_kind: "number", analysis: "משפט ראשון שנכתב.\nפסקה שנייה.", reading_quota: { tier: "anon", used: 1, limit: 3 } });
  await end();
  await card.getByRole("button", { name: "זווית אחרת" }).waitFor({ timeout: 5000 });
  assert.equal(await card.locator("section").count(), 1, "the finished reading takes the place of the partial text");
  assert.equal(await card.getByText("פסקה שנייה.").isVisible(), true, "what was being read does not fold away");
  assert.equal(await card.locator(".sod29-ai-wait").count(), 0, "the waiting stage leaves with the finished reading");
  console.log("PASS text appears while written and stays open when done");
  const writing = await shiftNow() - atRest;

  await press("זווית אחרת");
  await send("text", { add: "זווית חדשה." });
  await card.getByText("זווית חדשה.").waitFor({ timeout: 5000 });
  await send("done", { analysis: null, error: "truncated", reading_contract: "number-ai-v1" });
  await end();
  await card.getByText("הניתוח לא הושלם, ולכן לא נוצל ניתוח. אפשר לנסות שוב.").waitFor({ timeout: 5000 });
  assert.equal(await card.getByText("זווית חדשה.").count(), 0);
  assert.equal(await card.getByText("משפט ראשון שנכתב.").isVisible(), true, "a failed second angle keeps the first reading");
  console.log("PASS a failed second angle keeps the earlier reading");

  await press("ניתוח Gemini");
  await send("text", { add: "התחלה שלא הסתיימה." });
  await end();
  await card.getByText("אין תשובה כרגע. אפשר לנסות שוב.").waitFor({ timeout: 5000 });
  assert.equal(await card.getByText("התחלה שלא הסתיימה.").isVisible(), true, "what was already read stays beside the message");
  console.log("PASS a cut stream keeps what was shown and says it did not finish");
  console.log(JSON.stringify({ layoutShiftBeforePress: Number(atRest.toFixed(4)), layoutShiftWhileWritten: Number(writing.toFixed(4)) }));
  assert.ok(writing <= 0.1, "text that grows under the visitor's own request stays within the layout-shift ceiling");
} finally { await browser.close(); await fixture.close(); }
process.exit(0);
