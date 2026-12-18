import test, { after } from "node:test";
import assert from "node:assert/strict";
import { readFile, rm } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";
import React from "react";
import Renderer, { act } from "react-test-renderer";
import { postRowToWorldUpdate } from "../src/lib/research/worldDiscoveryStream.js";
import { publicGalleryToSystemItem, publicCipherToSystemItem } from "../src/lib/research/systemFeedPublicSources2029.js";
import { groupRowToWorldUpdate } from "../src/lib/research/worldGroupSource.js";

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const source = await readFile(new URL("../src/components/experience2029/HomeComposition2029.jsx", import.meta.url), "utf8");
const components = source.slice(source.indexOf("function HomeOpening"), source.indexOf("// \"פוסטים אחרונים\": the newest public Posts"));
const outfile = resolve(`.test-home-live-updates-${process.pid}.mjs`);
await build({ stdin: { contents: `
  import React, { useEffect } from 'react';
  import NavigationIcon2029 from './src/components/experience2029/NavigationIcon2029.jsx';
  import BuildingSignupNote2029 from './src/components/experience2029/BuildingSignupNote2029.jsx';
  import { recordTimeLabel } from './src/lib/relativeTime2029.js';
  import { HOME_FIRST_WORDS } from './src/lib/homePublicWords2029.js';
  import { Link } from 'react-router-dom';
  // The opening's search and gematria line have their own tests (home-search / home-gematria-line); here they are inert slots so this test keeps checking only the order and the live updates.
  const HomeSearch2029 = () => React.createElement('form', { className: 'h29-royal-search', role: 'search', action: '/2029/posts', method: 'get' }, React.createElement('input', { name: 'q' }));
  const HomeGematriaLine2029 = () => null;
  ${components}
  export { HomeOpening, HomeEntryBand, BuildingSignupNote2029 };
  export { default as Latest, LeadUpdate, HomeLatestFront2029, postLatestModels2029, homeFrontRows } from './src/components/experience2029/PostLatestUpdates2029.jsx';
  export { SystemFeedContext2029 } from './src/components/experience2029/systemFeedContext2029.js';
`, loader: "jsx", resolveDir: process.cwd() }, bundle: true, platform: "node", format: "esm", outfile, external: ["react"],
  loader: { ".css": "empty", ".js": "jsx" }, define: { "import.meta.env": "{}" },
  plugins: [{ name: "router-link-stub", setup(b) {
    b.onResolve({ filter: /^react-router-dom$/ }, () => ({ path: "link", namespace: "stub" }));
    b.onLoad({ filter: /.*/, namespace: "stub" }, () => ({ contents: "import React from 'react'; export const Link = ({to, ...props}) => React.createElement('a', {...props, href:to});", loader: "js", resolveDir: process.cwd() }));
  } }] });
const { HomeOpening, HomeEntryBand, Latest, LeadUpdate, HomeLatestFront2029, SystemFeedContext2029, BuildingSignupNote2029, postLatestModels2029, homeFrontRows } = await import(pathToFileURL(outfile));
after(async () => { await rm(outfile, { force: true }); });

const NOW = Date.now();
const iso = h => new Date(NOW - h * 3600000).toISOString();
const post = (id, hours, extra = {}) => postRowToWorldUpdate({ id, slug: `p-${id}`, title: `פוסט ${id}`, categories: [], tags: [], author: null,
  source: "sod1820", wp_id: 50000 + id, home_hidden: false, date: iso(hours), created_at: iso(hours), modified: iso(hours), ...extra });
const imageId = "10000000-0000-4000-8000-000000000001";
const gallery = (hours, extra) => publicGalleryToSystemItem({ id: imageId, image_url: "https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/g1.jpg",
  name: "תמונה מזרם המציאות", source: "update", published: 1, min_tier: 0, curator_hidden: false, stream_at: iso(hours), created_at: iso(hours), wp_gallery_id: 7, ...extra });
const group = hours => groupRowToWorldUpdate({ id: "20000000-0000-4000-8000-000000000001", body: "הודעת מקור", created_at: iso(hours),
  contributor_slug: "tzvi-opoc", contributor_name: "צבי", group_proof: true, proof_basis: "verified_phone_unique" });
const entries = root => root.root.findAll(node => node.type === "li" && node.props["data-home-update-item"]);
const ids = root => entries(root).map(node => node.props["data-home-update-item"]);
const mount = async node => { let root; await act(async () => { root = Renderer.create(node); }); return root; };
const render = (items, props = {}, feed = {}) => mount(React.createElement(SystemFeedContext2029.Provider,
  { value: { loading: false, items, ...feed } }, React.createElement(Latest, props)));

