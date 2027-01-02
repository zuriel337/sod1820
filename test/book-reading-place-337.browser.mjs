// The place of a reader in a book: a link to a passage, a scroll, the entrance and "go on", a refresh and Back, and the link
// to its contents. The entrance answers late here, because a
// page that is left stays hidden meanwhile and used to write the beginning of its part. Built public product, local fixture; no real service is asked.
//   node test/book-reading-place-337.browser.mjs [slug] [part#passage] [passage to scroll to]
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { bookFlag } from "../src/data/bookRegistrations2029.js";
import { startFixture } from "./helpers/authBrowserFixture.mjs";

const { chromium } = createRequire(import.meta.url)("playwright");
const [slug = "ahavat-torah", spot = "bereshit#p46-L2", next = "p47-R3"] = process.argv.slice(2), [part, id] = spot.split("#");
const flags = ["lock_books", bookFlag(slug)].map(key => ({ key, enabled: false, mode: "all", updated_at: "2026-12-29T00:00:00Z" }));
const site = await startFixture({ supabase: ({ url }) => (url.pathname === "/rest/v1/site_flags" ? { body: flags.filter(row => (url.searchParams.get("key") || row.key).includes(row.key)) } : null) });
const browser = await chromium.launch({ args: site.chromiumArgs, env: site.browserEnv });

const walk = async width => {
  const phone = width < 700, context = await browser.newContext({ viewport: { width, height: phone ? 780 : 900 }, isMobile: phone, hasTouch: phone }), page = await context.newPage(), errors = [];
  page.setDefaultTimeout(15000); page.on("pageerror", error => errors.push(error.message));
  await page.route(/\/assets\/(BookEntrancePage|AhavatEntrance2029Page)-/, async route => { await new Promise(done => setTimeout(done, 900)); await route.continue(); });
  const top = at => page.evaluate(name => Math.round(document.getElementById(name).getBoundingClientRect().top), at), y = () => page.evaluate(() => scrollY);
  const stands = async (at, why) => { await page.waitForSelector(`[id="${at}"]`); await page.waitForTimeout(1000); const line = await top(at); assert.ok(line > 0 && line <= 130, `${width} ${why}: ${at} stands at ${line}`); };
  const gate = page.locator(".arb29-actions a.is-primary").first(), toGate = async () => { await page.evaluate(() => document.querySelector(".arr29-crumb").click()); await gate.waitFor(); };
  await page.goto(`${site.origin}/book/${slug}/${spot}`); await stands(id, "by its link");
  await toGate(); assert.equal(await gate.getAttribute("href"), `/book/${slug}/${part}#${id}`, `${width}: the entrance goes on to the passage of the link`);
  await gate.click(); await stands(id, "going on");
  await page.evaluate(name => scrollTo({ top: document.getElementById(name).getBoundingClientRect().top + scrollY - 70, behavior: "instant" }), next); await page.waitForTimeout(600);
  const line = await y(); await page.reload(); await page.waitForSelector(`[id="${next}"]`); await page.waitForTimeout(1200); assert.equal(await y(), line, `${width}: a refresh keeps the line`);
  await toGate(); assert.equal(await gate.getAttribute("href"), `/book/${slug}/${part}#${next}`, `${width}: the entrance goes on to where the reader scrolled`);
  await page.goBack(); await page.waitForSelector(`[id="${next}"]`); await page.waitForTimeout(1200); assert.equal(await y(), line, `${width}: Back keeps the line`);
  await page.goto(`${site.origin}/book/${slug}#contents`); await page.waitForSelector("#contents"); await page.waitForTimeout(1200);
  const contents = await top("contents"); assert.ok(contents > 0 && contents <= 130, `${width}: the contents of the book stand at ${contents}`);
  assert.deepEqual(errors, []); await context.close(); console.log(`ok ${slug} ${width}`);
};
try { await Promise.all([360, 1280].map(walk)); console.log(`PASS ${slug}: a phone and a desktop`); } finally { await browser.close(); await site.close(); }
