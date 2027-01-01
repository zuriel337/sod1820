// "מימד חמש" in a real browser (337), on synthetic Posts only: the Home shelf, the entrance with its five rooms, how it follows the Posts by itself, and the way from a Post
// into a room and back to the same line and second. On the phone and on the desktop, in two of the three lights.
//   node scripts/build-public-reading-production.mjs && node --test test/dimension-five-337.browser.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { startFixture } from "./helpers/authBrowserFixture.mjs";
import { answer, base, post, steps, uuid, video } from "./fixtures/dimension-five-337.mjs";

const require = createRequire(import.meta.url);
let pw; for (const name of ["playwright", "@playwright/test"]) { try { pw = require(name); break; } catch { /* optional tooling */ } }
assert.ok(pw, "the entrance needs the pinned browser; never skip.");
const executablePath = process.env.CHROMIUM_PATH || process.env.CHROMIUM_EXECUTABLE_PATH;
const ENTRANCE = "/2029/posts?series=dimension-five";
const line = "<p>שורה ארוכה לדוגמה, כדי שיהיה בפוסט מקום לגלילה ושהדרך חזרה תיבדק באמת ולא בראש הדף.</p>".repeat(14);
const long = post(920, 9, "דלת אחת בגבעה", ["מחשבה"], { author: "guest-sample • TikTok", content: `${line}${video(920)}${line}<h2>ראו גם</h2><p>המשך לדוגמה.</p>`,
  ai_addition: '<section dir="rtl" data-origin="system-interpretation"><h2>שאלה לדוגמה</h2><p>פסקת תוספת לדוגמה.</p></section>' });
const other = post(930, 1, "פוסט מקטגוריה אחרת", ["אור"], { categories: ["סוד האותיות והמספרים"], ai_addition: "<p>הערה פנימית לדוגמה</p>" });
let rows = base;

async function site(run) {
  const fixture = await startFixture({ supabase: async request => answer(() => rows, request) });
  const browser = await pw.chromium.launch({ ...(executablePath ? { executablePath } : {}), headless: true, args: fixture.chromiumArgs, env: fixture.browserEnv });
  try { await run(async (path, { width, theme }) => {
    const context = await browser.newContext({ viewport: { width, height: width < 800 ? 844 : 900 }, ignoreHTTPSErrors: true, locale: "he-IL", serviceWorkers: "allow", ...(width < 800 ? { isMobile: true, hasTouch: true } : {}) });
    await context.addInitScript(value => { try { localStorage.setItem("sod2029:theme-preset", value); localStorage.setItem("sod2029:theme-preset-seeded", "1"); } catch { /* storage closed */ }
      window.moved = []; new PerformanceObserver(list => { for (const entry of list.getEntries()) if (!entry.hadRecentInput) window.moved.push([entry.value, (entry.sources || []).map(source => source.node?.id || source.node?.className || "")]); }).observe({ type: "layout-shift", buffered: true }); }, theme);
    const page = await context.newPage(), errors = []; page.on("pageerror", error => errors.push(error.message));
    await page.goto(`https://sod1820.co.il${path}`, { waitUntil: "domcontentloaded" });
    return { page, errors, close: () => context.close() };
  }); } finally { await browser.close(); await fixture.close(); }
}
const fits = page => page.evaluate(width => ({ over: Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth, innerWidth - width),
  small: [...document.querySelectorAll(".d5e a,.d5e button,.d5g a,.d5g button")].map(node => [node.textContent.slice(0, 20), node.getBoundingClientRect()]).filter(([, box]) => box.width && (box.width < 43.5 || box.height < 43.5)).map(([name, box]) => `${name} ${box.width}x${box.height}`) }), page.viewportSize().width);
const centre = locator => locator.evaluate(node => node.scrollIntoView({ block: "center", behavior: "instant" }));   // where a press does not scroll the page first
const topOf = locator => locator.evaluate(node => node.getBoundingClientRect().top);
const looks = [{ width: 390, theme: "dark" }, { width: 1440, theme: "parchment" }];