test("Home and Post share ten unique public occurrences, one chronology and the same dates", async () => {
  const items = [gallery(2), group(1), ...Array.from({ length: 15 }, (_, i) => post(i + 1, i + 3))];
  const home = await render(items, { home: true, onOpenNow: () => {} });
  const end = await render(items, { postId: 1 });
  assert.equal(ids(home).length, 10);
  assert.equal(new Set(ids(home)).size, 10);
  assert.deepEqual(ids(end).slice(0, 9), ids(home).filter(id => id !== "post:1"));
  const first = entries(home)[0];
  assert.equal(first.findByType("a").props.href, `#reality-image-${imageId}`);
  assert.match(entries(end)[0].findByType("a").props.href, new RegExp(imageId));
  const label = first.findByType("time").children.join("");
  assert.match(label, /ה׳תש[א-ת״]+ · \d{2}\.\d{2}\.\d{4} · לפני שעתיים/);
  assert.equal(entries(end)[0].findByType("time").children.join(""), label);
  assert.equal(first.findAllByType("img").some(img => /g1\.jpg/.test(img.props.src)), true);
  assert.equal(home.root.findAll(n => n.props["data-home-open-now"] === "true").length, 1);
  for (const root of [home, end]) await act(async () => root.unmount());
});

test("publication or proven edit controls ranking. A pin, ordinary modification, import, future, and thread cannot jump the queue", () => {
  const edited = post(2, 100);
  const edit = { eventKey: "posts:2:update:one", at: iso(3), targetHref: "/post/p-2#one" };
  const hiddenCipher = { id: "cipher:8", kind: "source", sourceKind: "public_cipher", publicState: "private", sourcePublishedAt: iso(1), at: iso(1), href: "/codes/hidden", label: "מוסתר" };
  const items = [
    post(1, 1.5), { ...edited, sourceUpdate: edit }, { ...post(3, 20, { modified: iso(0.1) }), pinned: true, title: "ישן" },
    post(4, 0.5, { date: null }), gallery(0.5, { stream_at: null }), group(1), hiddenCipher, post(5, -1),
    post(6, 5, { categories: ["צפונות בתורה"] }), post(7, 6, { tags: ["מה קורה הבורא"], author: "אלון לוי" }),
  ].filter(Boolean);
  const models = postLatestModels2029({ items }, null);
  assert.deepEqual(models.map(model => model.id), ["post:1", "post:2", "post:6", "post:7", "post:3"]);
  assert.equal(models[1].href, edit.targetHref);
  assert.equal(models[1].updated, true);
  assert.equal(models[2].typeLabel, "צופן שפורסם");
  assert.equal(models[3].seriesLabel, "מה קורה הבורא");
  assert.ok(models.every(model => !model.pinned));
});

test("load and accessibility reserve ten rows. A closed World keeps only admitted posts", async () => {
  const loading = await render([], { home: true, postsOnly: true }, { loading: true });
  assert.equal(loading.root.findAllByType("li").length, 10);
  assert.match(loading.root.findByProps({ role: "status" }).children.join(""), /טוען/);
  await act(async () => loading.unmount());
  const closed = await render([post(1, 4), gallery(1)], { home: true, postsOnly: true });
  assert.deepEqual(ids(closed), ["post:1"]);
  await act(async () => closed.unmount());
});

// 2.12.2026 (337, the Home order from the Legacy structure, approved by ZURIEL): the statistics come before the collapsed "עוד באתר", which holds the October entry; the rest of the order is unchanged.
test("opening, shared updates, complete editorial gates, bottom statistics and one newsletter remain in order", async () => {
  const opening = await mount(React.createElement(HomeOpening));
  assert.equal(opening.root.findByType("form").props.action, "/2029/posts");
  assert.equal(opening.root.findByType("input").props.name, "q");
  await act(async () => opening.unmount());
  const body = source.slice(source.indexOf('data-experience-capability="home-composition"'));
  const order = ["<HomeOpening", "<PostLatestUpdates2029 home", "<HomeFlagshipRegion", 'title="אוצר המלוכה"',
    "<SiboniGate50HomeCard2029", '<Section title="הצופן התנ״כי"', "<HomeEntryBand", "{living ? null : <HomeOtherSeries", '<Reveal id="story"',
    '<Reveal id="arrivals"', '<Section title="אור הגאולה"', 'data-home-pulse-statistics', 'data-home-more="true"', '<Section title="שביעי באוקטובר"', 'data-home-newsletter="end"'].map(marker => body.indexOf(marker));
  assert.ok(order.every((found, i) => found > (order[i - 1] || 0)), order.join(","));
  assert.equal((body.match(/<NewsletterSignup2029 \/>/g) || []).length, 1);
  assert.match(body, /summaryAdmitted \? <NowPulseLineSlot2029/);
  assert.match(body, /discoveryAdmitted \? <Suspense/);
});

