import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { buildPublicReadingWorker, PUBLIC_READING_READ_RPCS } from "../public-reading-deploy/transport.js";
import { COLLECTIVE_READ_ADMITTED_2029, loadWorldRealm2029, realmDocs2029, realmSeries2029, realmTopics2029 } from "../src/lib/research/worldRealm2029.js";
import { numberExpressionFocusHref } from "../src/lib/research/numberExpressionFocus.js";
import { TIME_DISCOVERIES } from "../src/lib/research/timeDiscoveries2029.js";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const gallery = { id: "11111111-1111-4111-8111-111111111111", name: "רמזים", wp_gallery_id: 105 };
const image = (n, extra = {}) => ({ id: `22222222-2222-4222-8222-22222222222${n}`, gallery_id: gallery.id, wp_gallery_id: 105, gallery, image_url: `https://example.test/${n}.jpg`,
  published: 1, min_tier: 0, curator_hidden: false, name: `תיעוד ${n}`, description: "", primary_value: 14, all_values: [14], related_values: [], source: "update", image_type: "image", occurred_at: null, ...extra });

test("the stream window shows public documents with a stored primary number, once each, and never a private or hidden one", () => {
  const docs = realmDocs2029([image(1), image(1), image(2, { primary_value: null }), image(3, { min_tier: 2 }), image(4, { published: 0 }), image(5, { curator_hidden: true }), image(6, { image_type: "video" }), image(7)]);
  assert.deepEqual(docs.map((doc) => doc.name), ["תיעוד 1", "תיעוד 7"]);
  assert.equal(docs[0].date.label, "", "no recorded date is shown as no date, never as the upload day");
});

test("a series shows its recorded name and numbers only; its unverified reading never leaves the reader", () => {
  const [row] = realmSeries2029([{ id: "a", name: "ירידת החומר — משפחת הספרה 4", numbers: [44, 214, "x"], narrative: "טענה", related_phrases: ["ביטוי"] }, { id: "b", name: "", numbers: [1, 2] }]);
  assert.deepEqual(row, { id: "a", name: "ירידת החומר", numbers: [44, 214] });
  assert.doesNotMatch(read("src/lib/research/worldRealm2029.js"), /select\([^)]*(narrative|related_phrases|reading_rule)/);
});

test("a topic is a gate only with pictures the reader may see, ordered by them, and carries its own number", () => {
  assert.deepEqual(realmTopics2029([{ slug: "a", title: "358 — משיח", numbers: [358], image_ids: ["1", "1"] }, { slug: "b", title: "16 — ציר", numbers: [], image_ids: ["1", "2"] }, { slug: "c", title: "ריק", image_ids: [] }, { slug: "d", title: "1820 — קוד", numbers: [1820], image_ids: ["7", "8", "9"] }], new Set(["1", "2"])),
    [{ slug: "b", value: null, name: "ציר", count: 2 }, { slug: "a", value: 358, name: "משיח", count: 1 }]);
});

test("one failed read never hides another room and is told apart from an empty one", async () => {
  const answer = (table) => (table === "number_series" ? { data: [{ id: "a", name: "סדרה", numbers: [1, 11] }], error: null } : { data: null, error: { message: "down" } });
  const client = { from: (table) => new Proxy({}, { get: (_, key, self) => (key === "then" ? (ok, no) => Promise.resolve(answer(table)).then(ok, no) : () => self) }) };
  const realm = await loadWorldRealm2029({ client });
  assert.deepEqual([realm.docs, realm.family, realm.topics, realm.series.length], [null, null, null, 1]);
  assert.match(read("src/components/research/WorldRealm2029.jsx"), /לא נטען כרגע/);
});

test("the rooms own no store, write, engine or journey: every door is an address that already exists", () => {
  const view = read("src/components/research/WorldRealm2029.jsx") + read("src/lib/research/worldRealm2029.js");
  assert.doesNotMatch(view, /\.(insert|update|upsert|delete|rpc)\(|localStorage|sessionStorage/);
  for (const door of ["/reality", "/reality#family=16&view=river", "/timeline", "/world?view=explore", "/world?view=access", "/world?view=connections", "/codes", "/gematria", "/community/chat", "/community/researchers"])
    assert.ok(view.includes(`to="${door}"`), door);
  assert.match(view, /נהר 14, מועמד/); assert.match(view, />נהר הלוטו</); assert.match(view, />נהר 14 עם 45</);
  assert.equal(TIME_DISCOVERIES.filter((item) => item.value === 787)[0].phrase, "השבעתי");
  assert.ok(numberExpressionFocusHref(878, { expression: "משיח", method: "מילוי" }));
  assert.match(view, /m\.getCollectiveCount\("number", row\.entity_ref\)/); // the canonical count, never the ranking's own
});

test("the World loads its rooms only on the opening view and only on demand", () => {
  const page = read("src/pages/World2029Page.jsx");
  assert.match(page, /const WorldRealm2029 = React\.lazy\(/);
  assert.match(page, /\{onStart \? <React\.Suspense[^\n]*<WorldRealm2029 onSearch=\{searchFromOrbit\} \/>/);
});

test("a topic and a picture lead on to their own place, and the topic's way back is exact", () => {
  const topic = read("src/pages/Topic2029Page.jsx"), pictures = read("src/pages/Gallery2029Page.jsx");
  assert.match(topic, /worldNodeLocation\(clean\(projection\.entityRef\)/);
  assert.match(topic, /state=\{worldReturnLinkState\(projection\.canonicalPath\)\}/);
  assert.match(topic, /\/reality#card=/);
  assert.match(pictures, /\/reality#doc=/);
});

test("what the community researches is read on a press only (the reader scans every collection), says how many researchers and never who", () => {
  const view = read("src/components/research/WorldRealm2029.jsx");
  assert.match(view, /onClick=\{askResearched\}>מה הקהילה חוקרת</);
  assert.doesNotMatch(view, /useNear\(readResearched\)/);
  assert.match(view, /getTopCollective\(3, 5\)/);
  assert.equal(COLLECTIVE_READ_ADMITTED_2029, PUBLIC_READING_READ_RPCS.includes("top_collective"), "the button exists only where the public reader admits its read");
  assert.doesNotMatch(view, /row\.title/, "the reader's free-text title is not shown");
});

test("a guest's reads for the rooms pass the published site's own worker (the plain local build has none)", async () => {
  const api = "https://linswmnnkjxvweumprav.supabase.co/rest/v1/";
  const ask = async (path) => {
    let listener, reply;
    vm.runInNewContext(buildPublicReadingWorker("a".repeat(40)), { Request, Response, URL, Set, Map, JSON, atob, fetch: async () => new Response("[]", { status: 200 }), self: { location: { origin: "https://preview.invalid" }, addEventListener: (name, run) => { if (name === "fetch") listener = run; } } });
    listener({ request: new Request(api + path, { headers: { authorization: "Bearer synthetic.jwt.signature" } }), respondWith(value) { reply = value; } });
    return reply ? (await reply).status : "browser";
  };
  for (const path of ["gallery_images?select=id", "topic_cards_public?select=slug", "number_series?select=id", "nodes?select=id", "edges?select=from_node", "els_records?select=id", "rpc/world_group_source_arrivals_v2?p_limit=40"])
    assert.notEqual(await ask(path), 403, path);
  assert.equal((await ask("rpc/top_collective?min_users=3&lim=5")) === 403, !COLLECTIVE_READ_ADMITTED_2029);
});
