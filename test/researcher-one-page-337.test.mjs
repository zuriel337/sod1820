// One page for every researcher (337, 25.12.2026): the material decides what appears, never the person. The same cases run for two writers.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fetchContributorPublicationCatalog, intakeNoteCredits, withAttestedGematria } from "../src/lib/research/contributorPublicationCatalog.js";
import { fetchContributorFindingsPage, CONTRIBUTOR_FINDINGS_PAGE } from "../src/lib/research/contributorFindingsProjection.js";
import { appendContributorFindingsPage, appendContributorPublicationCatalog, buildPublicContributorView, selectContributorItems, withSourceCatalog2029 } from "../src/components/contributor2029/publicContributor2029Model.js";
import { buildContributorFindingsProjection } from "../src/lib/research/contributorFindingsProjection.js";
import { buildContributorSourceCatalogProjection } from "../src/lib/research/contributorSourceCatalogProjection.js";
import { royalStats } from "../src/components/contributor2029/contributorRoyalStats2029.js";

const uuid = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const WRITERS = [
  { id: "c66f0464-0928-490e-be9b-66d8a87e7fc8", slug: "tzvi-opoc", display_name: "צבי (OPOC)", wa_names: ["OPOC1 OPOC1", "צבי"] },
  { id: uuid(900), slug: "second-writer", display_name: "כותבת לבדיקה", wa_names: ["כינוי לבדיקה"] },
];
const message = (writer, n, at, over = {}) => ({ id: uuid(n), created_at: at, text: `הודעה מספר ${n}`, image_url: null, thumb_url: null, source: "wa", status: "live",
  credit: writer.display_name, channel: "gilui-yomi", link_url: null, speaker: null, contributor_id: writer.id, topics: [], expires_at: null, ...over });
const PICTURE = "https://example.supabase.co/storage/v1/object/public/reality/one.jpg";

function viewOf(writer, { catalogue = {} } = {}) {
  const sourceMessages = [message(writer, 1, "2026-12-01T10:00:00Z"), message(writer, 2, "2026-12-20T10:00:00Z", { image_url: PICTURE, topics: ["גאולה"] }),
    message(writer, 3, "2026-12-22T10:00:00Z", { status: "intake", text: "עדיין ממתינה" }),
    message(writer, 4, "2026-12-23T10:00:00Z", { channel: "main", source: "auto", text: "📰 פוסט חדש: טיוטה שלא פורסמה", link_url: "/draft-post" })];
  const projection = { ...buildContributorFindingsProjection({ contributor: writer, sourceMessages }), mode: "public_view", availability: { sources: "ok", research: "ok" },
    loadState: { researchObjectsTreeOnly: true } };
  const view = withSourceCatalog2029({ ...buildPublicContributorView(projection, writer), canonicalHref: `/community/researcher/${writer.slug}` },
    buildContributorSourceCatalogProjection(projection), { worldHref: "/world?view=sources" });
  const ok = (rows) => ({ rows, complete: true, availability: "ok" });
  return appendContributorPublicationCatalog(view, {
    posts: ok([{ id: 10, slug: "a-post", title: "מאמר", date: "2026-12-10T10:00:00Z", author: writer.display_name, source: "sod1820" }]),
    ciphers: ok([{ id: uuid(20), slug: "c-one", title: "צופן", status: "published", visibility: "public", created_at: "2026-12-11T10:00:00Z", attributionBasis: "source_author_credit" }]),
    topics: ok([{ slug: "t-one", title: "טופיק", status: "approved", approved_at: "2026-12-12T10:00:00Z" }]),
    gematria: ok([{ kind: "gematria", ref_id: uuid(30), created_at: "2026-12-13T10:00:00Z", title: "ביטוי", excerpt: "ביטוי = 433" }]),
    reality: ok([{ id: uuid(40), name: "תיעוד", image_url: PICTURE, source: "update", published: 1, min_tier: 0, curator_hidden: false }]),
    ...catalogue }, writer);
}

