import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { writerGematriaDiscovery, fetchContributorPublicationCatalog } from "../src/lib/research/contributorPublicationCatalog.js";
import { writerDiscoveryView2029 } from "../src/components/contributor2029/writerDiscoveries2029.js";
import { discoveryGroups } from "../src/lib/research/discoveryCenter2029.js";
import { PUBLIC_READING_GET_RPCS } from "../public-reading-deploy/transport.js";

// The shape writer_public_material_v1 returns for kind "gematria" (live rows of 26.11.2026, shortened).
const row = (id, at, phrase, value, method) => ({ kind: "gematria", ref_id: id, created_at: at, dedupe_key: `gw:${id}`, title: phrase,
  excerpt: `${phrase} = ${value}${method ? ` (${method})` : ""}` });
const SHACHAR = [
  row("f2", "2026-11-26T15:14:15Z", "המשיח מתחבא בארון", 1073), row("fc", "2026-11-26T15:14:15Z", "ברוך פודה ומציל ברוך שמו", 1073),
  row("d0", "2026-11-26T15:14:15Z", "עוד אודנו ישועת פני", 1073), row("bd", "2026-11-26T15:14:15Z", "גדול יהוה ומהלל מאד", 1073),
  row("9c", "2026-11-26T15:14:15Z", "רוסיה איראן סין ארהב", 1237, "מסתתר"), row("82", "2026-11-26T15:14:15Z", "גדעון איזנקוט ראש הממשלה", 1237),
  row("6f", "2026-11-26T15:14:15Z", "מתן כהנא", 566),
];

test("the reader's discovery identity is parsed exactly: phrase, value, method", () => {
  assert.deepEqual(writerGematriaDiscovery(SHACHAR[4]), { id: "9c", phrase: "רוסיה איראן סין ארהב", value: 1237, method: "מסתתר", createdAt: "2026-11-26T15:14:15Z" });
  assert.equal(writerGematriaDiscovery({ ...SHACHAR[0], kind: "research" }), null);
  assert.equal(writerGematriaDiscovery({ ...SHACHAR[0], excerpt: "no value" }), null);
});

test("Shachar's seven discoveries: 1237, 566 and 1073 are all at the head, bundled by number, source dates kept", () => {
  const view = writerDiscoveryView2029({ rows: SHACHAR, complete: true, availability: "ok" });
  assert.equal(view.history.length, 7);
  assert.deepEqual(view.groups.map((g) => [g.value, g.count, g.total]).sort((a, b) => a[0] - b[0]), [[566, 1, 1], [1073, 4, 4], [1237, 2, 2]]);
  assert.ok(view.groups.every((g) => g.latestAt === "2026-11-26T15:14:15Z"));
});

test("a batch of one number never pushes another number out of the window", () => {
  const older = row("old", "2026-10-01T00:00:00Z", "ישן", 42);
  const batch = Array.from({ length: 12 }, (_, i) => row(`b${i}`, `2026-11-2${i % 9}T00:00:00Z`, `ביטוי ${i}`, 1073));
  const view = writerDiscoveryView2029({ rows: [...batch, older], complete: true, availability: "ok" });
  // The window is 10 rows; the full history keeps all 13 in source-time order (newest first).
  assert.equal(view.history.length, 13);
  assert.equal(view.history.at(-1).id, "old");
  assert.equal(view.groups.find((g) => g.value === 1073).total, 12);
});

test("the catalogue reads gematria from the canonical writer reader with keyset pages", async () => {
  const calls = [];
  const client = { rpc: (name, args, options) => { calls.push({ name, args, options });
    const rows = args.p_before_at ? [SHACHAR[6]] : Array.from({ length: 100 }, (_, i) => row(`r${i}`, "2026-11-26T15:14:15Z", `ב${i}`, 1073));
    return Promise.resolve({ data: rows, error: null }); }, from: () => { throw new Error("no table read expected"); } };
  const out = await fetchContributorPublicationCatalog({ id: "e4fc2c19-9669-49e5-9564-d27cc3558f67", slug: "shachar-kandro" }, { client, families: ["gematria"] });
  assert.equal(out.gematria.availability, "ok");
  assert.equal(out.gematria.complete, true);
  assert.equal(out.gematria.rows.length, 101);
  assert.deepEqual(calls.map((c) => [c.name, c.args.p_kind, c.options?.get]), [["writer_public_material_v1", "gematria", true], ["writer_public_material_v1", "gematria", true]]);
  assert.equal(calls[1].args.p_before_key, "gw:r99");
});

