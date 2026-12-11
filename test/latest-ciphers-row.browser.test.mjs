import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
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
const image = readFileSync(new URL("../src/components/experience2029/media/els-reviewed-7018.webp", import.meta.url));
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

async function assertCardLayout(row, width) {
  const list = row.locator(".cipher-latest-list");
  const geometry = await list.evaluate(element => {
    const bounds = element.getBoundingClientRect();
    const cards = [...element.querySelectorAll(".cipher-latest-card")];
    const visible = cards.filter(card => {
      const box = card.getBoundingClientRect();
      return box.left >= bounds.left - 1 && box.right <= bounds.right + 1;
    });
    return {
      available: bounds.width,
      count: visible.length,
      cards: cards.map(card => {
        const image = card.querySelector(".cipher-card-art");
        const title = card.querySelector(".cipher-card-title");
        const time = card.querySelector("time");
        const hebrew = time.querySelector('[lang="he"]');
        const gregorian = time.querySelector('bdi[dir="ltr"]');
        return {
          overflow: card.scrollWidth > card.clientWidth + 1 || time.scrollWidth > time.clientWidth + 1,
          imageHeight: image.getBoundingClientRect().height,
          fit: getComputedStyle(image.querySelector("img")).objectFit,
          clamp: getComputedStyle(title).webkitLineClamp,
          hebrew: hebrew.textContent,
          gregorian: gregorian.textContent,
          dateRows: hebrew.getBoundingClientRect().bottom <= gregorian.getBoundingClientRect().top + 1,
        };
      }),
    };
  });
  if (width <= 430) assert.equal(geometry.count, geometry.available <= 308 ? 2 : 3, JSON.stringify(geometry));
  if (width >= 390 && width <= 430) assert.equal(geometry.count, 3, JSON.stringify(geometry));
  for (const card of geometry.cards) {
    assert.equal(card.overflow, false, JSON.stringify(geometry));
    assert.ok(card.imageHeight >= 62, JSON.stringify(card));
    assert.equal(card.fit, "contain");
    assert.equal(card.clamp, "2");
    assert.match(card.hebrew, /ה׳[\p{Script=Hebrew}״׳]+$/u);
    assert.match(card.gregorian, /^\d\d\.\d\d\.2026$/);
    assert.equal(card.dateRows, true);
  }
}