test("the Home shelf: the newest video leads whole, the gate stands under it, and nothing moves", { timeout: 240000 }, async () => {
  rows = [...base, long];
  await site(async open => { for (const look of looks) {
    const { page, errors, close } = await open("/", look), shelf = page.locator("#home-dimension-five");
    for (let i = 0; i < 40 && !(await shelf.locator(".d5g").count()); i += 1) { await page.mouse.wheel(0, 600); await page.waitForTimeout(200); }
    await shelf.locator(".newest337 .episode337").waitFor({ timeout: 20000 }); await shelf.scrollIntoViewIfNeeded(); await page.waitForTimeout(1200);
    assert.equal(await shelf.locator(".newest337 strong").innerText(), "דלת אחת בגבעה"); assert.match(await shelf.locator(".newest337 .media337").innerText(), /וידאו/); assert.match(await shelf.locator(".newest337 small").innerText(), /guest-sample/);
    assert.equal((await shelf.locator(".d5g-door b").allInnerTexts()).join(""), "המשיח"); assert.equal(await page.locator(".d5g-film").count(), 0, "no control for a film that is not there");
    const cards = await shelf.locator(".episodes337 [data-dimension-five-card]").evaluateAll(nodes => nodes.map(node => node.dataset.dimensionFiveCard)); assert.ok(cards.length >= 2 && !cards.includes("920"));
    const row = await shelf.locator(".episodes337").evaluate(node => { const all = [...node.children].map(child => child.getBoundingClientRect()), box = node.getBoundingClientRect(); return node.scrollWidth > node.clientWidth + 1 ? 0 : (box.right - all[0].right) - (all.at(-1).left - box.left); });
    assert.ok(Math.abs(row) < 3, `the row leans ${row} to one side at ${look.width}`);
    const moved = await page.evaluate(() => window.moved.filter(([, names]) => names.some(name => /home-dimension-five|space337|newest337|gate337|episodes337|d5g/.test(name))).reduce((sum, [value]) => sum + value, 0));
    assert.ok(moved < 0.01, `the shelf moved ${moved} at ${look.width}`); assert.deepEqual(await fits(page), { over: 0, small: [] }); 
    const door = shelf.locator("[data-room=language]"); await centre(door); await page.waitForTimeout(700); const before = await topOf(door);
    await door.click(); await page.locator("#dim5-language").waitFor(); assert.match(await page.locator(".d5e-lead a").innerText(), /החדש בחדר שפה/); await page.goBack(); await door.waitFor({ timeout: 30000 }); await page.waitForTimeout(3500);
    assert.ok(Math.abs(await topOf(door) - before) <= 3, `Home moved from ${before} to ${await topOf(door)} at ${look.width}`); assert.deepEqual(errors, []);
    await close();
  } });
});

test("the entrance follows the Posts by itself, and every room keeps its own newest, order and number", { timeout: 300000 }, async () => {
  await site(async open => { for (const look of looks) {
    rows = steps[0].rows; const { page, errors, close } = await open(ENTRANCE, look), lead = page.locator(".d5e-lead a"), cards = page.locator(".d5e-below [data-dimension-five-card]");
    const list = () => cards.evaluateAll(nodes => nodes.map(node => node.dataset.dimensionFiveCard)), number = key => page.locator(`.d5e .d5g-door[data-room=${key}] small`).innerText();
    for (const step of steps) {
      rows = step.rows; await page.goto(`https://sod1820.co.il${ENTRANCE}`); await page.reload(); await page.locator('[data-dimension-five-entrance="ready"]').waitFor(); await lead.waitFor();
      assert.equal(await lead.getAttribute("data-dimension-five-card"), step.lead, step.what); const latest = await list(); assert.ok(latest.length > 3 && !latest.includes(step.lead) && !latest.includes("911"), step.what);
      if (step.key === "new") assert.equal(await number("awakening"), "2"); if (step.key === "before" || step.key === "removed") assert.equal(await number("awakening"), "1");
    }
    rows = base; await page.reload(); await lead.waitFor();
    await page.locator(".d5e .d5g-door[data-room=connection]").click(); await page.locator("#dim5-connection").waitFor();
    assert.match(await lead.innerText(), /החדש בחדר חיבור/); assert.equal(await number("connection"), "3"); assert.deepEqual(await list(), [`907:${uuid(907, 1)}`, "906"], "two videos of one Post stand one after the other");
    await page.locator(".d5e .d5g-door[data-room=universe]").click(); await page.locator("#dim5-universe").waitFor(); assert.deepEqual(await list(), ["904"]);
    await page.locator('[data-action-id="dimension.chapters"]').click(); await page.locator(".d5e-below ol").waitFor(); assert.deepEqual(await list(), ["904", "905"]);
    // out of a room into a Post, and back to the same choice and line
    const second = cards.nth(1); await centre(second); await page.waitForTimeout(500); const before = await topOf(second);
    await second.click(); await page.waitForURL(/dim5-sample-/); await page.waitForTimeout(800); await page.goBack(); await second.waitFor(); await page.waitForTimeout(2500);
    assert.deepEqual(await list(), ["904", "905"]); assert.ok(Math.abs(await topOf(second) - before) <= 3, `the line moved from ${before} to ${await topOf(second)}`);
    assert.deepEqual(await fits(page), { over: 0, small: [] }); assert.deepEqual(errors, []);
    const moved = await page.evaluate(() => window.moved.filter(([, names]) => names.some(name => /d5e|d5g|dimension-five-place/.test(name))).reduce((sum, [value]) => sum + value, 0)); assert.ok(moved < 0.01, `the entrance moved ${moved}`);
    await close();
  } });
});

