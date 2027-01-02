// 337 (ZURIEL 29.11.2026): the reading flow restored from the old site, in the 2029 form.
//  - "עדכונים אחרונים" at the end of a Post (old LatestUpdatesPanel): the frame's ONE feed, the Home's own row, 10 + "פתח עוד" up to 20,
//    the Post being read left out, measured in entry_2029 (impression, click, next Post, more) with tokens and positions only.
//  - the footer's "מימד חמש" row and its player (old DimensionFiveRail compact + DimensionFiveFeed): the series' members, the player's
//    playable list from the existing category video reader, the old subtitle rule, measured in entry_2029.
import test, { after } from "node:test";
import assert from "node:assert/strict";
import { readFile, rm } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";
import React from "react";
import Renderer, { act } from "react-test-renderer";
import { feedRows } from "../src/lib/systemFeed2029.js";
import { postRowToWorldUpdate } from "../src/lib/research/worldDiscoveryStream.js";
import { readingActionProps, readingActionSpec } from "../src/lib/publicReadingTelemetry2029.js";

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const read = file => readFile(new URL("../" + file, import.meta.url), "utf8");
const outfile = resolve(`.test-reading-flow-${process.pid}.mjs`);
const stubs = { name: "stubs", setup(b) {
  b.onResolve({ filter: /^react-router-dom$/ }, () => ({ path: "router", namespace: "stub" }));
  b.onResolve({ filter: /lib[\\/]events\.js$|\.\.\/\.\.\/lib\/events\.js$/ }, () => ({ path: "events", namespace: "stub" }));
  b.onResolve({ filter: /Sod2029Shell\.jsx$/ }, () => ({ path: "shell", namespace: "stub" }));
  b.onResolve({ filter: /SeriesBell2029\.jsx$/ }, () => ({ path: "bell", namespace: "stub" }));
  b.onLoad({ filter: /.*/, namespace: "stub" }, args => ({ resolveDir: process.cwd(), loader: "jsx", contents: {
    router: "import React from 'react'; export const Link = ({to, ...p}) => React.createElement('a', {...p, href: to}); export const useNavigate = () => to => { globalThis.__navigated = to; }; export const useLocation = () => ({ pathname: '/', search: '', hash: '' });",
    events: "export const emit = (surface, eventType, opts) => { (globalThis.__emits ||= []).push({ surface, eventType, props: opts?.props }); };",
    shell: "import React from 'react'; export const FrameState = ({ kind, title }) => React.createElement('div', { role: 'status', 'data-kind': kind }, title); export const use2029Shell = () => null;",
    bell: "export default function SeriesBell2029() { return null; }",
  }[args.path] }));
} };
await build({ stdin: { contents: `
  export { PostLatestUpdates2029 } from './src/components/experience2029/NowPublications2029.jsx';
  export { postLatestModels2029, postLatestTarget2029, POST_LATEST_FIRST, POST_LATEST_FIRST_NARROW, POST_LATEST_ALL } from './src/components/experience2029/PostLatestUpdates2029.jsx';
  export { SystemFeedContext2029 } from './src/components/experience2029/systemFeedContext2029.js';
  export { dimensionFivePlayable2029 } from './src/components/experience2029/DimensionFiveFeed2029.jsx';
  export { HomeUpdateItem } from './src/components/experience2029/NowRow2029.jsx';
  export { measureDimensionFive2029, measureDimensionFiveStory2029 } from './src/components/experience2029/DimensionFiveRow2029.jsx';
`, loader: "jsx", resolveDir: process.cwd() }, bundle: true, platform: "node", format: "esm", outfile, external: ["react", "react-dom"], plugins: [stubs],
  loader: { ".css": "empty", ".js": "jsx", ".json": "json" }, define: { "import.meta.env": "{}" } });
const M = await import(pathToFileURL(outfile));
after(async () => { await rm(outfile, { force: true }); });