test("Home and the cipher library admit the same chronological shelf and refresh it from the shared reader", {
  skip: !available && "Browser tooling unavailable", timeout: 420000,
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
    const desktop = { options: { viewport: { width: 1440, height: 900 } }, theme: "dark", full: true };
    const profiles = releaseSurfaces ? [desktop, ...[320, 360, 390, 430].flatMap(width => ["light", "parchment", "dark"].map(theme => ({
      options: { viewport: { width, height: 844 }, isMobile: true, hasTouch: true }, theme, full: false,
    })))] : [desktop, { options: devices["Pixel 7"], theme: "light", full: true }];
    for (const { options, theme, full } of profiles) {
      const context = await browser.newContext({ ...options, reducedMotion: "reduce", serviceWorkers: "block" });
      await context.addInitScript(value => localStorage.setItem("sod2029:theme-preset", value), theme);
      const rows = [
        cipher(1, "צופן ותיק", "2026-10-01T10:00:00Z", { source: "admin", quality_stars: 5, updated_at: "2026-11-30T10:00:00Z" }),
        cipher(2, "צופן שהתווסף אחר כך", "2026-10-11T10:00:00Z"),
        cipher(3, "צופן מוסתר מהשורה", "2026-10-21T10:00:00Z", { home_hidden: true }),
        cipher(4, "צופן פרטי", "2026-10-22T10:00:00Z", { visibility: "private" }),
        cipher(5, "צופן בטיוטה", "2026-10-23T10:00:00Z", { status: "draft" }),
        cipher(7, "צופן שהוסר מהספרייה", "2026-11-28T10:00:00Z", { status: "hidden" }),
        cipher(8, "צופן נוסף עם כותרת עברית ארוכה במיוחד", "2026-09-25T10:00:00Z", { source: "admin" }),
      ];
      const requests = [], errors = [];
      await context.route("**/*", async route => {
        const req = route.request(), url = new URL(req.url()), accessor = url.searchParams;
        const respond = body => route.fulfill({ status: 200, json: body, headers: { "access-control-allow-origin": "*" } });
        if (url.origin === origin) {
          if (releaseSurfaces && req.isNavigationRequest() && ["/world", "/code", "/number/424"].includes(url.pathname)) {
            return route.fulfill({ response: await route.fetch({ url: origin + "/2029.html" }) });
          }
          return url.pathname.startsWith("/api/") ? respond({}) : route.continue();
        }
        if (url.hostname !== databaseHost) return route.abort();
        if (url.pathname.startsWith("/storage/")) return route.fulfill({ status: 200, contentType: "image/webp", body: image });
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
            || (field.startsWith("library_published_at") ? (b.library_published_at || "").localeCompare(a.library_published_at || "") : 0)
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
      const initial = ["צופן שהתווסף אחר כך", "צופן ותיק", "צופן נוסף עם כותרת עברית ארוכה במיוחד"];
      await page.goto(origin + "/2029");
      await page.locator("[data-home-living=opening]").waitFor();
      const shelf = page.locator("[data-home-living=ciphers]");
      assert.deepEqual(latestReads(), [], "the opening keeps the cipher reader deferred");
      await shelf.scrollIntoViewIfNeeded();
      await row.waitFor();
      assert.equal(await page.locator("[data-home-living=ciphers] [data-latest-ciphers]").count(), 1);
      await row.getByRole("heading", { name: releaseSurfaces ? "הצפנים האחרונים" : "הצפנים האחרונים שנוספו", exact: true }).waitFor();
      const before = await row.boundingBox();
      if (before.y >= options.viewport.height + 256) assert.deepEqual(latestReads(), [], "reading follows approach");
      await row.scrollIntoViewIfNeeded();
      await waitForName(initial[0]);
      assert.deepEqual(await names(), initial);
      assert.deepEqual(await dates(), ["2026-10-11T10:00:00Z", "2026-10-01T10:00:00Z", "2026-09-25T10:00:00Z"]);
      assert.equal(await row.locator("h2 img").getAttribute("src"), "/brand/2029/source-logos/els.webp");
      assert.match(await row.locator(".cipher-latest-image img").first().getAttribute("src"), /latest-shape-2/);
      assert.equal(await row.getByText("צופן המערכת", { exact: true }).count(), 2);
      assert.equal(await row.getByText("צופן חוקר", { exact: true }).count(), 1);
      assert.equal(latestReads().length, 1);
      const query = latestReads()[0];
      assert.equal(query.order, "library_published_at.desc.nullslast,created_at.desc.nullslast,id.desc");
      assert.equal(query.status, "eq.published");
      assert.equal(query.visibility, "eq.public");
      assert.equal(query.limit, "7");
      assert.equal(await page.locator("html").getAttribute("data-theme-2029"), theme);
      if (releaseSurfaces) await assertCardLayout(row, options.viewport.width);
      if (process.env.ELS_SCREENSHOT_DIR && options.viewport.width === 390) {
        await row.screenshot({ path: join(process.env.ELS_SCREENSHOT_DIR, `home-${theme}.png`) });
      }
      await row.getByRole("link", { name: "לספריית הצפנים" }).click();
      await page.waitForURL("**/codes");
      await page.getByLabel("מיון הספרייה").waitFor();
      await page.locator(".public-library29 [data-latest-ciphers]").scrollIntoViewIfNeeded();
      await waitForName(initial[0]);
      assert.deepEqual(await names(), initial);
      assert.deepEqual(latestReads()[1], query, "both surfaces use the identical reader");
      if (releaseSurfaces) await assertCardLayout(row, options.viewport.width);
      if (!full) {
        const publicCard = page.locator(".public-library29-card").filter({ hasText: initial[0] });
        assert.equal(await publicCard.locator(".cipher-card-date bdi").textContent(), "11.10.2026");
        await page.goto(origin + "/world?view=live");
        const worldRow = page.locator("#world-public-updates [data-latest-ciphers]");
        await worldRow.scrollIntoViewIfNeeded();
        await worldRow.getByText(initial[0], { exact: true }).waitFor();
        await assertCardLayout(worldRow, options.viewport.width);
        await page.goto(origin + "/world?view=explore&kind=ciphers");
        const worldShelf = page.getByRole("region", { name: "צפנים שפורסמו", exact: true });
        const worldCard = worldShelf.locator(".sod29-world-kind-card").filter({ hasText: initial[0] });
        await worldCard.waitFor();
        assert.equal(await worldCard.locator(".cipher-card-date bdi").textContent(), "11.10.2026");
        assert.match(await worldCard.locator(".cipher-card-art img").getAttribute("src"), /latest-shape-2/);
        assert.equal(await worldCard.evaluate(card => card.scrollWidth <= card.clientWidth + 1), true);
        assert.deepEqual(engineRequests, [], "reading shelves never starts the cipher engine");
        await page.goto(origin + "/code");
        await page.getByRole("heading", { name: "הצופן התנ״כי", exact: true }).waitFor();
        const cipherRow = page.locator(".els29-unified-opening .els29-recent");
        await cipherRow.getByText(initial[0], { exact: true }).waitFor();
        await assertCardLayout(cipherRow, options.viewport.width);
        if (process.env.ELS_SCREENSHOT_DIR && options.viewport.width === 390) {
          await cipherRow.screenshot({ path: join(process.env.ELS_SCREENSHOT_DIR, `cipher-${theme}.png`) });
        }
        assert.deepEqual(errors, []);
        await context.close();
        continue;
      }
      await page.getByLabel("מיון הספרייה").selectOption("rarity");
      await page.waitForURL("**/codes?sort=rarity");
      assert.deepEqual(await names(), initial, "library sort does not change the latest row");

      const newest = cipher(6, "צופן חדש מהמאגר", "2026-08-02T10:00:00Z", { quality_stars: 1, author_name: "חוקר לדוגמה", library_published_at: "2026-11-25T10:00:00Z" });
      rows.push(newest);
      await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
      await waitForName(newest.title);
      assert.deepEqual(await names(), [newest.title, ...initial]);
      await page.goto(origin + "/2029");
      await shelf.scrollIntoViewIfNeeded();
      await waitForName(newest.title);
      await row.scrollIntoViewIfNeeded();
      assert.deepEqual(await names(), [newest.title, ...initial]);
      assert.equal((await dates())[0], newest.library_published_at);
      assert.equal(await row.getByText("חוקר לדוגמה", { exact: true }).count(), 1);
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
        await page.goto(origin + "/number/424");
        const numberLibrary = page.getByRole("button", { name: /פתח ספריית צפנים שמורים/ });
        await numberLibrary.waitFor({ timeout: 15000 });
        assert.equal(await page.locator(".cipher-card-art").count(), 0, "the Number page links to the shelf instead of embedding it");
        await numberLibrary.click();
        await page.waitForURL(url => url.pathname === "/code" && url.searchParams.get("library") === "public");
        await page.locator(".els29-library .els29-library-card .cipher-card-date").first().waitFor();
      } else {
        await row.getByRole("link", { name: new RegExp(newest.title) }).click();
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