test("a Post: the marked addition once and in its place, the second video at its own address, and a room and back to the same line and second", { timeout: 300000 }, async () => {
  rows = [...base, long, other];
  await site(async open => { for (const look of looks) {
    const { page, errors, close } = await open(`/post/${long.slug}`, look), addition = page.locator(".post-system-addition"), gate = page.locator("#dimension-five-gate");
    await addition.waitFor({ state: "attached", timeout: 45000 }); assert.equal(await addition.count(), 1); assert.match(await addition.innerText(), /תוספת המערכת/);
    assert.ok((await addition.evaluate(node => ["::before", "::after"].map(part => parseFloat(getComputedStyle(node, part).height)))).every(height => height >= 1), "the lines that set the addition apart are drawn (with a heading in it, the page's own jewel stands first)");
    const order = await page.locator(".sod29-reading-source").first().innerText(); assert.ok(order.indexOf("פסקת תוספת לדוגמה") < order.indexOf("ראו גם")); assert.equal(order.split("פסקת תוספת לדוגמה").length, 2);
    for (let i = 0; i < 60 && !(await gate.count()); i += 1) { await page.mouse.wheel(0, 700); await page.waitForTimeout(120); }
    await gate.scrollIntoViewIfNeeded(); await page.waitForTimeout(900);
    await page.evaluate(() => { const video = document.querySelector("#root main video"); let at = 37.4; Object.defineProperty(video, "currentTime", { configurable: true, get: () => at, set: value => { at = value; } }); });
    const door = gate.locator("[data-room=mind]"); await centre(door); await page.waitForTimeout(500); const before = await topOf(door); await door.click(); await page.locator("#dim5-mind").waitFor({ timeout: 20000 });
    await page.goBack(); await gate.waitFor({ timeout: 30000 }); await page.waitForTimeout(3000);
    assert.ok(Math.abs(await topOf(door) - before) <= 3, `the line moved from ${before} to ${await topOf(door)}`);
    const film = await page.locator("#root main video").first().evaluate(node => [node.currentTime, node.paused]); assert.deepEqual(film, [37, true], "the same second, and nothing plays by itself");
    // Left again by another link: the next Back is the page's own, and not the gate.
    await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(600); await page.evaluate(() => { history.pushState({ key: "elsewhere", idx: 9 }, "", "/2029/me"); dispatchEvent(new PopStateEvent("popstate", { state: history.state })); });
    await gate.waitFor({ state: "detached", timeout: 20000 }); await page.goBack(); await page.locator(".sod29-reading-source").first().waitFor({ timeout: 30000 }); await page.waitForTimeout(2500);
    assert.ok(await page.evaluate(() => scrollY) < 900, "an old place is not used twice");
    assert.deepEqual(errors, []); await close();

    const plain = await open(`/post/${other.slug}`, look); await plain.page.locator(".sod29-reading-source").first().waitFor({ timeout: 45000 }); await plain.page.waitForTimeout(1200);
    for (let i = 0; i < 12; i += 1) { await plain.page.mouse.wheel(0, 900); await plain.page.waitForTimeout(80); }
    assert.equal(await plain.page.locator(".post-system-addition,#dimension-five-gate").count(), 0); assert.doesNotMatch(await plain.page.locator("#root").innerText(), /הערה פנימית לדוגמה/); await plain.close();

    const two = await open(`/post/dim5-sample-907#video-${uuid(907, 1)}`, look), place = two.page.locator(`[id="video-${uuid(907, 1)}"]`); await place.waitFor({ timeout: 45000 }); await two.page.waitForTimeout(2500);
    const top = await topOf(place); assert.ok(top >= -5 && top < 500, `the second video stands at ${top}`); await two.close();
  } });
});

