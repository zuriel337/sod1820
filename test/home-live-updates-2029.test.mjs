import test, { after } from "node:test";
import assert from "node:assert/strict";
import { readFile, rm } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";
import React from "react";
import Renderer, { act } from "react-test-renderer";
import { postRowToWorldUpdate } from "../src/lib/research/worldDiscoveryStream.js";
import { publicGalleryToSystemItem } from "../src/lib/research/systemFeedPublicSources2029.js";
import { groupRowToWorldUpdate } from "../src/lib/research/worldGroupSource.js";

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const source = await readFile(new URL("../src/components/experience2029/HomeComposition2029.jsx", import.meta.url), "utf8");
const components = source.slice(source.indexOf("function HomePinnedLead"), source.indexOf("// \"פוסטים אחרונים\": the newest public Posts"));
const outfile = resolve(`.test-home-live-updates-${process.pid}.mjs`);
await build({ stdin: { contents: `
  import React, { useEffect } from 'react';
  import { homeMapLeadMember2029, homeMapLeadFace2029 } from './src/lib/research/homeMapLead2029.js';
  import { pinCoverSet, PIN_COVER_SIZES } from './src/components/experience2029/homePinnedCover2029.js';
  import NavigationIcon2029 from './src/components/experience2029/NavigationIcon2029.jsx';
  import BuildingSignupNote2029 from './src/components/experience2029/BuildingSignupNote2029.jsx';
  import { recordTimeLabel } from './src/lib/relativeTime2029.js';
  import { HOME_FIRST_WORDS } from './src/lib/homePublicWords2029.js';
  import { Link } from 'react-router-dom';
  ${components}
  export { HomeOpening, HomeEntryBand, HomePinnedLead, BuildingSignupNote2029 };
  export { default as Latest, postLatestModels2029 } from './src/components/experience2029/PostLatestUpdates2029.jsx';
  export { SystemFeedContext2029 } from './src/components/experience2029/systemFeedContext2029.js';
`, loader: "jsx", resolveDir: process.cwd() }, bundle: true, platform: "node", format: "esm", outfile, external: ["react"],
  loader: { ".css": "empty", ".js": "jsx" }, define: { "import.meta.env": "{}" },
  plugins: [{ name: "router-link-stub", setup(b) {
    b.onResolve({ filter: /^react-router-dom$/ }, () => ({ path: "link", namespace: "stub" }));
    b.onLoad({ filter: /.*/, namespace: "stub" }, () => ({ contents: "import React from 'react'; export const Link = ({to, ...props}) => React.createElement('a', {...props, href:to});", loader: "js", resolveDir: process.cwd() }));
  } }] });
const { HomeOpening, HomeEntryBand, HomePinnedLead, Latest, SystemFeedContext2029, BuildingSignupNote2029, postLatestModels2029 } = await import(pathToFileURL(outfile));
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
const renderTop = ({ catalogItems }) => mount(React.createElement(HomePinnedLead, { catalogItems }));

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

test("opening, shared updates, complete editorial gates, bottom statistics and one newsletter remain in order", async () => {
  const opening = await mount(React.createElement(HomeOpening));
  assert.equal(opening.root.findByType("form").props.action, "/2029/posts");
  assert.equal(opening.root.findByType("input").props.name, "q");
  await act(async () => opening.unmount());
  const body = source.slice(source.indexOf('data-experience-capability="home-composition"'));
  const order = ["<HomeOpening", "<PostLatestUpdates2029 home", "<HomePinnedLead", "<HomeFlagshipRegion", 'title="אוצר המלוכה"',
    "<SiboniGate50HomeCard2029", '<Section title="הצופן התנ״כי"', "<HomeEntryBand", "<HomeOtherSeries", '<Reveal id="story"',
    '<Reveal id="arrivals"', '<Section title="אור הגאולה"', '<Section title="שביעי באוקטובר"', 'data-home-pulse-statistics', 'data-home-newsletter="end"'].map(marker => body.indexOf(marker));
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
  assert.equal(text, "האתר נבנה מבפנים. המערכת מתפתחת ומתחדשת כל הזמן. במהלך הבנייה ייתכנו תקלות זמניות. הצטרפו אלינו וקבלו עדכונים על חידושים ופתיחת אזורים נוספים.");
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

test("the editorial flagship keeps the catalog's newest member, drawn with its own cover copies; with nothing known yet the card keeps the same boxes", async () => {
  const cover = "https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/sod1820/2029/image/cover-9.jpg";
  const catalogItems = [{ id: "9", title: "פוסט 9", href: "/post/p-9", publishedAt: iso(5), coverUrl: cover, imageUrl: null }, { id: "8", title: "פוסט 8", href: "/post/p-8", publishedAt: iso(50), coverUrl: null, imageUrl: null }];
  let root = await renderTop({ feed: { loading: true, expandedRows: [] }, catalogItems });
  let lead = root.root.findAll(node => node.props["data-home-pinned-lead"])[0];
  assert.equal(lead.props["data-home-pinned-lead"], "catalog");
  const image = lead.findAllByType("img")[0];
  assert.equal(image.props.src, cover); assert.equal(image.props.loading, "lazy"); assert.equal(image.props.fetchpriority, undefined);
  assert.match(image.props.srcSet, /render\/image\/public\/.*width=480&quality=80&resize=contain 480w, .*width=768&quality=80&resize=contain 768w$/, "two of the Post's own copy widths, at its quality");
  assert.equal(image.props.width, "1280"); assert.equal(image.props.height, "720");
  await act(async () => { root.unmount(); });
  root = await renderTop({ feed: { loading: true, expandedRows: [] }, catalogItems: [] });
  lead = root.root.findAll(node => node.props["data-home-pinned-lead"])[0];
  assert.equal(lead.props["data-home-pinned-lead"], "loading");
  const box = lead.findAll(node => node.props.role === "status")[0];
  for (const part of ["h29-pinlead-media", "h29-pinlead-badge r29-badge is-pinned", "h29-pinlead-title", "h29-pinlead-meta", "h29-pinlead-cta r29-btn is-primary"]) {
    assert.equal(box.findAll(node => node.props.className === part).length, 1, `${part}: the same box while loading`);
  }
  assert.match(box.findAll(node => node.props.className === "h29-pinlead-title")[0].children.join(""), /טוען/);
  await act(async () => { root.unmount(); });
});


test("equal public timestamps have a stable identity order. A published Zvi post passes while the raw group message stays in Now", () => {
  const zvi = post(7, 4, { author: "צבי אופוק" });
  const second = post(8, 4);
  const repeat = { ...zvi, id: "post:9" };
  const actual = postLatestModels2029({ items: [second, repeat, group(1), zvi] });
  assert.deepEqual(actual.map(model => model.id), ["post:7", "post:8"]);
  assert.ok(actual[0].byline.includes("צבי אופוק"));
});