for (const writer of WRITERS) {
  test(`${writer.slug}: every kind of public material sits in the one list, newest first, each at its own address`, () => {
    const view = viewOf(writer), all = selectContributorItems(view, "all", "newest").rows;
    assert.deepEqual(all.map((item) => item.kind), ["message", "gematria", "topic", "ciphers", "post", "message"]);
    const href = Object.fromEntries(all.map((item) => [item.id, item.href]));
    assert.equal(href["post:10"], "/post/a-post");
    assert.equal(href["topic:t-one"], "/topic/t-one");
    assert.equal(href[`els:${uuid(20)}`], "/codes/c-one");
    assert.equal(href[`channel_updates:${uuid(2)}`], `/world?view=sources&source=${writer.slug}&sourceRef=channel_updates%3A${uuid(2)}#source-occurrence-${uuid(2)}`);
    assert.ok(all.every((item) => item.href));
  });
  test(`${writer.slug}: each kind has its own filter; a waiting message appears nowhere`, () => {
    const view = viewOf(writer), count = (section) => selectContributorItems(view, section, "newest").rows.length;
    assert.deepEqual(["writings", "sources", "gematria", "ciphers", "topics", "reality", "media"].map(count), [1, 2, 1, 1, 1, 1, 1]);
    assert.equal(JSON.stringify(view).includes("עדיין ממתינה"), false);
  });
  test(`${writer.slug}: the site's automatic new-post notice is not the writer's message, so a draft's title is not told`, () => {
    const view = viewOf(writer);
    assert.equal(/טיוטה שלא פורסמה|draft-post/.test(JSON.stringify(view)), false);
    assert.equal(view.unattributed, false);
  });
  test(`${writer.slug}: a published reality picture marks the writer's own message and adds no second copy`, () => {
    const view = viewOf(writer), [item] = selectContributorItems(view, "reality", "newest").rows;
    assert.equal(item.id, `channel_updates:${uuid(2)}`); assert.equal(item.mediaUrl, PICTURE); assert.deepEqual(item.sourceTopics, ["גאולה"]);
    assert.equal(view.items.filter((row) => row.mediaUrl === PICTURE).length, 1);
    for (const hidden of [{ published: null }, { min_tier: 5 }, { curator_hidden: true }]) {
      const row = { id: uuid(40), name: "תיעוד", image_url: PICTURE, source: "update", published: 1, min_tier: 0, curator_hidden: false, ...hidden };
      assert.equal(selectContributorItems(viewOf(writer, { catalogue: { reality: { rows: [row], complete: true, availability: "ok" } } }), "reality", "newest").rows.length, 0);
    }
  });
}

test("the intake credit is proven by the word's own source note, for any researcher", () => {
  assert.equal(intakeNoteCredits("מאת OPOC1 OPOC1", ["OPOC1 OPOC1"]), true);
  assert.equal(intakeNoteCredits("הגילוי היומי 13.7.2026 · הביא יצחק שחר קנדרו", ["יצחק שחר קנדרו"]), true);
  assert.equal(intakeNoteCredits("צבי — העוגן", ["צבי"]), true);
  assert.equal(intakeNoteCredits("מאת צביקה", ["צבי"]), false);
  assert.equal(intakeNoteCredits("שרשרת: [620]", ["צבי"]), false);
  assert.equal(intakeNoteCredits("משולש צבי = 284", ["צבי"]), false);
  assert.equal(intakeNoteCredits(null, ["צבי"]), false);
});

test("only attested intake words join the writer's gematria; dictionary words tagged by a match stay out", async () => {
  const rows = [
    { id: "a", phrase: "בריאת האדם", ragil: 663, source: "wa-vip", vip_source: "כינוי לבדיקה", notes: "מאת כינוי לבדיקה", created_at: "2026-07-03T00:00:00Z" },
    { id: "b", phrase: "חי", ragil: 18, source: "promoted:raw_docx_v2", vip_source: "כינוי לבדיקה", notes: null, created_at: "2026-06-18T00:00:00Z" },
    { id: "c", phrase: "שיטה אחרת", ragil: 5, other_method: "אתבש", source: "wa-vip", vip_source: "כינוי לבדיקה", notes: "מאת כינוי לבדיקה", created_at: "2026-07-03T00:00:00Z" },
    { id: "d", phrase: "של אחרת", ragil: 7, source: "wa-vip", vip_source: "מישהי אחרת", notes: "מאת מישהי אחרת", created_at: "2026-07-03T00:00:00Z" },
  ];
  const query = new Proxy({}, { get: (_, key) => key === "range" ? async () => ({ data: rows, error: null }) : () => query });
  const catalogue = await fetchContributorPublicationCatalog(WRITERS[1], { client: { from: () => query }, families: ["attestedGematria"],
    attributionReader: async (identity) => ({ identity, names: [identity.display_name, ...identity.wa_names] }) });
  assert.deepEqual(catalogue.attestedGematria.rows.map((row) => row.excerpt), ["בריאת האדם = 663"]);
  const known = { kind: "gematria", ref_id: "z", title: "בריאת האדם", excerpt: "בריאת האדם = 663" };
  assert.equal(withAttestedGematria({ gematria: { rows: [known], complete: true, availability: "ok" }, ...catalogue }).gematria.rows.length, 1, "a word is listed once");
  assert.equal(withAttestedGematria({ gematria: { rows: [], complete: true, availability: "ok" }, attestedGematria: { rows: [], complete: false, availability: "unavailable" } }).gematria.complete, false);
});

