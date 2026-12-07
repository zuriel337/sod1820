import test from "node:test";
import assert from "node:assert/strict";
import { readThrough, discoveryTotals, discoveryModel, discoveryWorldActivity, writerHref, numberHref, writerActivityLine, CONTENT_SOURCES_2029 } from "../src/lib/research/discoveryCenter2029.js";
import { PUBLIC_READING_READ_RPCS } from "../public-reading-deploy/transport.js";

test("totals are by type, never summed, and a type without a real number is left out (no invented zero)", () => {
  const rows = discoveryTotals({ gematria_public: 12579, research_public: 0, contributions: 5187, replies: null, updates_live: 2460, ciphers_public: 116, writers_with_public_material: 1115 });
  assert.deepEqual(rows.map(row => row.key), ["gematria", "contributions", "updates", "ciphers", "writers"]);
  assert.equal(rows.find(row => row.key === "contributions").value, 5187);
  assert.deepEqual(discoveryTotals(null), []);
});
test("the feed model keeps credit only as the server sent it and is null when it carries nothing", () => {
  assert.equal(discoveryModel(null), null);
  assert.equal(discoveryModel({ featured: null, latest_discoveries: [], latest_contributions: [], active_writers: [] }), null);
  const model = discoveryModel({
    featured: { id: "w1", phrase: "מעבדות לחירות היום", value: 1237, created_at: "2026-11-26T10:00:00Z", credit_name: "סלי מור", credit_slug: "sali-mor" },
    latest_discoveries: [{ id: "w2", phrase: "שר הדין", value: 569, created_at: "2026-11-20T10:00:00Z", credit_name: null, credit_slug: null }, { id: "bad", phrase: "", value: 1 }],
    latest_contributions: [{ id: "c1", excerpt: "טקסט", author_name: "חבר/ת הקהילה", author_slug: null, created_at: "2026-11-25T10:00:00Z" }, { id: "c2", excerpt: "" }],
    active_writers: [{ slug: "sod1820", display_name: "sod1820", is_site_account: true, gematria: 7 }, { display_name: "" }],
  });
  assert.equal(model.featured.creditSlug, "sali-mor");
  assert.equal(model.featured.method, "רגיל", "a discovery without a method is the regular one");
  assert.equal(model.latest.length, 1, "an item without a phrase is dropped");
  assert.equal(model.latest[0].creditName, null, "no public writer, no credit");
  assert.equal(model.contributions.length, 1);
  assert.equal(model.writers.length, 1);
  assert.equal(model.writers[0].siteAccount, true);
});
test("links are exact: a writer page by slug, a number page by value; a source has no writer page", () => {
  assert.equal(writerHref("sali-mor"), "/community/researcher/sali-mor");
  assert.equal(writerHref(null), null);
  assert.equal(numberHref(1237), "/number/1237");
  assert.equal(numberHref(0), null);
  assert.ok(CONTENT_SOURCES_2029["בדרך לנצח"], "a content source is labelled as a source");
  assert.equal(writerActivityLine({ research: 66, contributions: null, gematria: null }), "66 רשומות מחקר");
});
test("the public-reading worker admits the two argument-less readers; the admin selection is not a public read", () => {
  assert.ok(PUBLIC_READING_READ_RPCS.includes("discovery_center_feed_v1"));
  assert.ok(PUBLIC_READING_READ_RPCS.includes("discovery_center_stats_v1"));
  assert.ok(!PUBLIC_READING_READ_RPCS.includes("admin_set_home_featured_discovery_v1"));
});

test("the identity of a discovery is phrase + method + value; a non-regular method keeps its own place and its own value", () => {
  const model = discoveryModel({
    featured: { id: "w1", phrase: "תפרצי בתשפז", method: "ריבוע", method_label: "ריבוע", value: 5787, credit_name: "יניב לוי", credit_slug: "yaniv-levi" },
    featured_with: [{ id: "w2", phrase: "ימין ושמאול תפרצי", method: "מילוי", method_label: "מילוי", value: 2026, credit_name: "יניב לוי", credit_slug: "yaniv-levi" }, { id: "w3", phrase: "א", method: "מסתתר", value: 1 }, { id: "w4", phrase: "ב", method: "רגיל", value: 2 }],
    latest_discoveries: [{ id: "a", phrase: "רוסיה איראן סין ארהב", method: "מסתתר", method_label: "מסתתר", value: 1237 }],
  });
  assert.deepEqual([model.featured.method, model.featured.value], ["ריבוע", 5787]);
  assert.deepEqual(model.featuredWith.map(d => [d.method, d.value]), [["מילוי", 2026], ["מסתתר", 1]], "at most two beside the featured one");
  assert.equal(model.latest[0].method, "מסתתר");
});

