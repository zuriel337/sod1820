import test from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { postArticleByline2029 } from "../src/lib/research/postArticleDocument2029.js";
import { PROVEN_POST_SOURCE_UPDATES } from "../src/lib/research/postSourceUpdates2029.js";
import { placeProvenUpdatesFirst } from "../src/lib/research/postSemanticDesign2029.js";
import { markLegacyEqualityLines } from "../src/lib/research/postArticleCore2029.js";
import { mapItemsByActivity } from "../src/lib/nowPublications2029.js";
import { fetchContentSeriesRegisteredMembers2029 } from "../src/lib/research/contentSeries2029Projection.js";

// Live acceptance of the 5107 discovery (ZURIEL 7.12.2026, journal d88a9c5e): the header date, the unit stack, the Home map, the readers and the equation rows.
const row5107 = { id: 5107, slug: "sharshar-elections-redemption-hints-draft", title: "הבחירות לכנסת ה־26", date: "2026-09-30T08:55:06.593419Z", modified: "2026-11-10T16:56:00.412935Z", source: "ai", home_hidden: false, tags: [] };

test("header date: the newest PROVEN addition (Israel day) outranks an older stored `modified`; never invented, never earlier", () => {
  assert.equal(postArticleByline2029(row5107).modified, "2026-12-07");
  // a Post with no registered update keeps its stored edit date, and none when it was never edited after publication
  assert.equal(postArticleByline2029({ id: 1, slug: "x", date: "2026-11-01T00:00:00Z", modified: "2026-11-05T10:00:00Z" }).modified, "2026-11-05");
  assert.equal(postArticleByline2029({ id: 1, slug: "x", date: "2026-11-01T00:00:00Z", modified: "2026-11-01T10:00:00Z" }).modified, "");
  // a registered update that does not match the certified version of the row proves nothing: the stored date stays
  assert.equal(postArticleByline2029({ ...row5107, modified: "2026-11-12T10:00:00Z" }).modified, "2026-11-12");
});

test("unit stack: the parent unit carries the newest station's real date next to its own, and rises first", () => {
  const dom = new JSDOM(`<body><div id="root"><section id="a-old"><h2>old</h2></section><section id="yamin-smol-2026-5787-1237-1158"><h2>unit</h2><section id="yamin-smol-flip-612-216-20261206"><h3>flip</h3></section><section id="yamin-smol-yaniv-776-1335-20261206"><h3>yaniv</h3></section></section></div></body>`);
  const { document } = dom.window;
  globalThis.Node ||= dom.window.Node;
  const root = document.getElementById("root");
  placeProvenUpdatesFirst(root, 5107, document);
  const first = root.querySelector("[data-update-unit]");
  assert.equal(first.getAttribute("data-update-unit"), "yamin-smol-2026-5787-1237-1158");
  const meta = first.querySelector(".sod29-update-meta").textContent;
  assert.match(meta, /נוסף 16\.11\.2026/);
  assert.match(meta, /התחדש 07\.12\.2026/);
});