const NOW = Date.now();
const iso = h => new Date(NOW - h * 3600e3).toISOString();
const post = (id, h) => ({ id, slug: `p-${id}`, title: `פוסט ${id}`, categories: [], tags: [], author: null, excerpt: null, source: "sod1820", wp_id: 50000 + id, home_hidden: false, date: iso(h), created_at: iso(h), modified: iso(h) });
const feedOf = n => ({ loading: false, see: () => {}, expandedRows: feedRows(Array.from({ length: n }, (_, i) => postRowToWorldUpdate(post(i + 1, i + 1))).filter(Boolean), { now: NOW, limit: 160, caps: { post: 40 } }) });
const mount = async (feed, postId) => { let root; await act(async () => { root = Renderer.create(React.createElement(M.SystemFeedContext2029.Provider, { value: feed }, React.createElement(M.PostLatestUpdates2029, { postId })), { createNodeMock: el => el.type === "section" ? { contains: () => true } : null }); }); return root; };
const rows = root => root.root.findAll(node => node.type === "li" && node.props["data-home-update-item"]);

test("end of a Post: the newest updates from the frame's feed, compact, the Post itself left out, 'פתח עוד' up to 20", async () => {
  globalThis.__emits = [];
  const root = await mount(feedOf(30), 1);
  const first = rows(root).map(node => node.props["data-home-update-item"]);
  assert.equal(first.length, M.POST_LATEST_FIRST_NARROW, "ten rows at both widths");
  assert.deepEqual([M.POST_LATEST_FIRST, M.POST_LATEST_FIRST_NARROW], [10, 10]);
  assert.ok(!first.includes("post:1"), "the Post being read is not in its own list");
  assert.equal(first[0], "post:2", "newest first");
  const more = root.root.find(node => node.type === "button" && node.props["data-post-latest-more"] === "true");
  await act(async () => { more.props.onClick(); });
  assert.equal(rows(root).length, M.POST_LATEST_ALL, "the whole list is capped at 20, as the old panel");
  assert.deepEqual(globalThis.__emits.map(e => [e.surface, e.eventType]), [["entry_2029", "post_latest_more"]]);
  await act(async () => { root.unmount(); });
});

test("end of a Post: while the feed answers, ten fixed rows hold the place and say what is loading; an empty feed shows nothing", async () => {
  const loading = await mount({ loading: true }, 1);
  assert.equal(loading.root.findAll(node => node.type === "li").length, M.POST_LATEST_FIRST_NARROW);
  assert.equal(loading.root.findAll(node => node.props.role === "status")[0].findByProps({ className: "waiting-line-words" }).children[0], "טוען את העדכונים האחרונים…");
  await act(async () => { loading.unmount(); });
  const empty = await mount({ loading: false, expandedRows: [] }, 1);
  assert.equal(empty.toJSON(), null);
  await act(async () => { empty.unmount(); });
});

test("end of a Post: the click keeps historical position and reports a separate canonical destination intent", async () => {
  globalThis.__emits = [];
  const root = await mount(feedOf(5), 9);
  const link = rows(root)[2].findByType("a");
  await act(async () => { root.root.findByType("section").props.onClickCapture({ target: { closest: sel => sel === "[data-home-update-item]" ? { getAttribute: () => rows(root)[2].props["data-home-update-item"] } : link } }); });
  const [intent, click] = globalThis.__emits;
  assert.deepEqual(intent, { surface: "nav_2029", eventType: "post_link_intent", props: { from_surface: "post_latest", target_post_id: 3 } });
  assert.equal(globalThis.__emits.length, 2);
  assert.equal(click.eventType, "post_latest_next_post");
  assert.deepEqual(click.props, { entry_surface: "post", action_id: "latest_updates", target_surface: "post", step_index: 3 });
  await act(async () => { root.unmount(); });
});

