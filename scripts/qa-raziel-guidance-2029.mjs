import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { publicPostHref } from "../src/lib/publicPostUrls.js";
import { startFixture } from "../test/helpers/authBrowserFixture.mjs";

const { chromium, devices } = createRequire(import.meta.url)("playwright");
const output = resolve(process.env.GUIDANCE_EVIDENCE_DIR || "dist/guidance-evidence");
await mkdir(output, { recursive: true });
const source = { id: 337, slug: "guidance-fixture", title: "מקור לתרגול", source: "wp",
  excerpt: "טקסט דוגמה בלבד", content: "<p>טקסט דוגמה בלבד</p>", date: "2026-10-15T12:00:00Z", tags: [] };
const finding = { id: "55555555-5555-4555-8555-000000000001", created_at: "2026-11-10T10:00:00Z",
  kind: "observation", statement: "ממצא ציבורי מתוך מקור לתרגול", source_ref: "posts:337", source: "wordpress",
  contributor: "כותב לדוגמה", status: "approved", privacy_scope: "public",
  meta: { ext: { presentation: { statement_role: "research_statement" } } } };
const flags = ["lock_world", "lock_els", "lock_raziel_site", "lock_number"].map(key =>
  ({ key, enabled: key === "lock_raziel_site", mode: "all" }));
const traffic = [];
const fixture = await startFixture({ supabase: ({ url, method, headers }) => {
  if (method !== "GET" && method !== "HEAD") traffic.push(url.pathname);
  let rows;
  if (url.pathname === "/rest/v1/rpc/fn_method_profile") rows = [
    { method_key: "רגיל", display_label: "רגיל", computed_value: 376, lifecycle_active: true },
  ];
  if (url.pathname === "/rest/v1/site_flags") rows = flags;
  const readsFinding = url.pathname === "/rest/v1/research_objects"
    && url.searchParams.get("status") !== "eq.candidate";
  if (readsFinding || url.pathname === "/rest/v1/world_contributor_research_v1") rows = [finding];
  if (url.pathname === "/rest/v1/posts" && url.searchParams.get("id") === "eq.337") rows = [source];
  if (!rows) return null;
  return { body: headers.accept?.includes("vnd.pgrst.object") ? rows[0] : rows };
} });
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  args: fixture.chromiumArgs, env: fixture.browserEnv,
});
const evidence = [];
try {
  for (const [name, profile] of [["phone", devices["Pixel 7"]], ["desktop", { viewport: { width: 1440, height: 900 } }]]) {
    const context = await browser.newContext({ ...profile, locale: "he-IL", reducedMotion: "reduce" });
    try {
      const page = await context.newPage();
      page.setDefaultTimeout(12_000);
      const guide = page.locator("[data-raziel-guide]");
      async function visit(path) {
        await page.goto(fixture.origin + path, { waitUntil: "domcontentloaded" });
      }
      async function start(title) {
        await visit("/gematria");
        await page.getByRole("button", { name: "פתח הדרכה עם רזיאל" }).click();
        const menu = page.getByRole("region", { name: "הדרכה חיה עם רזיאל" });
        assert.equal(await page.getByRole("textbox", { name: "שאלה לרזיאל" }).count(), 0, "the guest chat stays closed");
        await menu.getByRole("button", { name: title, exact: true }).click();
        await guide.waitFor();
      }
      async function capture(id) {
        const file = name + "-" + id + ".png";
        assert.equal(await guide.evaluate(node => node.scrollWidth > node.clientWidth + 1), false, "no guide overflow");
        await page.screenshot({ path: resolve(output, file), animations: "disabled" });
        evidence.push({ profile: name, frame: id, file });
      }
      const next = () => guide.getByRole("button", { name: "להמשך", exact: true }).click();
      const firstAsset = fixture.state.assets.length;
      await visit("/gematria");
      await page.getByRole("heading", { name: /מחשבון גימטריה מקצועי/ }).waitFor();
      assert.equal(fixture.state.assets.slice(firstAsset).some(({ path }) => /RazielGuidance2029/.test(path)), false, "entry stays lazy");
      await start("חישוב גימטריה");
      await guide.getByRole("button", { name: "הצבע על הפעולה" }).click();
      const input = page.getByRole("textbox", { name: "שם, מילה או ביטוי", exact: true });
      assert.equal(await input.evaluate(el => el === document.activeElement), true);
      await input.fill("שלום");
      await next();
      await guide.getByText("פותחים את החישוב").waitFor();
      await guide.getByRole("button", { name: "הצבע על הפעולה" }).click();
      await capture("gematria");
      await next();
      await guide.getByText("החישוב בידיכם").waitFor();

      await start("חיפוש ושמירת צופן");
      await page.getByRole("button", { name: "חפש", exact: true }).waitFor();
      await capture("cipher-search");
      await guide.getByRole("button", { name: "תרגל שמירה עם דוגמה" }).click();
      await guide.getByRole("textbox", { name: "מה ראיתם בצופן?" }).fill("דוגמה סינתטית");
      await guide.getByRole("button", { name: "שמור בתרגול", exact: true }).click();
      await guide.getByRole("status").filter({ hasText: "התרגול נשמר בלשונית." }).waitFor();
      await guide.getByRole("button", { name: "פתח את התרגול השמור" }).click();
      await guide.getByText("דוגמה סינתטית", { exact: true }).waitFor();
      await capture("cipher-save");
      assert.ok(traffic.every(path => !/save_els|ai-analyze|research-run/.test(path)));

      await start("העולם, הממצא והמקור");
      await next();
      await guide.getByText("בוחרים ממצא").waitFor();
      await guide.getByRole("button", { name: "הצבע על הפעולה" }).click();
      await page.locator("[data-raziel-guide-target]").click();
      await page.locator("[data-world-public-finding]").waitFor();
      await guide.getByRole("link", { name: "פתח את המקור" }).waitFor();
      await guide.scrollIntoViewIfNeeded();
      await guide.getByRole("button", { name: "הצבע על הפעולה" }).click();
      await capture("world");
      const opened = context.waitForEvent("page", { timeout: 12_000 });
      await guide.getByRole("link", { name: "פתח את המקור" }).click();
      const sourcePage = await opened;
      await sourcePage.waitForURL(fixture.origin + publicPostHref(source));
      await sourcePage.close();
      await guide.getByText("המקור נפתח", { exact: true }).waitFor();
      console.log("PASS", name, "gematria, cipher practice, World → finding → source");
    } finally {
      await context.close();
    }
  }
} finally {
  await browser.close();
  await fixture.close();
  await writeFile(resolve(output, "browser-frames.json"), JSON.stringify(evidence, null, 2) + "\n");
}
