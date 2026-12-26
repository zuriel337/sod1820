// A NEW PAGE IS ROYAL FROM ITS FIRST DAY, AND AN EXISTING ADDRESS IS NOT TOUCHED (ZURIEL 26.12.2026, journal e0926fe2). The same page of plain elements is built twice inside the real frame:
// once with its address in ROYAL_ART_CONNECTED_2029.pages and once without it. Run: node --test test/royal-trial-page-337.browser.mjs
import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { execFile } from "node:child_process";
import { createRequire } from "node:module";
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const root = fileURLToPath(new URL("..", import.meta.url)), run = promisify(execFile), out = mkdtempSync(join(tmpdir(), "royal-trial-"));
const TYPE = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".webp": "image/webp", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".json": "application/json", ".png": "image/png" };
let browser, server, origin;
before(async () => {
  await Promise.all(["yes", "no"].map(kind => run(process.execPath, [join(root, "node_modules/vite/bin/vite.js"), "build", "--config", "scripts/royal-foundation-preview.vite.config.mjs"],
    { cwd: root, maxBuffer: 1 << 26, env: { ...process.env, LIBRARY_ROOM: "trial", TRIAL_CONNECTED: kind, LIBRARY_OUT: join(out, kind) } })));
  server = http.createServer((q, r) => { const file = join(out, decodeURIComponent(new URL(q.url, "http://x").pathname).replace(/\/$/, "/index.html")); if (!existsSync(file) || statSync(file).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": TYPE[extname(file)] || "application/octet-stream" }); r.end(readFileSync(file)); }).listen(0, "127.0.0.1");
  await new Promise(done => server.once("listening", done)); origin = `http://127.0.0.1:${server.address().port}`;
  let playwright; try { playwright = await import("playwright"); } catch { playwright = createRequire("/")("playwright"); }
  browser = await (playwright.chromium || playwright.default.chromium).launch({ headless: true, ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}) });
});
after(async () => { await browser?.close(); server?.close(); rmSync(out, { recursive: true, force: true }); });

async function open(kind, theme, width) {
  const context = await browser.newContext({ viewport: { width, height: 900 }, locale: "he-IL" }), page = await context.newPage();
  await context.route(url => url.hostname !== "127.0.0.1", route => route.abort());   // nothing leaves the machine: no live content in the comparison, no visit in the live counters
  await page.addInitScript(name => { localStorage.setItem("sod2029:theme-preset", name); localStorage.setItem("sod2029:theme-preset-seeded", "1"); }, theme);
  await page.goto(`${origin}/${kind}/`, { waitUntil: "load" }); await page.waitForSelector(".trial-sky", { timeout: 12000 }); await page.waitForTimeout(700);
  return { context, page };
}
const look = (page, selector) => page.locator(selector).first().evaluate(at => { const s = getComputedStyle(at), box = at.getBoundingClientRect(); return { radius: parseFloat(s.borderTopLeftRadius), image: s.backgroundImage, border: s.borderTopWidth, family: s.fontFamily, height: Math.round(box.height), display: s.display }; });

test("listed as new: plain elements, buttons, fields, waiting, errors and the sheet all wear the palace, at two widths and in three themes", async () => {
  await Promise.all([["dark", 1440], ["dark", 390], ["light", 390], ["parchment", 1440]].map(async ([theme, width]) => {
    const { context, page } = await open("yes", theme, width), at = `${theme} ${width}`;
    assert.equal(await page.locator(".sod29-root").getAttribute("data-royal-art"), "material loading page", at);
    for (const button of ["form button:not([class])", "form .r29-btn.is-primary"]) { const it = await look(page, button); assert.ok(it.radius >= 20 && it.height >= 44 && it.image.includes("gradient"), `${at} ${button} ${JSON.stringify(it)}`); }
    const field = await look(page, "form input:not([type])"); assert.ok(field.height >= 44 && field.radius >= 8 && field.family.startsWith("Rubik"), `${at} ${JSON.stringify(field)}`);
    assert.equal((await look(page, ".sod29-content section:not([class])")).border, "0px", `${at}: a section is open space, not a box`);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${at}: no sideways scroll`);
    await page.getByRole("button", { name: "פתיחת חלונית" }).click(); assert.ok((await look(page, ".r29-sheet")).image.includes("gradient"), at);
    await page.keyboard.press("Escape"); assert.equal(await page.locator(".r29-sheet").count(), 0, at);
    await context.close();
  }));
});

test("not listed: the layer does not load, nothing is dressed, and the frame is the same in both", async () => {
  const [plain, royal] = await Promise.all([open("no", "dark", 1440), open("yes", "dark", 1440)]);
  assert.equal(await plain.page.locator(".sod29-root").getAttribute("data-royal-art"), null);
  assert.equal(await plain.page.locator("#royal-art-sign").count(), 0); assert.ok(!(await look(plain.page, "form button:not([class])")).image.includes("gradient"));
  const frame = page => page.evaluate(() => [...document.querySelectorAll(".sod29-root *")].filter(at => !at.closest(".sod29-content") && !at.querySelector(".sod29-content")).map(at => { const s = getComputedStyle(at), b = at.getBoundingClientRect(); return [at.tagName, at.className.baseVal ?? at.className, Math.round(b.width), Math.round(b.height), s.color, s.backgroundColor, s.backgroundImage.replace(/\/(yes|no)\//, "/").slice(0, 60), s.borderColor, s.font].join("|"); }).filter(line => !/marquee|ticker/i.test(line)));
  const [a, b] = [await frame(plain.page), await frame(royal.page)]; assert.ok(a.length > 60, String(a.length)); assert.deepEqual(b, a, "menu, bars, crown and windows do not change when a page wears the art");
  await plain.context.close(); await royal.context.close();
});