test("every measured action passes the public action family as it is (entry_2029: no new family, no field outside its list)", () => {
  const spec = readingActionSpec().entry_2029;
  const samples = [
    ["post_latest_impression", { entry_surface: "post", action_id: "latest_updates", step_index: 10 }],
    ["post_latest_next_post", { entry_surface: "post", action_id: "latest_updates", target_surface: "post", step_index: 3 }],
    ["d5_full_post", { entry_surface: "footer", action_id: "dimension_five", target_surface: "post", step_index: 1 }],
  ];
  for (const [eventType, props] of samples) {
    assert.ok(/^[a-z][a-z0-9_]{0,47}$/.test(eventType) && !["view", "open"].includes(eventType), eventType);
    assert.deepEqual(readingActionProps("entry_2029", eventType, props), { action_version: 1, ...props }, eventType);
    assert.ok(Object.keys(props).every(key => key in spec.fields));
  }
  globalThis.__emits = [];
  M.measureDimensionFive2029("d5_share", { step_index: 4 });
  assert.deepEqual(globalThis.__emits[0], { surface: "entry_2029", eventType: "d5_share", props: { entry_surface: "footer", action_id: "dimension_five", step_index: 4 } });
});

test("the series player: the series' own admission and order; video with its own subtitles, audio as the old image + words item, text opens the Post", () => {
  const D5 = "מימד חמש", writer = "בדרך לנצח";
  const posts = [
    { id: 1, slug: "a", title: "וידאו", date: "2026-11-20T00:00:00Z", categories: [D5], author: writer, image_url: "https://x/a.jpg",
      content: '<video poster="https://x/p.jpg"><source src="https://x/m/a.mp4"><track src="https://x/m/a-he.vtt" srclang="he"></video>' },
    { id: 2, slug: "b", title: "אודיו", date: "2026-11-25T00:00:00Z", categories: [D5], author: writer, image_url: "https://x/b.jpg",
      content: '<p>שורה ראשונה</p><img src="https://x/b-in.jpg"><audio src="https://x/m/b.m4a"></audio><p>🎵 מוזיקה</p>' },
    { id: 3, slug: "c", title: "טקסט", date: "2026-11-27T00:00:00Z", categories: [D5], author: writer, content: "<p>רק טקסט</p>" },
    { id: 4, slug: "d", title: "מפרסם אחר", date: "2026-11-28T00:00:00Z", categories: [D5], author: "מישהו אחר", content: '<video src="https://x/d.mp4"></video>' },
    { id: 5, slug: "e", title: "טיוטה", date: "2026-11-29T00:00:00Z", categories: [D5], author: writer, tags: ["טיוטה"], content: '<video src="https://x/e.mp4"></video>' },
  ];
  const list = M.dimensionFivePlayable2029(posts);
  assert.deepEqual(list.map(item => [item.id, item.kind]), [["2", "audio"], ["1", "video"]], "series order (newest first); another publisher, a draft and a text-only Post are not played");
  assert.equal(list[1].he, "https://x/m/a-he.vtt", "the Post's own Hebrew track");
  assert.equal(list[1].en, "https://x/m/a.en.vtt", "the old rule beside the file when the Post has none");
  assert.equal(list[1].poster, "https://x/p.jpg");
  assert.equal(list[0].image, "https://x/b-in.jpg");
  assert.equal(list[0].text, "שורה ראשונה", "the words to read, without the music line");
});