test("the row at the foot of every page: guest creators by date and with credit, each to its own page, in the place that was kept for it", { timeout: 240000 }, async () => {
  rows = [...base, long, other];
  await site(async open => { for (const look of looks) {
    const { page, errors, close } = await open(`/post/${other.slug}`, look), row = page.locator('[data-dimension-five-row="ready"][data-dimension-five-surface=footer]');
    await page.locator(".sod29-reading-source").first().waitFor({ timeout: 45000 });
    for (let i = 0; i < 60 && !(await row.count()); i += 1) { await page.mouse.wheel(0, 700); await page.waitForTimeout(120); }
    await row.waitFor(); await centre(row); await page.waitForTimeout(1200);
    const cards = row.locator("[data-dimension-five-card]");
    assert.deepEqual(await cards.evaluateAll(nodes => nodes.map(node => node.dataset.dimensionFiveCard)), ["920", "908", "907", "906", "905", "904", "903", "902", "901"], "the newest first, whoever made it");
    assert.deepEqual(await row.locator(".d5r29-by").allInnerTexts(), ["guest-sample • TikTok", "guest-sample • TikTok"], "a guest is named, and only a guest");
    const by = await row.locator(".d5r29-by").first().evaluate(node => { const box = node.getBoundingClientRect(), card = node.closest("li").getBoundingClientRect(); return box.width <= card.width + 0.5 && box.height < 20; }); assert.ok(by, "one line inside its card");
    const held = await row.evaluate(node => [node.getBoundingClientRect().height, parseFloat(getComputedStyle(node).minHeight)]); assert.ok(held[0] - held[1] < 1, `the row grew over its kept place: ${held}`);
    assert.deepEqual(await fits(page), { over: 0, small: [] });
    await cards.nth(2).click(); await page.locator(".d5f29").waitFor({ timeout: 20000 }); await page.keyboard.press("Escape"); await page.locator(".d5f29").waitFor({ state: "detached" });
    await cards.first().click(); await page.waitForURL(new RegExp(long.slug)); assert.equal(await page.locator(".d5f29").count(), 0, "a guest's Post is its page, not the series' player");
    assert.deepEqual(errors, []); await close();
  } });
});

test("the management centre: what is unclear waits first with its reason, and a room is kept by the existing save", { timeout: 240000 }, async () => {
  for (const { width, theme } of looks) {
    let user; const saves = []; rows = steps.find(step => step.key === "unclear").rows.map(row => ({ ...row }));
    const fixture = await startFixture({ supabase: async request => {
      const path = request.url.pathname;
      if (path === "/rest/v1/users") return { body: [{ id: user.id, role: "admin", display_name: "מנהל", username: "admin" }] };
      if (path === "/rest/v1/rpc/admin_save_post") { const sent = JSON.parse(request.body); saves.push(sent); rows = rows.map(row => String(row.id) === String(sent.p_id) ? { ...row, tags: sent.p_tags } : row); return { body: {} }; }
      return answer(() => rows, request); } });
    const browser = await pw.chromium.launch({ ...(executablePath ? { executablePath } : {}), headless: true, args: fixture.chromiumArgs, env: fixture.browserEnv });
    try {
      user = fixture.auth.newUser("admin@example.invalid", true, "fixture-password");
      const session = await (await fixture.auth.handle(new Request("https://linswmnnkjxvweumprav.supabase.co/auth/v1/token?grant_type=password", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: user.email, password: "fixture-password" }) }))).json();
      const context = await browser.newContext({ ignoreHTTPSErrors: true, locale: "he-IL", viewport: { width, height: 900 }, isMobile: width < 700, hasTouch: width < 700 });
      await context.addInitScript(([value, preset]) => { if (window !== top) return; localStorage.setItem("sb-linswmnnkjxvweumprav-auth-token", JSON.stringify(value)); localStorage.setItem("sod2029:theme-preset", preset); localStorage.setItem("sod2029:theme-preset-seeded", "1"); }, [session, theme]);
      const page = await context.newPage(), errors = []; page.on("pageerror", error => errors.push(error.message));
      await page.goto(`${fixture.origin}/admin?gate=content`, { waitUntil: "domcontentloaded" });
      const fold = page.getByText("מימד חמש: חדרי הסרטונים", { exact: true }).first(); await fold.waitFor({ timeout: 40000 }); await fold.click();
      const room = page.locator("[data-admin-dimension-five]"), waiting = room.locator('[aria-label="ממתינים לשיוך"] li'); await waiting.first().waitFor({ timeout: 30000 });
      assert.equal(await waiting.count(), 1); const id = await waiting.first().getAttribute("data-dimension-five-video"); assert.match(await waiting.first().innerText(), /לא ברור/);
      for (const control of await waiting.first().locator("select,a").all()) { const box = await control.boundingBox(); assert.ok(box.height >= 43.5, `a control of ${box.height}`); }
      await waiting.first().locator("select").selectOption("connection"); await waiting.first().getByRole("button", { name: "שמירה" }).click();
      await room.locator('[aria-label="כל הסרטונים"]').locator(`[data-dimension-five-video="${id}"][data-room=connection]`).waitFor({ timeout: 20000 });
      assert.equal(await waiting.count(), 0); assert.equal(saves.length, 1); assert.equal(saves[0].p_keep_modified, true); assert.ok(saves[0].p_tags.includes("2029-dim5-room-connection"));
      assert.equal(await page.evaluate(() => Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth)), 0); assert.deepEqual(errors, []);
    } finally { await browser.close(); await fixture.close(); }
  }
});