test("deploy-order degradation: a reader that is not applied yet (PGRST202 / 404) or a failing call draws nothing, never an invented value", async () => {
  // discovery_center_feed_v1 / discovery_center_stats_v1 / admin_set_home_featured_discovery_v1 may be called before their SQL is applied
  assert.equal(await readThrough(async () => ({ data: null, error: { code: "PGRST202", message: "function not found" } })), null);
  assert.equal(await readThrough(async () => ({ data: null, error: { status: 404 } })), null);
  assert.equal(await readThrough(async () => { throw new Error("network"); }), null);
  assert.equal(await readThrough(async () => ({ data: "text", error: null })), null);
  assert.deepEqual(await readThrough(async () => ({ data: { featured: null }, error: null })), { featured: null });
  assert.equal(discoveryModel(null), null);
  assert.deepEqual(discoveryTotals(null), []);
});

test("the writers tile says what it counts: writers with a public profile and public material (not everyone who wrote)", () => {
  const tile = discoveryTotals({ writers_with_public_material: 15 }).find(row => row.key === "writers");
  assert.equal(tile.value, 15);
  assert.equal(tile.label, "כותבים בפרופיל ציבורי עם חומר");
});

test("the ciphers tile is titled by what it counts: the central library", () => {
  const tile = discoveryTotals({ ciphers_public: 116 }).find(row => row.key === "ciphers");
  assert.equal(tile.value, 116);
  assert.equal(tile.label, "צפנים בספרייה");
});

test("the five public Tzvi attachments sort with one stable identity, keep both dates, and link to the exact finding", () => {
  const at = "2026-12-01T20:15:49.558051+00:00";
  const rows = [
    ["1c1ac96e-e5b0-4cbd-84ff-085da291e5f7", "2860d1b5-8701-4d4e-afa1-e74c8955a4f4", "השגחה פרטית", 1020, "2026-08-25T19:47:05Z"],
    ["657e599f-36ab-49b4-8871-fff958d57fa8", "1035fa36-8a32-441d-8672-e36e89f857f1", "כרמים", 310, "2026-08-09T19:01:29Z"],
    ["8409d11f-0d5f-49d2-91af-96ccd8e7f7b4", "38ac8d16-9bee-4292-97c6-b02b0eee8cf6", "חי", 18, "2026-09-11T13:18:50Z"],
    ["b1d7ea8e-ee19-41e8-aa7e-604369bc6476", "67350db7-c72c-4e60-9a22-9b98f7aace6c", "ובחרת בחיים", 686, "2026-08-29T21:08:40Z"],
    ["bd0a2b6c-5b65-4d32-b80f-3ec4eaa1c355", "f613a512-de1c-4d3c-b52e-095894b22ab8", "עשרים", 620, "2026-08-09T19:01:29Z"],
  ].map(([id, finding_id, phrase, value, source_at]) => ({
    id, finding_id, phrase, value, source_at, at, type: "gematria", method: "רגיל", kind: "attachment", credit_name: "צבי (OPOC)", credit_slug: "tzvi-opoc",
  }));
  const sameCalculation = { id: "previous", phrase: "חי", value: 18, method: "רגיל" };
  const model = discoveryModel({ latest_discoveries: [sameCalculation, { ...sameCalculation, id: "different", method: "מילוי" }],
    world_activity: { items: [{ ...rows[0], at: rows[0].source_at, pinned: true }, ...rows], periods: {
    day: { discovery: 0, attachment: 5, researchers: [{ id: "tzvi-opoc", label: "צבי (OPOC)", slug: "tzvi-opoc", discovery: 0, attachment: 5 }],
      batches: [{ id: "world_337_zvi_atomic_01", label: "צבי (OPOC)", at, discovery: 0, attachment: 5 }] },
    } } });
  const { items, periods } = model.worldActivity;
  assert.deepEqual(items.map(item => item.value), [620, 686, 18, 310, 1020]);
  assert.ok(items.every(item => item.kind === "attachment" && item.type === "gematria" && item.at === at && item.sourceAt < at));
  assert.ok(items.every(item => item.href === `/world?finding=${item.finding}#finding-${item.finding}`));
  assert.equal(periods.day.discovery, 0);
  assert.equal(periods.day.researchers[0].attachment, 5);
  assert.equal(periods.day.batches[0].at, at);
  assert.deepEqual(model.latest.map(item => item.id), ["different"]);
});

