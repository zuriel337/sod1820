#!/usr/bin/env node
// 337, 8.12.2026 — READ-ONLY guest acceptance of ONE production release (no login, no write, no deliberate fault).
// Runs on a GitHub runner in a regular (headed) browser, like scripts/check-site-2029.mjs. Nothing is bypassed or spoofed.
//  1. served version: /sw.js "sourceSha" of each of the three domains equals EXPECTED_SHA
//  2. clickable gematria: expression and value controls exist and open the number window on the home page and a post (desktop + phone)
//  3. number page on a phone: window -> "open full page" -> back -> forward without the page-crash fallback text
import { createRequire } from "node:module";
import { access } from "node:fs/promises";
import assert from "node:assert/strict";

const EXPECTED = String(process.env.EXPECTED_SHA || "").toLowerCase();
assert.match(EXPECTED, /^[0-9a-f]{40}$/, "EXPECTED_SHA must be a full sha");
const HOSTS = ["https://sod1820.co.il", "https://www.sod1820.co.il", "https://sod1820.vercel.app"];
const MAIN = HOSTS[0];
const POST = "/post/elohim-mi-ele-dim5-20261202";
const CRASH = /משהו השתבש בטעינת הדף/;
const timeout = 45000;
const { chromium, devices } = createRequire(import.meta.url)("playwright");
const installed = "/opt/pw-browsers/chromium";
const executablePath = process.env.CHROMIUM_PATH || await access(installed).then(() => installed, () => undefined);
const browser = await chromium.launch({ executablePath, headless: process.env.SITE_CHECK_HEADED !== "1", timeout });
let failed = false;
const pass = (m) => console.log(`PASS ${m}`);
const fail = (m, e) => { failed = true; console.log(`FAIL ${m}${e ? ` (${String(e?.message || e).split("\n")[0].slice(0, 160)})` : ""}`); };
const note = (m) => console.log(`NOTE ${m}`);
const diag = async (page, label) => {
  try {
    const d = await page.evaluate(() => ({
      url: location.pathname,
      dialogs: document.querySelectorAll("[role=dialog],[aria-modal=true]").length,
      valueButtons: document.querySelectorAll("button.sod29-gematria-value").length,
      operands: document.querySelectorAll("[data-gem-operand]").length,
      first: (document.querySelector("button.sod29-gematria-value") || document.querySelector("[data-gem-operand]") || {}).outerHTML?.slice(0, 160) || null,
      crash: /משהו השתבש בטעינת הדף/.test(document.body.innerText),
      title: document.title.slice(0, 60),
      text: document.body.innerText.slice(0, 120).replace(/\s+/g, " "),
    }));
    note(`DIAG ${label} ${JSON.stringify(d)}`);
  } catch (e) { note(`DIAG ${label} unavailable (${String(e?.message || e).slice(0, 80)})`); }
};
const profiles = [
  ["desktop-1440", { viewport: { width: 1440, height: 900 } }],
  ["Pixel 7", devices["Pixel 7"]],
];

// A control rendered by the article-first static document may be clicked before the app hydrates; try again and report how many tries it took (never hide a late open).
const openWindow = async (page, control, label) => {
  const dialog = page.locator("[role=dialog],[aria-modal=true]").first();
  const started = Date.now();
  for (let attempt = 1; attempt <= 4; attempt += 1) {
    await control.scrollIntoViewIfNeeded(); await control.click();
    try {
      await dialog.waitFor({ timeout: 9000 });
      note(`${label}: window opened on attempt ${attempt} after ${Math.round((Date.now() - started) / 1000)}s`);
      return dialog;
    } catch { await page.waitForTimeout(3000); }
  }
  throw new Error(`${label}: the control did not open a window in 4 attempts / ${Math.round((Date.now() - started) / 1000)}s`);
};
const watch = (page, bag) => {
  page.on("pageerror", (e) => bag.pageerrors.push(String(e.message).slice(0, 140)));
  page.on("console", (m) => { if (m.type() === "error") bag.console.push(m.text().slice(0, 140)); });
};

