// Actual compiled 2029 client (dist/2029.html) with SYNTHETIC public responses only: no live call is forwarded, nothing is written.
// Scenario: the "לדיון בקהילה" link inside an OPENED Now row (ZURIEL 25.12.2026). It must appear only after an existing public community thread is verified,
// never while the list is drawn, never for a row with no thread or a failed read, and it must lead to the exact thread address.
// Covers the phone (390) and the desktop (1440), guest only. Run: npm run build, then node test/now-discussion-link-2029.browser.cjs
// (the browser is the one Playwright installed; SOD_CHROMIUM_PATH overrides it). CI: the "Now discussion link browser acceptance" step of 2029-isolation-gate.yml.
const { chromium } = require("playwright"), fs = require("fs"), path = require("path"), http = require("http"), assert = require("assert/strict");
const root = path.resolve(process.env.SOD_NOW_DIST || "dist"), out = process.env.SOD_NOW_OUT || "/tmp/now-discussion-link-2029";
fs.mkdirSync(out, { recursive: true });
const html = fs.readFileSync(root + "/2029.html", "utf8"), entryMatch = html.match(/await import\('([^']+)'\)/);
const MIME = { ".js": "text/javascript", ".css": "text/css", ".html": "text/html", ".json": "application/json", ".woff2": "font/woff2", ".ttf": "font/ttf", ".svg": "image/svg+xml", ".webp": "image/webp", ".png": "image/png" };
const server = http.createServer((req, res) => {
  const u = new URL(req.url, "http://test"); const f = path.resolve(root, "." + u.pathname);
  if (f !== root && !f.startsWith(root + path.sep)) return res.writeHead(403).end();
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.setHeader("Content-Type", "text/html"); return res.end(entryMatch ? html.replace(/<script type="module">if\(!\('serviceWorker'[\s\S]*?<\/script>/, `<script type="module">await import('${entryMatch[1]}')</script>`) : html); }
  res.setHeader("Content-Type", MIME[path.extname(f)] || "application/octet-stream"); res.end(fs.readFileSync(f));
});

const ORIGIN_TAG = "community_2029";                       // POST_COMMENT_ORIGIN
const THREAD_ROOT = "5b1f0c7e-2d44-4a52-9d3a-7e9b1c2d3e4f";   // a public approved root for post 1
const post = (id, o = {}) => ({ id, slug: "p" + id, title: "פוסט " + id, excerpt: "תקציר " + id, author: "כותב", source: "wordpress", link: null, wp_id: id, categories: ["מימד חמש"], tags: [], home_hidden: false, date: `2026-11-0${id}T09:00:00Z`, ...o });
// Three expandable posts: 1 has a public thread, 2 has none, 3 fails to read.
const POSTS = [post(3, { title: "פוסט שבו קריאת הדיון נכשלת" }), post(2, { title: "פוסט בלי דיון בקהילה" }), post(1, { title: "פוסט עם דיון בקהילה" })];
const rootRow = { id: THREAD_ROOT, parent_id: null, origin: ORIGIN_TAG, target_type: "post", target_id: "1", status: "approved", deleted_at: null, thread_hidden_at: null, research_state: "public", created_at: "2026-11-03T10:00:00Z" };

async function open(browser, { width, height }) {
  const ctx = await browser.newContext({ viewport: { width, height }, serviceWorkers: "block", reducedMotion: "reduce", locale: "he-IL", timezoneId: "Asia/Jerusalem" });
  await ctx.addInitScript(() => { try { localStorage.setItem("sod-theme", "dark"); } catch {} });
  const errors = [], forbidden = [], threadReads = [], writes = [], rpcCalls = [];
  const page = await ctx.newPage(); page.on("pageerror", e => errors.push(e.message));
  await ctx.route("**/*", async route => {
    const request = route.request(), u = new URL(request.url());
    if (u.origin === "http://127.0.0.1:" + server.address().port) return route.continue();
    if (u.hostname !== "linswmnnkjxvweumprav.supabase.co") return route.abort();
    if (request.method() !== "GET" && request.method() !== "HEAD") {
      // The site's own public reads (POST rpc) and its visit telemetry are answered with an empty result and recorded by name; any other write is a finding.
      const rpc = u.pathname.startsWith("/rest/v1/rpc/") ? u.pathname.split("/").pop() : null;
      if (rpc) { rpcCalls.push(rpc); return route.fulfill({ status: 200, contentType: "application/json", body: "[]" }); }
      writes.push(request.method() + " " + u.pathname); return route.abort();
    }
    if (u.pathname.startsWith("/storage/")) return route.abort();
    if (!u.pathname.startsWith("/rest/v1/")) { forbidden.push(u.pathname); return route.abort(); }
    const name = u.pathname.split("/").pop(); let body = [];
    if (name === "posts") body = POSTS;
    else if (name === "research_contributions") {
      const targetId = (u.searchParams.get("target_id") || "").replace(/^eq\./, "");
      threadReads.push({ target_type: (u.searchParams.get("target_type") || "").replace(/^eq\./, ""), target_id: targetId, at: Date.now() });
      if (targetId === "3") return route.fulfill({ status: 403, contentType: "application/json", body: JSON.stringify({ message: "controlled", code: "42501" }) });
      body = targetId === "1" ? [rootRow] : [];
    }
    return route.fulfill({ status: 200, contentType: "application/json", headers: { "content-range": "0-0/0" }, body: JSON.stringify(body) }).catch(() => {});
  });
  return { ctx, page, errors, forbidden, threadReads, writes, rpcCalls };
}

(async () => {
  const browser = await chromium.launch({ ...(process.env.SOD_CHROMIUM_PATH ? { executablePath: process.env.SOD_CHROMIUM_PATH } : {}), args: ["--no-sandbox", "--disable-dev-shm-usage"] });
  await new Promise(r => server.listen(0, "127.0.0.1", r));
  const origin = "http://127.0.0.1:" + server.address().port, results = [];
  let current = null;
  try {
    for (const [label, width, height] of [["phone-390", 390, 844], ["desktop-1440", 1440, 900]]) {
      const s = await open(browser, { width, height }); current = s.page; const { page } = s;
      await page.goto(origin + "/?controlled=home-now", { waitUntil: "domcontentloaded" });
      await page.locator(".sod29-command-island").getByRole("button", { name: /^עכשיו/ }).click();
      const panel = page.getByRole("dialog", { name: "עכשיו", exact: true });
      await panel.waitFor({ state: "visible" });
      await panel.locator(".sod29-nowpub-row").first().waitFor({ state: "visible", timeout: 20000 });
      await page.waitForTimeout(600);
      if (process.env.SOD_NOW_DEBUG) { console.log(label, JSON.stringify(await panel.locator('.sod29-nowpub-row').evaluateAll(els => els.map(e => [e.tagName, Math.round(e.getBoundingClientRect().height), e.textContent.slice(0, 30)])))); }
      // 1) Drawing the list never asks for a thread, and no row offers a discussion link yet.
      assert.deepEqual(s.threadReads, [], `${label}: the list is drawn without any thread read`);
      assert.equal(await panel.locator("[data-now-action='community-discussion']").count(), 0, `${label}: no link before a row is opened`);

      // On the desktop the list and the detail sit side by side and a click selects the row; on the phone the row expands in place.
      const openRow = async title => {
        const row = panel.locator(".sod29-nowpub-row", { hasText: title }).first();
        await row.waitFor({ state: "attached", timeout: 15000 });
        // consecutive posts of one source are folded under one group ("N updates folded"); open it first when the row sits inside one
        const group = row.locator("xpath=ancestor::details[1]");
        if ((await group.count()) && !(await group.evaluate(e => e.open === true))) await group.locator("summary").first().click();
        const summary = row.locator("summary").first();
        const control = (await summary.count()) ? summary : row;
        await control.scrollIntoViewIfNeeded();
        await control.waitFor({ state: "visible", timeout: 15000 });
        // a row opens once: a click on an already opened row would close it again
        if (!(await row.evaluate(e => e.open === true))) await control.click();
        return row;
      };
      const link = () => panel.locator("[data-now-action='community-discussion']");

      // 2) A post with a public thread: the link appears after the row is shown, with the exact thread address.
      await openRow("פוסט עם דיון בקהילה");
      await link().waitFor({ state: "visible", timeout: 8000 });
      assert.equal(await link().count(), 1, `${label}: one discussion link`);
      assert.equal((await link().innerText()).trim(), "לדיון בקהילה");
      assert.equal(await link().getAttribute("href"), "/community/chat?thread=" + THREAD_ROOT, `${label}: the exact thread address`);
      assert.deepEqual(s.threadReads.filter(r => r.target_id === "1").map(r => r.target_type), ["post"], `${label}: one read for that subject, of the post kind`);
      assert.ok(!/בעלים/.test(await panel.innerText()), `${label}: no owner wording in the panel (system-voice law)`);
      await link().scrollIntoViewIfNeeded();
      await page.screenshot({ path: `${out}/link-${label}.png` });

      // 3) Closing and opening the same row again does not ask again (one shared request per subject, a short memory).
      const withThread = panel.locator(".sod29-nowpub-row", { hasText: "פוסט עם דיון בקהילה" }).first();
      await withThread.locator("summary").first().click(); await withThread.locator("summary").first().click();
      await page.waitForTimeout(500);
      assert.equal(s.threadReads.filter(r => r.target_id === "1").length, 1, `${label}: opening again reuses the answer`);

      // 4) A post with no thread: opened, its own actions are there, and no link is offered.
      const none = await openRow("פוסט בלי דיון בקהילה");
      await none.locator(".sod29-nowpub-actions").waitFor({ state: "visible", timeout: 8000 });
      await page.waitForTimeout(900);
      assert.ok(s.threadReads.some(r => r.target_id === "2"), `${label}: the empty subject was checked`);
      assert.equal(await none.locator("[data-now-action='community-discussion']").count(), 0, `${label}: no link for a row without a thread`);

      // 5) A failed read: nothing is offered, the opened row is intact, the page does not break.
      const failing = await openRow("פוסט שבו קריאת הדיון נכשלת");
      await failing.locator(".sod29-nowpub-actions").waitFor({ state: "visible", timeout: 8000 });
      await page.waitForTimeout(900);
      assert.ok(s.threadReads.some(r => r.target_id === "3"), `${label}: the failing subject was attempted`);
      assert.equal(await failing.locator("[data-now-action='community-discussion']").count(), 0, `${label}: no link after a failed read`);
      assert.equal(await panel.locator("[data-now-action='community-discussion']").count(), 1, `${label}: exactly one link in the whole panel`);

      // 6) Following the link reaches the exact thread address (the one that the community page owns).
      const href = "/community/chat?thread=" + THREAD_ROOT;
      await openRow("פוסט עם דיון בקהילה");
      await link().first().waitFor({ state: "visible", timeout: 8000 });
      await link().first().click();
      await page.waitForURL(u => u.pathname + u.search === href, { timeout: 15000 });
      assert.equal(await page.evaluate(() => location.pathname + location.search), href, `${label}: navigated to the exact thread`);

      assert.deepEqual(s.writes, [], `${label}: no write to any table or path`);
      // the only RPCs are the site's own: telemetry and the public reads it makes anyway; the discussion link adds none (it reads research_contributions with GET)
      const SITE_RPCS = new Set(["link_identity", "ingest_event", "track_visit", "world_group_source_arrivals_v2", "research_pulse_2029"]);
      assert.deepEqual([...new Set(s.rpcCalls)].filter(n => !SITE_RPCS.has(n)), [], `${label}: no RPC beyond the site's own: ${[...new Set(s.rpcCalls)].join(",")}`);
      assert.deepEqual(s.forbidden, [], `${label}: no request outside the public read path`);
      assert.deepEqual(s.errors, [], `${label}: no page error`);
      results.push({ label, threadReads: s.threadReads.map(r => r.target_type + ":" + r.target_id) });
      await s.ctx.close();
    }
    fs.writeFileSync(out + "/results.json", JSON.stringify({ ok: true, syntheticOnly: true, results }, null, 2) + "\n");
    console.log(JSON.stringify({ ok: true, cases: results.length, out }));
  } catch (e) {
    console.error(e); if (current) await current.screenshot({ path: out + "/failure.png" }).catch(() => {}); process.exitCode = 1;
  } finally { await browser.close(); server.close(); }
})();
