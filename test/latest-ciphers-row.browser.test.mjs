import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { existsSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";

const require = createRequire(import.meta.url);
let chromium, devices, createServer;
try {
  ({ chromium, devices } = require("playwright"));
  ({ createServer } = await import(pathToFileURL(require.resolve("vite")).href));
} catch { /* Local environments may omit browser tooling. */ }
const executablePath = process.env.CHROMIUM_EXECUTABLE_PATH || "/usr/bin/chromium";
const available = Boolean(chromium && createServer && existsSync(executablePath));
const root = fileURLToPath(new URL("..", import.meta.url));
const releaseSurfaces = process.env.ELS_RELEASE_SURFACES === "1";
const image = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Wl2rL0AAAAASUVORK5CYII=", "base64");
const databaseHost = "linswmnnkjxvweumprav.supabase.co";
const flags = ["lock_world", "lock_number", "lock_books", "lock_els", "lock_life_journey",
  "lock_heichal", "lock_raziel_site", "lock_forum", "lock_galleries"].map(key => ({ key, enabled: false, mode: "all" }));
function cipher(n, title, date, overrides = {}) {
  return {
    id: String(n), slug: `latest-fixture-${n}`, title, search_term: title,
    visibility: "public", status: "published", created_at: date,
    scope: "torah", skip_distance: n * 7, primary_number: n * 9,
    quality_stars: 3, quality_rarity: 12, source: "community",
    saved_shape: `https://${databaseHost}/storage/v1/object/public/gallery/latest-shape-${n}.png`,
    image_url: `https://${databaseHost}/storage/v1/object/public/gallery/latest-share-${n}.png`,
    ...overrides,
  };
}

test("Home and the cipher library admit the same chronological shelf and refresh it from the shared reader", {
  skip: !available && "Browser tooling unavailable", timeout: 150000,
}, async () => {
  const server = await createServer({
    root, define: {
      "import.meta.env.VITE_PUBLIC_FOUNDATION_PREVIEW": JSON.stringify("true"),
      "import.meta.env.VITE_ELS_UNIFIED_WORKSPACE": JSON.stringify(releaseSurfaces ? "true" : "false"),
    },
    server: { host: "127.0.0.1", port: 0, hmr: false },
  });
  await server.listen();
  const origin = `http://127.0.0.1:${server.httpServer.address().port}`;
  const browser = await chromium.launch({ executablePath, args: ["--no-sandbox"] });
  try {
    for (const options of [devices["Pixel 7"], { viewport: { width: 1440, height: 900 } }]) {
      const context = await browser.newContext({ ...options, reducedMotion: "reduce", serviceWorkers: "block" });
      const rows = [
        cipher(1, "צופן ותיק", "2026-10-01T10:00:00Z", { source: "admin", quality_stars: 5, updated_at: "2026-11-30T10:00:00Z" }),
        cipher(2, "צופן שהתווסף אחר כך", "2026-10-11T10:00:00Z"),
        cipher(3, "צופן מוסתר מהשורה", "2026-10-21T10:00:00Z", { home_hidden: true }),
        cipher(4, "צופן פרטי", "2026-10-22T10:00:00Z", { visibility: "private" }),
        cipher(5, "צופן בטיוטה", "2026-10-23T10:00:00Z", { status: "draft" }),
        cipher(7, "צופן שהוסר מהספרייה", "2026-11-28T10:00:00Z", { status: "hidden" }),
        // Older visible ciphers: the Home's rolling window takes the newest three, its shelf continues with the ones after them.
        cipher(8, "צופן ספטמבר א", "2026-09-20T10:00:00Z"),
        cipher(9, "צופן ספטמבר ב", "2026-09-10T10:00:00Z", { source: "admin" }),
        cipher(10, "צופן ספטמבר ג", "2026-09-01T10:00:00Z"),
      ];
      const requests = [], errors = [];
      await context.route("**/*", async route => {
        const req = route.request(), url = new URL(req.url()), accessor = url.searchParams;
        const respond = body => route.fulfill({ status: 200, json: body, headers: { "access-control-allow-origin": "*" } });
        if (url.origin === origin) {
          if (releaseSurfaces && req.isNavigationRequest() && ["/world", "/code"].includes(url.pathname)) {
            return route.fulfill({ response: await route.fetch({ url: origin + "/2029.html" }) });
          }
          return url.pathname.startsWith("/api/") ? respond({}) : route.continue();
        }
        if (url.hostname !== databaseHost) return route.abort();
        if (url.pathname.startsWith("/storage/")) return route.fulfill({ status: 200, contentType: "image/png", body: image });
        if (url.pathname === "/auth/v1/settings") return respond({ external: { email: true } });
        if (url.pathname.endsWith("/site_flags")) return respond(flags);
        if (url.pathname === "/rest/v1/els_records") {
          requests.push({ status: accessor.get("status"), visibility: accessor.get("visibility"), hidden: accessor.get("home_hidden"),
            order: accessor.get("order"), limit: accessor.get("limit"), select: accessor.get("select") });
          let visible = rows.filter(row => row.visibility === "public");
          if (accessor.get("status") === "eq.published") visible = visible.filter(row => row.status === "published");
          if (accessor.get("home_hidden") === "not.is.true") visible = visible.filter(row => row.home_hidden !== true);
          if (accessor.get("slug")?.startsWith("eq.")) visible = visible.filter(row => row.slug === accessor.get("slug").slice(3));
          const field = accessor.get("order") || "";
          visible.sort((a, b) => (field.startsWith("positions->quality->stars") ? b.quality_stars - a.quality_stars : 0)
            || b.created_at.localeCompare(a.created_at) || b.id.localeCompare(a.id));
          return respond(visible.slice(0, Number(accessor.get("limit")) || visible.length));
        }
        if (url.pathname === "/rest/v1/posts") return respond([]);
        return respond([]);
      });
      const page = await context.newPage();
      const engineRequests = [];
      page.on("request", request => { if (new URL(request.url()).pathname === "/tzofen.html") engineRequests.push(request.url()); });
      page.on("pageerror", error => errors.push(error.message));
      const row = page.locator("[data-latest-ciphers]");
      const names = () => row.locator(".cipher-latest-card strong").allTextContents();
      const dates = () => row.locator("time").evaluateAll(list => list.map(time => time.dateTime));
      const waitForName = name => row.getByText(name, { exact: true }).waitFor();
      const latestReads = () => requests.filter(req => req.hidden === "not.is.true");
      // The library lists the six newest; the Home (ZURIEL 2.12.2026) rolls the newest THREE in its window and the shelf continues after them: no cipher twice on the Home.
      const initial = ["צופן שהתווסף אחר כך", "צופן ותיק", "צופן ספטמבר א", "צופן ספטמבר ב", "צופן ספטמבר ג"];
      const homeShelf = initial.slice(3);
      const windowRefs = () => page.locator("[data-home-cipher-window] .h29-cw-slide").evaluateAll(nodes => nodes.map(node => node.getAttribute("data-public-source-ref")));
      await page.goto(origin + "/2029");
      await page.locator("[data-home-royal-opening]").waitFor();
      const shelf = page.locator(".h29-cipher-slot");
      await shelf.scrollIntoViewIfNeeded();
      await row.waitFor();
      assert.equal(await page.locator(".h29-cipher-slot [data-latest-ciphers]").count(), 1);
      await row.getByRole("heading", { name: releaseSurfaces ? "הצפנים האחרונים" : "הצפנים האחרונים שנוספו", exact: true }).waitFor();
      const before = await row.boundingBox();
      await row.scrollIntoViewIfNeeded();
      await waitForName(homeShelf[0]);
      assert.deepEqual(await names(), homeShelf, "the shelf continues after the window's three");
      assert.deepEqual(await dates(), ["2026-09-10T10:00:00Z", "2026-09-01T10:00:00Z"]);
      assert.deepEqual(await windowRefs(), ["els_records:2", "els_records:1", "els_records:8"], "the window rolls the three newest");
      assert.equal(await row.locator("h2 img").getAttribute("src"), "/brand/2029/source-logos/els.webp");
      assert.match(await row.locator(".cipher-latest-image img").first().getAttribute("src"), /latest-shape-9/);
      assert.equal(await row.getByText("צופן המערכת", { exact: true }).count(), 1);
      assert.equal(await row.getByText("צופן חוקר", { exact: true }).count(), 1);
      assert.equal(latestReads().length, 1);
      const query = latestReads()[0];
      assert.equal(query.order, "created_at.desc.nullslast,id.desc");
      assert.equal(query.status, "eq.published");
      assert.equal(query.visibility, "eq.public");
      assert.equal(query.limit, "13", "ONE shared read of twelve (+1) serves the window and the shelf");
      await row.getByRole("link", { name: "לספריית הצפנים" }).click();
      await page.waitForURL("**/codes");
      await page.getByLabel("מיון הספרייה").waitFor();
      await page.locator(".public-library29 [data-latest-ciphers]").scrollIntoViewIfNeeded();
      await waitForName(initial[0]);
      assert.deepEqual(await names(), initial);
      assert.deepEqual({ ...latestReads()[1], limit: null }, { ...query, limit: null }, "both surfaces use the identical reader (the Home reads more rows because it also fills the window)");
      assert.equal(latestReads()[1].limit, "7");
      await page.getByLabel("מיון הספרייה").selectOption("rarity");
      await page.waitForURL("**/codes?sort=rarity");
      assert.deepEqual(await names(), initial, "library sort does not change the latest row");

      const newest = cipher(6, "צופן חדש מהמאגר", "2026-11-25T10:00:00Z", { quality_stars: 1 });
      rows.push(newest);
      await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
      await waitForName(newest.title);
      assert.deepEqual(await names(), [newest.title, ...initial.slice(0, 5)]);
      await page.goto(origin + "/2029");
      await shelf.scrollIntoViewIfNeeded();
      await row.scrollIntoViewIfNeeded();
      await waitForName("צופן ספטמבר א");
      assert.deepEqual(await names(), ["צופן ספטמבר א", "צופן ספטמבר ב", "צופן ספטמבר ג"], "the new cipher joined the window; the shelf moved on");
      assert.deepEqual(await windowRefs(), ["els_records:" + newest.id, "els_records:2", "els_records:1"]);
      assert.equal((await dates())[0], "2026-09-20T10:00:00Z");
      assert.doesNotMatch(await page.locator("body").innerText(), /(?:ELS|מערכת|גרסת)\s+2029|2029\s*·\s*BUILD/);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
      if (releaseSurfaces) {
        await page.goto(origin + "/world?view=live");
        const worldRow = page.locator("#world-public-updates [data-latest-ciphers]");
        await worldRow.scrollIntoViewIfNeeded();
        const worldCipher = worldRow.getByRole("link", { name: new RegExp(newest.title) });
        await worldCipher.waitFor();
        const workspaceHref = "/code?cipher=" + newest.slug + "&mode=classic";
        assert.equal(await worldCipher.getAttribute("href"), workspaceHref);
        await page.getByRole("button", { name: /^עכשיו(?: · \d+ חדשים)?$/ }).first().click();
        const nowRow = page.locator(".sod29-nowpub [data-latest-ciphers]");
        await nowRow.scrollIntoViewIfNeeded();
        const nowCipher = nowRow.getByRole("link", { name: new RegExp(newest.title) });
        await nowCipher.waitFor();
        assert.equal(await nowCipher.getAttribute("href"), workspaceHref);
        assert.equal(await nowRow.locator("[data-public-source-ref]").first().getAttribute("data-public-source-ref"), "els_records:" + newest.id);
        assert.equal(await worldRow.getByText("צופן שהוסר מהספרייה", { exact: true }).count(), 0);
        assert.equal(await nowRow.getByText("צופן שהוסר מהספרייה", { exact: true }).count(), 0);
        assert.deepEqual(engineRequests, [], "the library, Home, World and Now do not load the ELS engine");
        const exactRead = page.waitForRequest(request => {
          const url = new URL(request.url());
          return url.pathname === "/rest/v1/els_records" && url.searchParams.get("slug") === `eq.${newest.slug}`;
        });
        await nowCipher.click();
        await page.waitForURL(url => url.pathname + url.search === workspaceHref);
        await exactRead;
      } else {
        await page.locator("[data-home-cipher-window]").getByRole("link", { name: new RegExp(newest.title) }).click();
        await page.waitForURL("**/codes/" + newest.slug);
        await page.locator(".public-library29-detail").waitFor();
      }
      assert.deepEqual(errors, []);
      await context.close();
    }
  } finally {
    await browser.close();
    await server.close();
  }
});