test("findings are read a page at a time by the message's stable identity; the list never hides a gap", async () => {
  const writer = WRITERS[1], finding = (n, at, over = {}) => ({ id: uuid(100 + n), created_at: at, kind: "equality", statement: `ממצא ${n}`, value: 100, status: "approved",
    contributor: writer.display_name, source_contributor_id: writer.id, privacy_scope: "public", meta: {}, ...over });
  const page = Array.from({ length: CONTRIBUTOR_FINDINGS_PAGE }, (_, i) => finding(i, `2026-12-${String(24 - Math.floor(i / 12)).padStart(2, "0")}T10:00:00Z`));
  const seen = [];
  const query = new Proxy({}, { get: (_, key) => key === "range" ? async (...range) => { seen.push(range); return { data: range[0] ? page.slice(0, 1) : page, count: range[0] ? null : 61, error: null }; }
    : key === "then" ? undefined : (...args) => { if (key === "or") seen.push(args[0]); return query; } });
  const read = await fetchContributorFindingsPage({ ...writer, display_name: "", wa_names: [] }, { client: { from: () => query } });
  assert.equal(read.total, 61); assert.equal(read.next, CONTRIBUTOR_FINDINGS_PAGE); assert.equal(read.complete, false);
  assert.equal(seen[0], `source_contributor_id.eq.${writer.id}`);
  const base = viewOf(writer), old = { id: "finding:old", type: "findings", kind: "finding", date: "2026-01-01T00:00:00Z", title: "ותיק", publicStatus: "canonical" };
  const view = appendContributorFindingsPage({ ...base, items: [...base.items, old] }, read, writer);
  const rows = selectContributorItems(view, "findings", "newest").rows;
  assert.equal(rows.filter((item) => item.kind === "finding").length, CONTRIBUTOR_FINDINGS_PAGE);
  assert.equal(rows.some((item) => item.id === "finding:old"), false);
  assert.equal(selectContributorItems(view, "all", "newest").rows.some((item) => item.id === "finding:old"), true);
  assert.match(rows.find((item) => item.kind === "finding").href, /^\/world\?finding=[0-9a-f-]{36}#finding-[0-9a-f-]{36}$/);
  const done = appendContributorFindingsPage(view, { rows: [finding(99, "2026-11-01T10:00:00Z", { privacy_scope: "private" }), finding(98, "2026-11-01T10:00:00Z", { source_contributor_id: uuid(1) })], total: null, next: 62, complete: true }, writer);
  assert.equal(selectContributorItems(done, "findings", "newest").rows.some((item) => item.id === "finding:old"), true);
  assert.equal(done.items.some((item) => [`finding:${uuid(199)}`, `finding:${uuid(198)}`].includes(item.id)), false, "private and another writer's findings stay out");
  assert.equal(done.findings.total, 61);
});

test("the numbers count each item once, and the tree's findings are not called all the findings", () => {
  const view = { ...viewOf(WRITERS[0]), partial: false, deferred: false, discoveries: { availability: "ok", complete: true, history: [{ id: "1", value: 433 }] } };
  const stats = royalStats({ ...view, items: [...view.items, { id: "finding:x", type: "findings", kind: "finding", date: null }] });
  assert.equal(stats.tiles.find((tile) => tile.key === "findings").label, "ממצאים בעץ");
  assert.equal(stats.total, view.items.length + 1);
  const counted = royalStats({ ...view, findings: { total: 7315, complete: false } }).tiles.find((tile) => tile.key === "findings");
  assert.deepEqual([counted.label, counted.value], ["ממצאים", 7315]);
});

test("no page, loader or model of the researcher page branches on a person", () => {
  for (const file of ["src/pages/PublicContributor2029Page.jsx", "src/components/contributor2029/loadPublicContributor2029.js", "src/components/contributor2029/publicContributor2029Model.js", "src/components/contributor2029/contributorRoyalStats2029.js"]) {
    const text = readFileSync(new URL(`../${file}`, import.meta.url), "utf8");
    assert.doesNotMatch(text, /tzvi-opoc|c66f0464|source_catalog/, file);
  }
});