test("all stored research families keep their own type; dates, identifiers and server counters fail closed", () => {
  const types = ["gematria", "anagram", "symmetry", "language", "cipher", "convergence"];
  const row = { phrase: "הביטוי", kind: "discovery", at: "2026-11-20T10:00:00Z", value: null };
  const items = types.map((type, index) => {
    const id = `00000000-0000-0000-0000-00000000000${index}`;
    return { ...row, type, id, finding_id: id };
  });
  const future = { ...items[2], id: "00000000-0000-0000-0000-0000000000f1", finding_id: "00000000-0000-0000-0000-0000000000f1", type: "mystery" };
  const result = discoveryWorldActivity({ items: [...items, { ...items[0], finding_id: "untrusted#anchor" },
    { ...items[1], at: "2026-11-29" }, future, { ...future, id: "00000000-0000-0000-0000-0000000000f2", finding_id: "00000000-0000-0000-0000-0000000000f2", type: "Bad Type!" },
    { ...items[3], phrase: {} }],
    periods: { day: { discovery: 0, attachment: 0 }, week: { discovery: 0 }, month: { discovery: -1, attachment: 2 }, total: { discovery: 20, attachment: 16 } } });
  // A type the producer adds later is admitted by its token and shown with the generic word; a malformed type is dropped.
  assert.deepEqual(result.items.map(item => item.type).sort(), [...types, "mystery"].toSorted());
  assert.equal(result.items.find(item => item.type === "mystery").typeLabel, "ממצא מחקר");
  assert.equal(result.items.find(item => item.type === "gematria").typeLabel, "גימטריה");
  assert.ok(result.items.every(item => item.value === null && item.kindLabel === "גילוי חדש"));
  assert.deepEqual(Object.keys(result.periods), ["day", "total"]);
  assert.equal(result.periods.total.discovery, 20, "the client never totals the visible rows");
  assert.equal(discoveryWorldActivity(undefined), null);
});

test("the world list: a library cipher links to its own page, a finding to its exact place; credit is optional; new and historical stay distinct", () => {
  const id = n => `10000000-0000-0000-0000-00000000000${n}`;
  const model = discoveryModel({ world_activity: { items: [
    { id: id(1), finding_id: id(1), kind: "discovery", type: "cipher", source: "cipher", slug: "שממשיח-72", at: "2026-11-09T10:00:00Z", phrase: "שממשיח", value: 72, credit_name: "יניב לוי", credit_slug: "yaniv" },
    { id: id(2), finding_id: id(2), kind: "attachment", type: "gematria", source: "research", slug: null, at: "2026-12-01T20:15:49Z", source_at: "2026-08-09T19:01:29Z", phrase: "חי", value: 18, method: "רגיל" },
    { id: id(3), finding_id: id(3), kind: "discovery", type: "cipher", source: "cipher", slug: "bad/slug", at: "2026-11-10T10:00:00Z", phrase: "בלי עמוד", value: null },
    { id: id(4), finding_id: id(4), kind: "discovery", type: "research", source: "research", at: "2026-11-11T10:00:00Z", phrase: "ממצא כללי", value: null },
  ], periods: { total: { discovery: 3, attachment: 1 } } } });
  const items = model.worldActivity.items;
  assert.deepEqual(items.map(item => item.phrase), ["חי", "ממצא כללי", "בלי עמוד", "שממשיח"], "newest first");
  const byId = Object.fromEntries(items.map(item => [item.id, item]));
  assert.equal(byId[id(1)].href, "/codes/%D7%A9%D7%9E%D7%9E%D7%A9%D7%99%D7%97-72");
  assert.equal(byId[id(1)].source, "cipher");
  assert.equal(byId[id(3)].href, `/world?finding=${id(3)}#finding-${id(3)}`, "an unsafe slug never becomes a link");
  assert.equal(byId[id(3)].source, "research");
  assert.equal(byId[id(2)].href, `/world?finding=${id(2)}#finding-${id(2)}`);
  assert.equal(byId[id(2)].kindLabel, "חומר היסטורי שחובר לעץ");
  assert.equal(byId[id(1)].kindLabel, "גילוי חדש");
  assert.equal(byId[id(2)].creditName, null, "no credit is invented for a private or unmatched author");
  assert.equal(byId[id(4)].typeLabel, "ממצא מחקר");
});