try {
  // 1. served version, three domains
  {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: "he-IL" });
    const page = await context.newPage();
    for (const host of HOSTS) {
      try {
        const res = await page.goto(`${host}/`, { waitUntil: "domcontentloaded", timeout });
        if (res?.status() !== 200) { fail(`served version ${host}: status ${res?.status()}`); continue; }
        const text = await page.evaluate(async () => (await fetch("/sw.js", { cache: "no-store" })).text());
        const sha = (/"sourceSha"\s*:\s*"([0-9a-f]{40})"/.exec(text) || [])[1] || null;
        if (sha === EXPECTED) pass(`served version ${host} sourceSha=${sha.slice(0, 8)} expected=${EXPECTED.slice(0, 8)}`);
        else fail(`served version ${host} served=${sha ? sha.slice(0, 8) : "none"} expected=${EXPECTED.slice(0, 8)}`);
      } catch (e) { fail(`served version ${host}`, e); }
    }
    await context.close();
  }

  // 2. clickable gematria (home + post), desktop and phone
  for (const [profile, options] of profiles) {
    const context = await browser.newContext({ ...options, locale: "he-IL" });
    const page = await context.newPage();
    const bag = { pageerrors: [], console: [] }; watch(page, bag);
    try {
      await page.goto(`${MAIN}/`, { waitUntil: "domcontentloaded", timeout });
      const expr = page.locator('[data-gem-operand="expression"]'), val = page.locator('[data-gem-operand="value"]');
      await val.first().waitFor({ timeout });
      const counts = [await expr.count(), await val.count()];
      pass(`${profile} home: clickable expression controls=${counts[0]} value controls=${counts[1]}`);
      for (const [kind, loc] of [["value", val], ["expression", expr]]) {
        if (!(await loc.count())) { fail(`${profile} home: no ${kind} control`); continue; }
        const c = loc.first();
        await c.scrollIntoViewIfNeeded(); await c.click();
        const dialog = page.locator("[role=dialog],[aria-modal=true]").first();
        await dialog.waitFor({ timeout: 20000 });
        const open = await dialog.innerText();
        if (CRASH.test(open)) fail(`${profile} home ${kind}: window shows the page-crash fallback`);
        else pass(`${profile} home ${kind} control opens the number window`);
        await page.keyboard.press("Escape").catch(() => {});
        await dialog.waitFor({ state: "hidden", timeout: 8000 }).catch(() => {});
      }
    } catch (e) { fail(`${profile} home clickable gematria`, e); }
    try {
      await page.goto(`${MAIN}${POST}`, { waitUntil: "domcontentloaded", timeout });
      const control = page.locator("button.sod29-gematria-value, [data-gem-operand=value]").first();
      await control.waitFor({ timeout });
      note(`${profile} post: control found`);
      await page.waitForLoadState("load", { timeout }).catch(() => {});
      await openWindow(page, control, `${profile} post`);
      pass(`${profile} post ${POST}: the value control opens the number window`);
    } catch (e) { fail(`${profile} post clickable gematria`, e); await diag(page, `${profile} post`); }
    note(`${profile} errors: pageerrors=${bag.pageerrors.length} console.error=${bag.console.length}${bag.pageerrors[0] ? ` first="${bag.pageerrors[0]}"` : ""}${bag.console[0] ? ` console="${bag.console[0]}"` : ""}`);
    if (bag.pageerrors.some((m) => /TypeError|ReferenceError/.test(m))) fail(`${profile} uncaught TypeError/ReferenceError on the pages above`);
    await context.close();
  }

  // 3. number page on a phone: window -> full page -> back -> forward
  for (const [profile, options] of [["Pixel 7", devices["Pixel 7"]], ["phone-390", { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }]]) {
    const context = await browser.newContext({ ...options, locale: "he-IL" });
    const page = await context.newPage();
    const bag = { pageerrors: [], console: [] }; watch(page, bag);
    const crashed = () => page.evaluate((src) => new RegExp(src).test(document.body.innerText), CRASH.source);
    const step = async (name) => { const bad = await crashed(); (bad ? fail : pass)(`${profile} number flow: ${name}${bad ? " shows the page-crash fallback" : " (no crash)"} @${page.url().replace(MAIN, "").slice(0, 50)}`); };
    try {
      await page.goto(`${MAIN}${POST}`, { waitUntil: "domcontentloaded", timeout });
      const control = page.locator("button.sod29-gematria-value").first();
      await control.waitFor({ timeout });
      await page.waitForLoadState("load", { timeout }).catch(() => {});
      const dialog = await openWindow(page, control, `${profile} number flow`);
      await page.waitForFunction(() => { const w = document.querySelector("[role=dialog],[aria-modal=true]"); return w && !w.innerText.includes("טוען כלי מספרים"); }, null, { timeout: 25000 }).catch(() => {});
      await page.waitForTimeout(3000); await step("window open");
      await dialog.locator('button[data-experience-action="number-result-preview"]').first().click({ timeout: 15000 });
      await page.waitForTimeout(5000); await step("preview inside the window");
      const full = page.getByRole("button", { name: /פתח דף מלא/ }).first();
      await full.click({ timeout: 15000 });
      await page.waitForTimeout(8000); await step('after "open full page"');
      if (!/\/number\/\d+/.test(page.url())) fail(`${profile} number flow: expected a /number/<n> page, got ${page.url().replace(MAIN, "")}`);
      await page.goBack(); await page.waitForTimeout(4000); await step("back");
      await page.goForward(); await page.waitForTimeout(8000); await step("forward");
    } catch (e) { fail(`${profile} number flow`, e); await diag(page, `${profile} number flow`); }
    note(`${profile} number flow errors: pageerrors=${bag.pageerrors.length}${bag.pageerrors[0] ? ` first="${bag.pageerrors[0]}"` : ""}`);
    if (bag.pageerrors.some((m) => /TypeError|ReferenceError/.test(m))) fail(`${profile} number flow: uncaught TypeError/ReferenceError`);
    await context.close();
  }
} finally {
  await browser.close();
}
console.log(failed ? "RESULT FAIL" : "RESULT PASS");
process.exitCode = failed ? 1 : 0;