test("the construction note and its sign-up button are ONE shared component with the exact approved wording; entrances: Beit Midrash and the life-journey promo link only while open; a closed gate shows its true state", async () => {
  let root, pressed = 0;
  await act(async () => { root = Renderer.create(React.createElement(BuildingSignupNote2029, { scope: "home", onSignup: () => { pressed += 1; } })); });
  const note = root.root.findAll(node => node.props["data-building-note"] === "home")[0];
  assert.equal(note.props.role, "note");
  const text = note.findAll(node => node.type === "p").map(node => node.children.join("")).join(" ");
  assert.equal(text, "האתר בבנייה. אנחנו מוסיפים תכנים ופותחים אזורים חדשים. ייתכנו תקלות זמניות.");
  const nowNote = await mount(React.createElement(BuildingSignupNote2029, { scope: "now" }));
  assert.equal(nowNote.root.findByType("p").children.join(""), "האתר נבנה מבפנים. המערכת מתפתחת ומתחדשת כל הזמן. במהלך הבנייה ייתכנו תקלות זמניות. הצטרפו אלינו וקבלו עדכונים על חידושים ופתיחת אזורים נוספים.");
  await act(async () => nowNote.unmount());
  const button = note.findAllByType("button");
  assert.equal(button.length, 1); assert.equal(button[0].children.join(""), "הרשמה לעדכונים");
  await act(async () => { button[0].props.onClick(); });
  assert.equal(pressed, 1, "on the Home the button leads to the existing sign-up section; this component subscribes nobody and reports no success");
  await act(async () => { root.unmount(); });
  await act(async () => { root = Renderer.create(React.createElement(HomeEntryBand, { journeyLocked: false, midrashOpen: true })); });
  const link = key => root.root.findAll(node => node.props["data-home-entry"] === key && node.type === "a")[0];
  assert.equal(link("beit-midrash").props.href, "/beit-midrash");
  assert.equal(link("life-journey").props.href, "/2029/journey");
  assert.equal(root.root.findAll(node => node.props["data-home-entry"] === "construction").length, 0, "the construction note is not repeated in the band");
  await act(async () => { root.unmount(); });
  await act(async () => { root = Renderer.create(React.createElement(HomeEntryBand, { journeyLocked: true, midrashOpen: false })); });
  assert.equal(link("beit-midrash"), undefined); assert.equal(link("life-journey"), undefined);
  const closed = root.root.findAll(node => node.props["aria-disabled"] === "true");
  // ZURIEL 18.11.2026: Life Journey appears once on Home; while it is locked only the "כלים וכניסות" tile names it,
  // so the band keeps just the closed Beit Midrash gate.
  assert.equal(closed.length, 1);
  assert.equal(root.root.findAll(node => node.props["data-home-entry"] === "life-journey").length, 0);
  assert.match(closed.map(node => JSON.stringify(node.children.map(child => typeof child === "string" ? child : child.children?.join("")))).join(" "), /בבנייה/);
  await act(async () => { root.unmount(); });
});

test("Reality Map has a standalone section and receives no placement priority", async () => {
  const map = { ...post(9, 50, { tags: ["מפת המציאות"] }), pinned: true };
  const home = await render([map, post(8, 1)], { home: true });
  assert.deepEqual(ids(home), ["post:8", "post:9"]);
  assert.doesNotMatch(source, /HomePinnedLead|data-home-pinned|h29-pinlead/);
  assert.match(source, /<HomeFlagshipRegion state=\{seriesState\}/);
  await act(async () => home.unmount());
});

test("equal public timestamps have a stable identity order. A published Zvi post passes while the raw group message stays in Now", () => {
  const zvi = post(7, 4, { author: "צבי אופוק" });
  const second = post(8, 4);
  const repeat = { ...zvi, id: "post:9" };
  const actual = postLatestModels2029({ items: [second, repeat, group(1), zvi] });
  assert.deepEqual(actual.map(model => model.id), ["post:7", "post:8"]);
  assert.ok(actual[0].byline.includes("צבי אופוק"));
});