test("the public site lets the canonical writer reader through (GET only), and no reader or store was added", () => {
  assert.ok(PUBLIC_READING_GET_RPCS.includes("writer_public_material_v1"));
  const loader = readFileSync(new URL("../src/components/contributor2029/loadPublicContributor2029.js", import.meta.url), "utf8");
  // The general writer page no longer uses the always-failing Topic reader (it marked every page partial); the source-catalogue
  // page (tzvi-opoc) does not read Topic availability, so its guard stays as it was.
  assert.equal(loader.match(/anonymous_topic_reader_unavailable/g)?.length, 1);
  assert.match(loader, /topicsReader: async \(\) => \[\]/);
  assert.match(loader, /"gematria"\]/);
});

test("center groups keep the server order: anchors first, then the rest, newest first, nothing dropped", () => {
  const groups = discoveryGroups([
    { value: 566, credit_name: "יצחק שחר קנדרו", credit_slug: "shachar-kandro", latest_at: "2026-11-26T15:14:15Z", window_count: 1, total_count: 1, is_anchor: true,
      members: [{ id: "6f", phrase: "מתן כהנא", method: "רגיל", value: 566, created_at: "2026-11-26T15:14:15Z" }] },
    { value: 1073, credit_name: "יצחק שחר קנדרו", credit_slug: "shachar-kandro", latest_at: "2026-11-26T15:14:15Z", window_count: 4, total_count: 4, is_anchor: false,
      members: SHACHAR.slice(0, 4).map((r) => ({ id: r.ref_id, phrase: r.title, method: "רגיל", value: 1073, created_at: r.created_at })) },
  ]);
  assert.deepEqual(groups.map((g) => [g.value, g.anchor, g.count, g.creditSlug]), [[566, true, 1, "shachar-kandro"], [1073, false, 4, "shachar-kandro"]]);
  assert.equal(discoveryGroups(undefined), null, "an older server keeps the flat list");
});

test("the proposed SQL reads anchors only from the canonical registries and writes no anchor number", () => {
  const sql = readFileSync(new URL("../docs/reviews/writer-continuity-20261129/discovery_center_feed_v1_latest_groups.sql", import.meta.url), "utf8");
  const anchors = sql.slice(sql.indexOf("anchors AS"), sql.indexOf("win AS"));
  assert.match(anchors, /public\.number_anchors/);
  assert.match(anchors, /public\.anchor_families WHERE status IN \('approved_anchor', 'featured'\)/);
  assert.doesNotMatch(anchors, /\b(566|1237|1073)\b/);
  assert.match(sql, /'latest_discoveries'/, "the existing key stays for older clients");
});

test("a reader that does not apply to this writer is not a missing read (no stale 'partial' notice)", async () => {
  const { buildPublicContributorView } = await import("../src/components/contributor2029/publicContributor2029Model.js");
  const identity = { id: "c1", slug: "shachar-kandro", display_name: "יצחק שחר קנדרו" };
  const base = { mode: "public_view", contributor: { id: "c1" }, sourceGroups: [], contributions: [], topics: [], loadState: {} };
  assert.equal(buildPublicContributorView({ ...base, availability: { research: "ok", sources: "ok", contributions: "ok", topics: "ok", publicMedia: "not_applicable" } }, identity).partial, false);
  assert.equal(buildPublicContributorView({ ...base, availability: { research: "unavailable", publicMedia: "not_applicable" } }, identity).partial, true);
});

test("a shared display name ('חוקר') is a complete empty answer for name-credited families, never 'unavailable'", async () => {
  const me = { id: "c1", slug: "r-1", display_name: "חוקר", user_id: "u1", wa_names: [], active: true };
  const other = { id: "c2", slug: "r-2", display_name: "חוקר", user_id: "u2", wa_names: [], active: true };
  const reads = [];
  const client = { from: (table) => { reads.push(table); const q = { select: () => q, or: () => q, in: () => q, eq: () => q, order: () => q,
    range: () => Promise.resolve({ data: table === "els_records" ? [{ id: "e1", slug: "x", owner_user_id: "u1", author_name: null, status: "published", visibility: "public" }] : [], error: null }) }; return q; },
    rpc: () => Promise.resolve({ data: [], error: null }) };
  const attributionReader = async () => ({ identity: me, names: [] });   // the name is not unique, so it attributes nothing
  const out = await fetchContributorPublicationCatalog(me, { client, attributionReader, families: ["posts", "insights", "topics", "ciphers"] });
  for (const family of ["posts", "insights", "topics"]) {
    assert.equal(out[family].availability, "ok", family);
    assert.equal(out[family].complete, true, family);
    assert.deepEqual(out[family].rows, [], family);
  }
  assert.equal(out.ciphers.rows.length, 1, "the identity's own account still attributes its cipher");
  assert.ok(!reads.includes("posts") && !reads.includes("insights") && !reads.includes("topic_cards_public"), "nothing is read by the shared name");
  void other;
});
