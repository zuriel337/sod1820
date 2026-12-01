const { test, expect } = require("@playwright/test");
const { mkdirSync } = require("node:fs");
const { join } = require("node:path");

// Existing World routes, deterministic public-reader responses, no external traffic.
const base = new URL(process.env.WORLD_ROYAL_LOCAL_URL || "http://127.0.0.1:4173");
const api = "https://linswmnnkjxvweumprav.supabase.co";
const sourceId = "2835b05e-e3c8-4d37-baad-47a495ae1b74";
const findingId = "45a4bd7e-95ef-48ef-982c-5c5dffdbd1df";
const date = "2026-08-23T10:34:19Z";
const publicSource = {
  id: sourceId, status: "live", created_at: date, credit: "צבי (OPOC)",
  text: "הודעת מקור לבדיקה. את אליה הנביא לפני = 685. זו שורת ההסבר של הכותב, ובה נשמר הסדר המקורי של המילים.",
};
const publicFinding = {
  id: findingId, kind: "fact", status: "approved", privacy_scope: "public", created_at: date,
  statement: "את אליה הנביא לפני = 685", terms: ["את אליה הנביא לפני"], value: 685,
  contributor: "צבי (OPOC)", source_ref: "channel_updates:" + sourceId, engine_verified: true,
  engine_detail: { verification_state: "match", claimed_expression: "את אליה הנביא לפני", claimed_method: "רגיל", engine_result: 685 },
};
const topics = [
  { id: "topic-1", slug: "acceptance-convergence", title: "התכנסות לבדיקת קבלה",
    status: "approved", quality: 4, meter_score: 73, highlight_numbers: [233], numbers: [233, 685], approved_at: date },
  { id: "topic-2", slug: "acceptance-topic", title: "נושא לבדיקת קבלה",
    status: "approved", quality: 0, meter_score: null, numbers: [], approved_at: date },
];
const cipher = { id: "cipher-1", slug: "acceptance-cipher", title: "גילוי צופן לבדיקת קבלה", search_term: "עץ החיים",
  status: "published", visibility: "public", scope: "torah", skip_distance: 9, created_at: date };
const language = { id: "language-1", hebrew: "כהן", foreign_word: "priest", lang: "en", relationship_type: "תרגום",
  status: "approved", human_verified: true, translation_source: "מקור תרגום לבדיקה", gematria_he: 75, method: "Reverse Ordinal" };

const orbit = [
  ["calculation", "def850a5-f5eb-485c-a3c4-45923b16a283", "חיים וחכם בשתי שיטות"],
  ["numeric-relation", findingId, "שלושה ביטויים בגימטריה 685"],
  ["anagram", "42ee7d01-16be-4469-963c-a7c9a332e678", "כפרת ופרכת"],
  ["symmetry", "c2eaec59-0a50-4ab6-93ab-6597e4423266", "שתי דרכים להגיע ל־1820"],
  ["verse", "c8dc9f5a-8449-4bca-ac0f-21bf631699d7", "פסוק בתהילים בגימטריה 677"],
];

test.use({ serviceWorkers: "block", reducedMotion: "reduce" });

async function fixtures(context, preset) {
  await context.addInitScript(theme => {
    localStorage.setItem("sod2029:theme-preset", theme);
    sessionStorage.setItem("sod_guest_signup_popup_dismissed", "1");
  }, preset);
  await context.routeWebSocket(/.*/, socket => socket.close());
  await context.route("**/*", async route => {
    const url = new URL(route.request().url());
    const method = route.request().method();
    if (url.origin === base.origin && ["GET", "HEAD"].includes(method)) return route.continue();
    if (url.origin !== api) return route.abort("blockedbyclient");
    let json = [];
    if (url.pathname === "/rest/v1/rpc/lang_links_list" && method === "POST") json = [language];
    if (method === "GET") {
      const id = url.searchParams.get("id");
      if (url.pathname.endsWith("/channel_updates") && id === "eq." + sourceId) json = [publicSource];
      if (url.pathname.endsWith("/research_objects") && id === "eq." + findingId) json = [publicFinding];
      if (url.pathname.endsWith("/els_records") && url.searchParams.get("status") === "eq.published") json = [cipher];
      if (url.pathname.endsWith("/topic_cards_public")) json = topics;
    }
    return route.fulfill({ status: 200, json, headers: { "access-control-allow-origin": "*" } });
  });
}