test("wiring: loaded on approach after the comments, and in the footer on demand; the Home row and the Post row are one component", async () => {
  const page = await read("src/pages/Post2029Page.jsx");
  assert.match(page, /const PostLatestUpdates2029 = toolOnApproach2029\(\(\) => import\("\.\.\/components\/experience2029\/NowPublications2029\.jsx"\)\.then\(module => \(\{ default: module\.PostLatestUpdates2029 \}\)\)/);
  assert.ok(page.indexOf("<PostComments2029 ") < page.indexOf("<PostLatestUpdates2029 "), "after the comments, at the end of the Post");
  const home = await read("src/components/experience2029/HomeComposition2029.jsx");
  const shared = await read("src/components/experience2029/NowRow2029.jsx");
  assert.match(home, /<PostLatestUpdates2029 home /);
  assert.doesNotMatch(shared, /lib\/img\.js|homeLeadImageGate/, "shared row retains its small import graph");
  assert.match(shared, /export function HomeUpdateItem\(/);
  assert.doesNotMatch(home, /function HomeUpdateItem\(/);
  const end = await read("src/components/experience2029/PostLatestUpdates2029.jsx");
  assert.match(end, /timeMode="relative"/, "both calendars with additional relative time on both surfaces");
  assert.match(end, /if \(!home && !postsOnly\) requestDetails\?\.\(\)/);
  assert.match(end, /CORE_PUBLIC_LAUNCH_2029 && publicReadingFeatureLock\("lock_world"\)\.enabled/, "the Home's rule: Posts only while the world is closed to the public");
  assert.doesNotMatch(end, /import[^;\n]*MaintenanceLock/, "the frame's feature resolver is not pulled into the Post's code (it split the entry graph)");
  const row = await read("src/components/experience2029/DimensionFiveRow2029.jsx");
  assert.match(row, /const seriesHref = `\/2029\/posts\?series=\$\{encodeURIComponent\(D5_SERIES_KEY\)\}`/, "the series page, not a category");
  assert.doesNotMatch(row, /\/category\/|\/tag\//);
  // ZURIEL 2.12.2026: the footer row carries the series' small follow bell (the Post's family). It stays out of the entry map (Speed Law): the footer loads this row on approach.
  assert.match(row, /<SeriesBell2029 seriesKey=\{D5_SERIES_KEY\}/, "the series' small follow bell in the footer row");
  assert.match(await read("src/components/experience2029/Footer2029.jsx"), /React\.lazy\(\(\) => import\("\.\/DimensionFiveRow2029\.jsx"\)\)/, "the row (and its bell) load on approach, not with the entry");
  assert.doesNotMatch(await read("src/components/experience2029/DimensionFiveFeed2029.jsx"), /SeriesBell2029 seriesKey|import\("\.\/SeriesBell2029/, "no bell in the player");
  const reader = await read("src/lib/research/contentSeries2029Projection.js");
  assert.match(reader, /export async function fetchContentSeriesMembers2029\([\s\S]*?fetchSeriesPreview\(spec[\s\S]*?projectContentSeriesItems\(read\.rows, spec\)/, "the series' existing read and projection");
});

// ZURIEL 31.12.2026: the footer's row stood still while guest creators published in the category; the Home already showed them.
test("the footer's \"מימד חמש\" row follows the whole category: a guest creator by date and with credit, and the series itself unchanged", async () => {
  const { fetchContentSeriesMembers2029 } = await import("../src/lib/research/contentSeries2029Projection.js");
  const { fetchDimensionFiveLatest2029 } = await import("../src/lib/research/dimensionFiveSeries2029.js");
  const d5 = (id, day, author, more = {}) => ({ id, slug: `d5-${id}`, title: `פרק ${id}`, author, categories: ["מימד חמש"], tags: [], date: `2026-12-${day}T09:00:00Z`, home_hidden: false, ...more });
  const data = [d5(9, "31", "בדרך לנצח"), d5(8, "29", "guest-one · TikTok"), d5(7, "28", "guest-two", { home_hidden: true }), d5(6, "27", "guest-three", { tags: ["טיוטה"] }),
    d5(5, "26", null), d5(5003, "25", "אחר"), d5(4, "24", "בדרך לנצח", { home_hidden: true }), d5(3, "23", "אחר", { categories: ["אחרת"] })];
  const reads = [];
  const client = { from() { const query = { filters: [], select() { return query; }, or(value) { query.filters.push(value); return query; }, eq(...value) { query.filters.push(value.join("=")); return query; }, contains(field, values) { query.filters.push(`${field}:${values}`); return query; }, order() { return query; },
    limit(count) { reads.push({ filters: query.filters, count }); return Promise.resolve({ data, error: null, count: data.length }); } }; return query; } };
  const row = await fetchDimensionFiveLatest2029({ client });
  assert.deepEqual(row.map(item => [item.id, item.guest337 === true, item.author]), [["9", false, "בדרך לנצח"], ["8", true, "guest-one · TikTok"], ["5", true, null], ["5003", false, "אחר"], ["4", false, "בדרך לנצח"]],
    "every public Post of the category by date; a draft, another category and a guest hidden from the Home stay out");
  assert.equal(reads.length, 1, "one read, as before"); assert.equal(reads[0].count, 12);
  assert.equal(reads[0].filters[0], "categories:מימד חמש"); assert.match(reads[0].filters[1], /tags\.not\.ov/, "the public boundary");
  const series = await fetchContentSeriesMembers2029("dimension-five", { client });
  assert.deepEqual(series.map(item => item.id), ["9", "5003", "4"], "the series keeps its own members"); assert.ok(series.every(item => !item.guest337));
  assert.match(reads[1].filters[0], /author\.eq\."בדרך לנצח"/);
  const file = await read("src/components/experience2029/DimensionFiveRow2029.jsx");
  assert.match(file, /fetchDimensionFiveLatest2029\(\{ limit:D5_ROW_LIMIT/); assert.match(file, /onClick=\{item\.guest337 \? undefined : event => openAt\(event, index\)\}/, "a guest's Post opens as its page, not in the series' player");
});

test("end of a Post: unverified rows remain outside the shared recent-publication list", async () => {
  const { groupRowToWorldUpdate } = await import("../src/lib/research/worldGroupSource.js");
  const group = (n, h) => groupRowToWorldUpdate({ id: `20000000-0000-4000-8000-00000000000${n}`, body: `הודעה ${n}`, created_at: iso(h), contributor_slug: "tzvi-opoc", contributor_name: "צבי", group_proof: true, proof_basis: "verified_phone_unique" });
  const items = [group(1, 0.1), group(2, 0.2), group(3, 0.3), group(4, 0.4), ...[1, 2, 3].map(i => postRowToWorldUpdate(post(i, i)))].filter(Boolean);
  const feed = { loading: false, expandedRows: feedRows(items, { now: NOW, limit: 160, caps: { post: 40, group: 40 } }) };
  const ids = M.postLatestModels2029(feed, 99).map(model => model.id);
  assert.equal(ids.filter(id => id.startsWith("group:")).length, 0, "group messages are available in Now");
  assert.deepEqual(ids.filter(id => id.startsWith("post:")), ["post:1", "post:2", "post:3"]);
});

test("end of a Post: while the world is closed to the public, Posts only (the Home's rule)", async () => {
  const { groupRowToWorldUpdate } = await import("../src/lib/research/worldGroupSource.js");
  const items = [groupRowToWorldUpdate({ id: "20000000-0000-4000-8000-000000000009", body: "הודעה", created_at: iso(0.1), contributor_slug: "tzvi-opoc", contributor_name: "צבי", group_proof: true, proof_basis: "verified_phone_unique" }),
    postRowToWorldUpdate(post(1, 1))].filter(Boolean);
  const feed = { loading: false, expandedRows: feedRows(items, { now: NOW, limit: 160, caps: { post: 40, group: 40 } }) };
  assert.deepEqual(M.postLatestModels2029(feed, 9, { postsOnly: true }).map(model => model.id), ["post:1"]);
  assert.equal(M.postLatestModels2029(feed, 9).length, 1);
});

test("the shared row always shows full Hebrew and Gregorian dates with optional additional relative time", async () => {
  const model = { id: "post:1", title: "פוסט", typeLabel: "פוסט", byline: [], at: iso(30), href: "/post/x", row: {} };
  let root; await act(async () => { root = Renderer.create(React.createElement(M.HomeUpdateItem, { model, updates: {} })); });
  assert.match(root.root.findByType("time").children.join(""), /ה׳[^ ]+ · \d{2}\.\d{2}\.\d{4}$/);
  await act(async () => { root.update(React.createElement(M.HomeUpdateItem, { model, updates: {}, timeMode: "relative" })); });
  assert.match(root.root.findByType("time").children.join(""), /ה׳[^ ]+ · \d{2}\.\d{2}\.\d{4} · לפני/);
  await act(async () => { root.unmount(); });
});

test("\"מימד חמש\" is measured as a story (ZURIEL 29.11.2026): story_2029 events with the family's own fields only", async () => {
  const { registerStorySpec2029, readingStorySpec } = await import("../src/lib/publicReadingStorySpec2029.js");
  registerStorySpec2029();
  const family = readingStorySpec().story_2029;
  globalThis.__emits = [];
  const item = { id: "5145" };
  for (const [eventType, extra] of [["impression", {}], ["viewer_open", {}], ["item_view", { dwellMs: 4200 }], ["next", {}], ["prev", {}], ["close", {}], ["complete", {}]])
    M.measureDimensionFiveStory2029(eventType, { item, index: 3, ...extra });
  assert.deepEqual(globalThis.__emits.map(e => e.eventType), family.events, "every event of the story family, nothing else");
  for (const e of globalThis.__emits) {
    assert.equal(e.surface, "story_2029");
    const projected = readingActionProps("story_2029", e.eventType, e.props);
    assert.equal(projected.content_world, "dim5"); assert.equal(projected.entry_surface, "footer");
    assert.equal(projected.item_ref, "post:5145"); assert.equal(projected.index, 3);
    assert.ok(Object.keys(projected).every(key => key === "action_version" || key in family.fields));
  }
  assert.equal(readingActionProps("story_2029", "item_view", globalThis.__emits[2].props).dwell_ms, 4200);
  const row = await read("src/components/experience2029/DimensionFiveRow2029.jsx");
  assert.match(row, /registerStorySpec2029\(\);/, "the family is registered when the story surface loads");
  assert.doesNotMatch(row + await read("src/components/experience2029/DimensionFiveFeed2029.jsx"), /"d5_(row_impression|open|item_view|next|prev|close)"/, "no second count of the story in entry_2029");
});

test("end of a Post: no \"מימד חמש\" Posts, they have their own row in the footer below (ZURIEL 29.11.2026)", () => {
  const d5 = { ...post(7, 0.5), categories: ["מימד חמש"], author: "בדרך לנצח" };
  const items = [postRowToWorldUpdate(d5), postRowToWorldUpdate(post(1, 1))].filter(Boolean);
  const feed = { loading: false, expandedRows: feedRows(items, { now: NOW, limit: 160, caps: { post: 40 } }) };
  assert.deepEqual(M.postLatestModels2029(feed, 9).map(model => model.id), ["post:1"]);
});

// ZURIEL 29.11.2026 (Noga's post showed the comments twice): the end-of-Post siblings must not share a React key. The comments are keyed by the
// post id; "recent updates" carried the same id, so React rendered the comments in its place. Each sibling gets its own key namespace.
test("the comments and the recent updates at the end of a Post never share a React key", async () => {
  const page = await readFile(new URL("../src/pages/Post2029Page.jsx", import.meta.url), "utf8");
  assert.match(page, /<PostComments2029 key=\{commentPostId\}/);
  assert.match(page, /<PostLatestUpdates2029 key=\{`latest:\$\{post\.id\}`\}/);
  assert.doesNotMatch(page, /<PostLatestUpdates2029 key=\{post\.id\}/);
});