test("Home map: a Post with a newer registered update leads AS that update, even outside the six-row window; the older first Post stays once", () => {
  const bennett = { id: "5157", slug: "bennett", title: "בנט", href: "/post/bennett", publishedAt: "2026-12-03T03:54:34Z" };
  const other = { id: "5154", slug: "o", title: "אחר", href: "/post/o", publishedAt: "2026-12-02T02:17:20Z" };
  const old5107 = { id: "5107", slug: row5107.slug, title: row5107.title, href: `/post/${row5107.slug}`, publishedAt: row5107.date };
  const ordered = mapItemsByActivity([bennett, other], [old5107]);
  assert.deepEqual(ordered.map(item => item.id), ["5107", "5157"]); // the list keeps its length; the oldest leaves, Bennett stays once
  assert.equal(ordered[0].title, "עלה בידי — סוד ההיפוך");
  assert.equal(ordered[0].contextTitle, row5107.title);
  assert.match(ordered[0].href, /\?unit=yamin-smol-flip-612-216-20261206#yamin-smol-flip-612-216-20261206$/);
  assert.equal(ordered[0].publishedAt, "2026-12-07T03:59:33.379055Z");
  assert.doesNotMatch(String(ordered[0].excerpt), /לא חיזוי/);
  // no registered update newer than the newest publication: the list is untouched
  assert.deepEqual(mapItemsByActivity([bennett, other], []), [bennett, other]);
});

test("registered members reader: reads only the registered ids through the series filter and boundary; no registered Post means no request", async () => {
  const calls = [];
  const query = { select() { calls.push("select"); return query; }, or() { calls.push("or"); return query; }, eq() { return query; }, in(column, ids) { calls.push(`in:${column}:${ids.join(",")}`); return query; },
    abortSignal() { return query; }, limit() { return Promise.resolve({ data: [{ id: 5107, slug: row5107.slug, title: row5107.title, date: row5107.date, modified: row5107.modified, categories: ["בחירות"], tags: ["מפת המציאות"], source: "ai", home_hidden: false }], error: null }); } };
  const client = { from(table) { calls.push(`from:${table}`); return query; } };
  const items = await fetchContentSeriesRegisteredMembers2029("reality-map", { client });
  assert.ok(calls.includes("from:posts"));
  assert.ok(calls.some(call => call === `in:id:${Object.keys(PROVEN_POST_SOURCE_UPDATES).join(",")}`));
  assert.deepEqual(items.map(item => item.id), ["5107"]);
  assert.deepEqual(await fetchContentSeriesRegisteredMembers2029("no-such-series", { client }), []);
});

test("equation rows of the stations: letters take the relation colour, a non-regular method is one quiet line, no system wording", async () => {
  const row = (phrase, value, method) => `<p data-sod-gem-letters="true" style="text-align:center!important">${phrase} = <span data-gem="${value}">${value}</span>${method ? `<br><small data-sod-method="true">${method}</small>` : ""}</p>`;
  const html = markLegacyEqualityLines(row("הימין נגד השמאל", 776, "מסתתר") + row("ביאת המשיח", 776, ""));
  assert.equal((html.match(/class="sod29-gematria-expression"/g) || []).length, 2, "both phrases are the shared expression buttons");
  assert.equal((html.match(/data-sod-method/g) || []).length, 1, "only the non-regular method is named");
  assert.doesNotMatch(html, /\(מסתתר\)|\(רגיל\)/);
  const { readFile } = await import("node:fs/promises");
  const css = await readFile("src/pages/post2029-reading.css", "utf8");
  assert.match(css, /\[data-sod-gem-letters\] :is\(button\.sod29-gematria-expression[^)]*\)\{color:var\(--post-link-a\)!important/);
});

test("feed: a Post with a registered update is listed by that update's time (above Posts only edited earlier), carries the proof, and keeps its publication date", async () => {
  const { buildWorldDiscoveryStream } = await import("../src/lib/research/worldDiscoveryStream.js");
  const edited = { id: 5000, slug: "edited", title: "נערך", date: "2026-11-20T00:00:00Z", modified: "2026-12-01T00:00:00Z", source: "ai", home_hidden: false, tags: [], categories: [] };
  const result = buildWorldDiscoveryStream({ posts: [edited, { ...row5107, tags: [], categories: [], excerpt: "" }], topics: [], research: [], groupItems: [] }, { limit: 10 });
  assert.equal(result.arrivals[0].id, "post:5107");
  assert.equal(result.arrivals[0].sourceUpdate.eventKey, "posts:5107#yamin-smol-flip-612-216-20261206@backup:544");
  assert.equal(result.arrivals[0].sourcePublishedAt, "2026-09-30T08:55:06.593Z");
  assert.equal(result.items[0].id, "post:5107");
});

test("elections chain: the registered stations get the shared equation marking (phrase linked, in the relation colour family) and the authored chain above them is untouched", async () => {
  const { post2029ReadingInternals } = await import("../src/lib/research/post2029ReadingProjection.js");
  const authored = '<p>גבורה = 216</p><section><p>x</p></section>';
  const stations = '<section id="yamin-smol-flip-612-216-20261206"><p data-sod-gem-letters="true">גבורה = <span data-gem="216">216</span></p><p data-sod-gem-letters="true">ברית = <span data-gem="612">612</span><br><small data-sod-note="true">בפסוק: ״וברית״</small></p></section>';
  const html = post2029ReadingInternals.markElectionsChain(authored + stations);
  assert.equal((html.match(/class="sod29-gematria-expression"/g) || []).length, 2, "both station lines are marked");
  assert.ok(html.startsWith("<p>גבורה = 216</p>"), "the authored line above the stations is not re-marked here");
  assert.ok(html.includes('data-sod-note="true">בפסוק'), "the note under the row stays");
});