async function centered(card) {
  await expect(card).toBeVisible();
  await expect(card).toHaveCSS("text-align", "center");
  await expect.poll(() => card.evaluate(el => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
}

async function usesPalette(mark, token) {
  const colors = await mark.evaluate((el, role) => {
    const probe = document.createElement("span");
    probe.style.color = `var(${role})`;
    el.append(probe);
    const result = [getComputedStyle(el).color, getComputedStyle(probe).color];
    probe.remove();
    return result;
  }, token);
  expect(colors[0]).toBe(colors[1]);
}

async function balanced(row) {
  await expect(row).toHaveCSS("justify-content", "center");
  const shift = await row.evaluate(el => {
    const items = Array.from(el.children).map(child => child.getBoundingClientRect()).filter(r => r.width && r.height);
    const left = Math.min(...items.map(r => r.left)), right = Math.max(...items.map(r => r.right));
    const row = el.getBoundingClientRect();
    return Math.abs((left + right) - (row.left + row.right)) / 2;
  });
  expect(shift).toBeLessThanOrEqual(2);
}

async function belowHeader(card) {
  await expect.poll(() => card.evaluate(el => el.getBoundingClientRect().top
    - document.querySelector(".sod29-header").getBoundingClientRect().bottom)).toBeGreaterThanOrEqual(0);
}

const captureDir = process.env.WORLD_ROYAL_CAPTURES;
async function capture(card, name, preset, width) {
  if (!captureDir || ![390, 1440].includes(width)) return;
  mkdirSync(captureDir, { recursive: true });
  await card.screenshot({ path: join(captureDir, `${name}-${preset}-${width}.png`) });
}

for (const preset of ["light", "parchment", "dark"]) for (const width of [320, 360, 390, 1440]) {
  test(`World Royal research families · ${preset} ${width}px`, async ({ page, context }) => {
    await page.setViewportSize({ width, height: 900 });
    await fixtures(context, preset);
    const view = path => page.goto(new URL(path, base).href, { waitUntil: "domcontentloaded" });
    for (const [family, id, title] of orbit) {
      await view(`/world?orbit=${id}#world-orbit-finding-${id}`);
      await expect(page.locator("html")).toHaveAttribute("data-theme-2029", preset);
      const card = page.locator(`article[data-world-research-front="${family}"]`);
      await centered(card);
      await expect(card.locator("h2")).toHaveText(title);
      await expect(card.locator("details")).not.toHaveAttribute("open", "");
      for (const row of await card.locator(".sod29-treasury-evidence").all()) await balanced(row);
      await balanced(card.locator(".r29-btn-group"));
      const gold = card.locator('a[data-world-research-tone="calculation"]').first();
      if (["calculation", "numeric-relation", "verse"].includes(family)) {
        await expect(gold).toBeVisible();
        await expect(gold).toHaveAttribute("aria-label", /חישוב מאומת/);
        await usesPalette(gold, "--s29-brand-gold");
      } else {
        await expect(card.locator('a[data-world-research-tone="calculation"]')).toHaveCount(0);
        const phrase = card.locator('[data-world-research-tone="phrase"]').first();
        await expect(phrase).toBeVisible();
        await usesPalette(phrase, "--s29-accent-text");
      }
      await capture(card, family, preset, width);
    }

    await view(`/world?orbit=${findingId}`);
    const orbitCard = page.locator(`#world-orbit-finding-${findingId}`);
    const gold = orbitCard.locator('a[data-world-research-tone="calculation"]').first();
    await gold.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("dialog").filter({ hasText: "את אליה הנביא לפני" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(gold).toBeFocused();
    await orbitCard.getByRole("link", { name: "הודעת המקור", exact: true }).click();
    const source = page.locator(`[data-exact-source-state="ready"][data-world-reader-source="channel_updates:${sourceId}"]`);
    await centered(source);
    await belowHeader(source);
    await expect(source.locator(".sod29-world-source-prose")).toHaveCSS("text-align", "start");
    await expect(source.locator(".sod29-world-source-prose")).toContainText(publicSource.text);
    await expect(source.locator('.sod29-world-source-prose [data-world-research-tone]')).toHaveCount(0);
    await capture(source, "source", preset, width);
    await source.getByRole("link", { name: "חזרה למקום הקריאה" }).click();
    await expect(page).toHaveURL(new RegExp("#world-orbit-finding-" + findingId + "$"));
    await centered(orbitCard);

    await view("/world?orbit=a79afbf4-0b2d-416e-a695-162da2158fbd");
    const review = page.locator("article[data-world-research-front=numeric-relation]");
    await expect(review.locator('[data-world-research-tone="pending"]')).toHaveText("השוואה דורשת אימות");
    await expect(review.locator('a[data-world-research-tone="calculation"]')).toHaveCount(0);

    await view("/world?finding=" + findingId);
    const detail = page.locator("[data-world-public-finding]");
    await centered(detail);
    await belowHeader(detail);
    await expect(detail.locator("h2")).toHaveText(publicFinding.statement);
    await expect(detail.locator("h2 a[data-world-research-tone=calculation]")).toBeVisible();
    await expect(detail.getByLabel("מדדי ממצא נפרדים")).toBeHidden();
    await expect(detail.locator(".k29-rate-bar")).toHaveCount(0);
    await detail.getByText("ראיות, אימות והקשר", { exact: true }).click();
    await expect(detail.getByLabel("מדדי ממצא נפרדים")).toBeVisible();

    await view("/world?view=explore&kind=languages");
    const bridge = page.locator('[data-world-research-front="language"]');
    await centered(bridge);
    await expect(bridge.locator("strong [data-world-research-tone=phrase]")).toHaveCount(2);
    await expect(bridge.locator('[data-world-research-tone="calculation"]')).toHaveCount(0);
    await bridge.locator("summary").click();
    await expect(bridge.getByText(/מקור תרגום לבדיקה/)).toBeVisible();
    await capture(bridge, "language", preset, width);

    await view("/world?view=explore&kind=ciphers");
    const cipherCard = page.locator('[data-world-research-front="cipher"]');
    await centered(cipherCard);
    await expect(cipherCard.locator("strong")).toHaveText("עץ החיים");
    await balanced(cipherCard.locator(".sod29-actions"));
    await expect(cipherCard.getByRole("link", {name: "פתיחת הצופן"})).toHaveAttribute("href", "/codes/acceptance-cipher");
    await cipherCard.locator("summary").click();
    await expect(cipherCard.getByText(/דילוג 9/)).toBeVisible();
    await capture(cipherCard, "cipher", preset, width);

    await view("/world?view=connections");
    const convergence = page.locator('[data-world-research-front="convergence"]').filter({hasText: topics[0].title});
    await centered(convergence);
    await expect(convergence.locator(".k29-num.is-l1")).toHaveText("233");
    await expect(convergence.locator(".k29-rate-v")).toHaveText("73");
    await expect(convergence.locator(".k29-rate-row")).toHaveCSS("justify-content", "center");
    const ordinaryTopic = page.locator('[data-world-research-front="convergence"]').filter({hasText: topics[1].title});
    await expect(ordinaryTopic.locator(".k29-rate-bar")).toHaveCount(0);
    await expect(ordinaryTopic.getByText("לא דורג", { exact: true })).toBeVisible();
    await capture(convergence, "convergence", preset, width);
  });
}