const videoSlug = "government-38-sworn-in-hints-20261210";
const videoPost = post(71, 1, { slug: videoSlug, tags: ["סרט"], categories: ["וידאו"], image_url: "https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/cover.jpg" });
const sourcePost = post(5107, 50, { slug: "sharshar-elections-redemption-hints-draft", tags: ["סרט"], categories: ["וידאו"] });

test("living Home retains seven Posts including one lead plus two distinct library publications even after a busy week", async () => {
  const posts = Array.from({ length: 24 }, (_, i) => post(i + 1, i + 2));
  const ciphers = [1, 2, 3].map(i => publicCipherToSystemItem({
    id: "30000000-0000-4000-8000-00000000000" + i, title: "צופן " + i, slug: "cipher-" + i, created_at: iso(90 + i),
    library_published_at: iso(50 + i), visibility: "public", status: "published", home_hidden: false,
  }));
  const feed = { siteUpdateItems: [videoPost, videoPost, ...posts, gallery(30), ...ciphers, ...ciphers, group(1)] };
  const root = await mount(React.createElement(SystemFeedContext2029.Provider, { value: feed }, React.createElement(HomeLatestFront2029)));
  const lead = root.root.findByProps({ "data-home-update-lead": "post:71" });
  assert.equal(lead.findByType("a").props.href, "/post/" + videoSlug + "#eizenkot-cipher-20261212");
  assert.equal(root.root.findAllByType("video").length, 0);
  assert.equal(root.root.findAllByProps({ "data-home-update-item": "post:71" }).length, 1);
  assert.deepEqual(ids(root), [...posts.slice(0, 6), ...ciphers.slice(0, 2)].map(item => item.id));
  assert.equal(entries(root).at(-1).findByType("img").props.src, "/brand/2029/source-logos/els.webp");
  assert.equal(entries(root).at(-1).findByType("a").props.href, "/codes/cipher-2");
  await act(async () => root.root.findByProps({ "data-post-latest-more": "true" }).props.onClick());
  assert.equal(ids(root).length, 19);
  assert.equal(new Set(ids(root)).size, 19);
  await act(async () => root.unmount());
});

test("a picture added to the reality stream in the last day leads the living Home; after a day it returns to time order (ZURIEL 18.12.2026)", async () => {
  const posts = Array.from({ length: 8 }, (_, i) => post(i + 1, i + 2));
  const render = async items => {
    const root = await mount(React.createElement(SystemFeedContext2029.Provider, { value: { siteUpdateItems: items } }, React.createElement(HomeLatestFront2029)));
    const lead = root.root.findAllByProps({ "data-home-update-lead": "gallery:" + imageId }).length;
    const all = ids(root);
    await act(async () => root.unmount());
    return { lead, all };
  };
  const fresh = await render([...posts, gallery(1)]);
  assert.equal(fresh.lead, 1, "the fresh picture is the large lead");
  assert.equal(fresh.all.includes("gallery:" + imageId), false, "and is not repeated in the rows");
  assert.equal(fresh.all.length, 7);
  const old = await render([...posts, gallery(30)]);
  assert.equal(old.lead, 0, "after a day the picture no longer leads");
  assert.equal(old.all.includes("gallery:" + imageId), false);
  const models = postLatestModels2029({ siteUpdateItems: [...posts, gallery(1), gallery(30)] }, null, { living: true });
  assert.equal(homeFrontRows(models)[0].id, "gallery:" + imageId);
  assert.equal(postLatestModels2029({ siteUpdateItems: [gallery(1)] }, null, { living: true, galleryInHome: true })[0].href, "#reality-image-" + imageId, "it points at its arrival in the river");
  assert.equal(models.filter(m => m.item.sourceKind === "gallery_update").length, 1, "only the fresh one is admitted");
});

test("the left video link only follows the new public video post, never the old redirect, and accepts the frame close action", async () => {
  for (const [siteUpdateItems, target] of [
    [[sourcePost, videoPost], videoSlug], [[sourcePost], null],
    [[sourcePost, { ...videoPost, sourcePublishedAt: iso(-1) }], null],
    [[sourcePost, { ...videoPost, publicState: "private" }], null],
    [[sourcePost, { ...videoPost, categories: [] }], null],
    [[{ ...videoPost, tags: [] }, { ...sourcePost, publicState: "private" }], null],
  ]) {
    const root = await mount(React.createElement(LeadUpdate, { compact: true, updates: { siteUpdateItems }, Close: ({ onClose, descriptionId }) => React.createElement("button", { onClick: onClose, "aria-describedby": descriptionId }) }));
    if (target) {
      assert.equal(root.root.findByType("a").props.href, "/post/" + target + "#eizenkot-cipher-20261212");
      assert.equal(root.root.findByType("strong").children.join(""), "אייזנקוט בצופן התורה מדהים!");
      assert.equal(root.root.findAllByType("video").length, 0);
      assert.equal(root.root.findByType("button").props["aria-describedby"], root.root.findByType("strong").props.id);
      await act(async () => root.root.findByType("button").props.onClick());
    }
    assert.equal(root.toJSON(), null);
    await act(async () => root.unmount());
  }
});

