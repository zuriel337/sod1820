import test from "node:test";
import assert from "node:assert/strict";
import {
  TREASURY_TOPICS_2029, buildTreasuryDocs2029, familyFromEdges2029, familyMatch2029, filterTreasury2029,
  topicMatch2029, treasuryDate2029, treasuryFace2029, treasuryFilters2029, treasuryGate2029, treasuryYears2029,
} from "../src/lib/research/realityTreasury2029.js";

const lotto = TREASURY_TOPICS_2029.find((t) => t.key === "lotto");
const gallery = { id: "g1", wp_gallery_id: 7, name: "גלרית 14" };
const second = { id: "g2", wp_gallery_id: 8, name: "רמזים תשפא" };
// מזהי מקור אמיתיים הם UUID; הקישור למקור נבנה רק להם.
const names = new Map();
const uid = (id) => names.get(id) ?? names.set(id, `00000000-0000-4000-8000-${String(names.size + 1).padStart(12, "0")}`).get(id);
const short = (uuid) => [...names].find(([, value]) => value === uuid)?.[0] ?? uuid;
const row = (id, extra = {}) => ({ id: uid(id), gallery_id: "g1", wp_gallery_id: 7, image_url: `https://x.test/${id}.jpg`,
  published: 1, min_tier: 0, curator_hidden: false, name: "", description: "", all_values: [], source: "hugeit_migration", ...extra });

test("family comes only from the tree's ×10 edges", () => {
  const edges = [{ a: 14, b: 140 }, { a: 140, b: 1400 }, { a: 16, b: 160 }, { a: 140, b: 14 }];
  assert.deepEqual(familyFromEdges2029(14, edges), [14, 140, 1400]);
  assert.deepEqual(familyFromEdges2029(16, edges), [16, 160]);
  assert.deepEqual(familyFromEdges2029(41, edges), [41]);
});

test("hidden, unpublished and paid rows never enter; one file in two galleries is one document", () => {
  const docs = buildTreasuryDocs2029({
    gals: [gallery, second],
    imgs: [row("a"), row("hidden", { curator_hidden: true }), row("draft", { published: 0 }), row("paid", { min_tier: 1 }),
      row("copy", { gallery_id: "g2", wp_gallery_id: 8, image_url: "https://x.test/a.jpg", primary_value: 45 }),
      row("orphan", { gallery_id: "zz" })],
  });
  assert.equal(docs.length, 1);
  assert.deepEqual(docs[0].galleries.map((g) => g.wp), [7, 8]);
  assert.deepEqual(docs[0].primaries, [45]);
});

test("date states its basis; an upload-folder month is never shown as a date", () => {
  assert.equal(treasuryDate2029(row("a", { name: "עדכון 4.10.2017", occurred_at: "2017-07-01" })).label, "04.10.2017");
  const archive = treasuryDate2029(row("b", { occurred_at: "2017-07-01", date_derived: "path" }));
  assert.deepEqual([archive.label, archive.year], ["", null]);
  assert.equal(treasuryDate2029(row("e", { occurred_at: "2017-07-01" })).year, null);
  assert.equal(treasuryDate2029(row("f", { occurred_at: "2021-03-04", date_derived: "name" })).label, "04.03.2021");
  assert.equal(treasuryDate2029(row("c", { source: "update", occurred_at: "2026-12-16" })).basis, "תאריך האירוע");
  assert.equal(treasuryDate2029(row("d")).year, null);
});

test("core family match is stored value, family gallery or tag; a mere mention needs the wide switch", () => {
  const docs = buildTreasuryDocs2029({ gals: [gallery, second], galleryExtras: [{ id: "g1", anchor_number: 14 }], imgs: [
    row("anchor"),
    row("primary", { gallery_id: "g2", wp_gallery_id: 8, primary_value: 140 }),
    row("mention", { gallery_id: "g2", wp_gallery_id: 8, all_values: [14] }),
  ] });
  const by = Object.fromEntries(docs.map((d) => [short(d.id), familyMatch2029(d, [14, 140])]));
  assert.deepEqual(by, { anchor: "core", primary: "core", mention: "mentioned" });
  const families = { 14: [14, 140] };
  assert.equal(filterTreasury2029(docs, treasuryFilters2029("?family=14"), { families }).items.length, 2);
  assert.equal(filterTreasury2029(docs, treasuryFilters2029("?family=14&wide=1"), { families }).items.length, 3);
});

test("topic: tag or explicit word is included, a weak word is only a suggestion", () => {
  assert.equal(topicMatch2029({ tags: ["מספרי לוטו"], name: "", description: "" }, lotto), "core");
  assert.equal(topicMatch2029({ tags: [], name: "", description: "זכה בלוטו" }, lotto), "core");
  assert.equal(topicMatch2029({ tags: [], name: "", description: "בהגרלה של אתמול" }, lotto), "suggested");
  assert.equal(topicMatch2029({ tags: [], name: "רכבת", description: "" }, lotto), null);
});

test("filters combine, order newest first, group by year and show one face value", () => {
  const docs = buildTreasuryDocs2029({ gals: [gallery], extras: [{ id: uid("new"), tags: ["לוטו"], importance: 20 }], imgs: [
    row("old", { name: "עדכון 1.1.2018", description: "לוטו", primary_value: 14 }),
    row("new", { name: "עדכון 1.1.2022", primary_value: 54, all_values: [14, 54] }),
    row("other", { name: "עדכון 1.1.2022", primary_value: 14 }),
  ] });
  const result = filterTreasury2029(docs, treasuryFilters2029("?topic=lotto&family=14&wide=1"), { families: { 14: [14] } });
  assert.deepEqual(result.items.map((d) => short(d.id)), ["new", "old"]);
  assert.deepEqual(treasuryYears2029(result.items).map((y) => y.year), ["2022", "2018"]);
  assert.equal(treasuryFace2029(result.items[0], [14]), 14);
  assert.equal(treasuryFace2029(result.items[0], null), 54);
  assert.equal(filterTreasury2029(docs, treasuryFilters2029("?important=1")).items.length, 1);
  const gate = treasuryGate2029(result.items, [{ slug: "t", title: "ציר", numbers: [14], image_ids: [uid("new")] }, { slug: "u", title: "אחר", numbers: [9] }], [14]);
  assert.deepEqual([gate.documents, gate.from, gate.to, gate.topics.map((t) => t.slug)], [2, "2018", "2022", ["t"]]);
});

test("category is the stored image type, and a date range keeps only verified dates", () => {
  const docs = buildTreasuryDocs2029({ gals: [gallery], imgs: [
    row("g", { name: "עדכון 5.5.2022", image_type: "gematria" }),
    row("h", { name: "עדכון 5.5.2020", image_type: "hint" }),
    row("n", { image_type: "hint", occurred_at: "2022-05-01" }),
  ] });
  const ids = (q) => filterTreasury2029(docs, treasuryFilters2029(q)).items.map((d) => short(d.id));
  assert.deepEqual(ids("?kind=hint"), ["h", "n"]);
  assert.deepEqual(ids("?from=2022-01-01&to=2022-12-31"), ["g"]);
  assert.deepEqual(ids("?year=none"), ["n"]);
  assert.equal(treasuryFilters2029("?kind=other&from=yesterday").kind, null);
});

test("unknown query values are ignored", () => {
  const f = treasuryFilters2029("?topic=secret&family=abc&year=99&view=x");
  assert.deepEqual([f.topic, f.family, f.year, f.view], [null, null, null, "years"]);
});