test("the living front reserves its rows until the shared detail request settles, including failures", async () => {
  let reads = 0;
  const feed = { loading: false, siteUpdateItems: [videoPost], requestSiteUpdateDetails: () => { reads++; } };
  const tree = (loading, postsOnly = false) => React.createElement(SystemFeedContext2029.Provider, {
    value: { ...feed, siteUpdateSources: { requested: !postsOnly, loading, error: !loading } },
  }, React.createElement(HomeLatestFront2029, { postsOnly }));
  const root = await mount(tree(true));
  assert.equal(root.root.findAllByProps({ "data-home-update-lead": "post:71" }).length, 0);
  for (const next of [tree(false), tree(false, true)]) {
    await act(async () => root.update(next));
    assert.equal(root.root.findAllByProps({ "data-home-update-lead": "post:71" }).length, 1);
  }
  assert.equal(reads, 0);
  await act(async () => root.unmount());
});

test("Home ranks an old public edit once, retains its series, and a later publication replaces it without a pin", async () => {
  const series = { categories: ["מימד חמש", "וידאו"], author: "בדרך לנצח" };
  const revised = post(5159, 180, { ...series, modified: iso(1) });
  const newer = post(5164, 5);
  const previous = post(7, 200, { modified: iso(2) });
  const feed = { postArrivals: [revised, previous], siteUpdateItems: [
    newer, previous, post(8, 5, series), post(9, 10, { modified: iso(-1) }),
    post(10, -2, { modified: iso(0.1) }), post(11, 6, { modified: "bad" })
  ] };
  const front = () => postLatestModels2029(feed, null, { living: true });
  const models = front();
  assert.deepEqual(models.map(model => model.id), ["post:5159", "post:7", "post:5164", "post:11", "post:9"]);
  const lead = models[0];
  assert.equal(lead.seriesKey, "dimension-five");
  assert.equal(lead.item.sourcePublishedAt, iso(180));
  assert.equal(lead.at, iso(1));
  assert.equal(lead.typeLabel, "פוסט · נערך");
  assert.equal(lead.href, revised.postHref);
  assert.ok(!lead.pinned && !lead.updated && !lead.row.isNew);
  assert.equal(revised.at, iso(180));
  const root = await mount(React.createElement(SystemFeedContext2029.Provider, { value: feed }, React.createElement(HomeLatestFront2029)));
  assert.equal(root.root.findByProps({ "data-home-update-lead": revised.id }).findByType("a").props.href, revised.postHref);
  assert.equal(root.root.findAllByProps({ "data-home-update-item": revised.id }).length, 1);
  assert.equal(root.root.findAllByType("video").length, 0);
  await act(async () => root.unmount());
  feed.siteUpdateItems.push(post(12, 0.5));
  assert.equal(front()[0].id, "post:12");
  assert.equal(postLatestModels2029(feed, 12).some(model => model.id === revised.id), false);
});

test("Home distinguishes a later edit from a verified source fragment and never promotes a hidden or future source", () => {
  const proof = { eventKey: "posts:12:step", at: iso(4), targetHref: "/post/p-12#step", label: "שלב" };
  const item = { ...post(12, 200, { modified: iso(2) }), sourceUpdate: proof };
  const rank = row => postLatestModels2029({ items: [row] }, null, { living: true })[0];
  assert.equal(rank(item).href, item.postHref);
  assert.equal(rank(item).title, item.label);
  assert.equal(rank(item).updated, false);
  const source = rank({ ...item, sourceUpdatedAt: iso(6) });
  assert.equal(source.href, proof.targetHref);
  assert.ok(source.updated);
  assert.equal(post(15, 100, { home_hidden: true, modified: iso(0.2) }), null);
  assert.equal(post(16, 100, { tags: ["טיוטה"], modified: iso(0.2) }), null);
  assert.equal(rank({ ...item, sourcePublishedAt: iso(-1) }), undefined);
});
