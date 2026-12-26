// 337 · ציר ההתגלות לכל מספר: ממצאי החוקרים, שלושת החתכים, צירוף הבחירות, והספירות שאינן ציון. הביטויים כאן ציבוריים; שם החוקר והמזהים נכתבו לבדיקה.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { buildRevelation2029, revelationCut2029, revelationFocus2029, revelationGround2029, revelationLens2029, revelationPicked2029, revelationRays2029 } from "../src/lib/research/revelation2029.js";
import { findingClaim2029, findingItems2029, findingQuotes2029, versesIn2029 } from "../src/lib/research/revelationFindings2029.js";
import { moreRevelation2029, readRevelation2029 } from "../src/lib/research/revelationRead2029.js";

const read = (path) => fs.readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const NOW = Date.parse("2026-12-25T12:00:00Z"), uuid = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`, WHO = "חוקר לדוגמה";
let serial = 100;
const found = (from, title, more = {}) => { const id = uuid(serial++); return { id, sourceRef: `channel_updates:${uuid(from)}`, title, contributor: WHO, kindLabel: "טענת מחקר", status: "approved", findingHref: `/world?finding=${id}`, sourceHref: `/world?view=sources&sourceRef=${uuid(from)}`, sourceCreatedAt: "2026-07-17T03:40:25Z", ...more }; };
const listed = (findings, more = {}) => ({ id: "c", slug: "seven", title: "1032 — רחום וחנון", subtitle: "", numbers: [1032], findings, status: "approved", approved_at: "2026-08-07T10:00:00Z", created_by: WHO, image_ids: [], quality: 0, meter_score: 68, highlight_numbers: [1032], ...more });
const message = (n, more) => ({ id: uuid(n), text: "", image_url: null, thumb_url: null, channel: "or-geula", status: "live", page_only: false, group_source_intake_public: false, expires_at: null, created_at: "2026-12-23T08:00:00Z", link_url: null, credit: null, seo_title: null, topics: [], ...more });
const axis = (number, more = {}) => buildRevelation2029({ number, now: NOW, ...more });
const ray = (made, key, items) => revelationRays2029(made, items).find((one) => one.key === key).rows;

test("a finding is measured by the engine, in its own spelling, and what does not add up says what the engine found", () => {
  assert.deepEqual(findingClaim2029(found(1, "«נתתי בענן» = 1032"), 1032).sums.map((one) => [one.phrase, one.methods]), [["נתתי בענן", ["רגיל"]]]);
  const missed = findingClaim2029(found(1, "«שלח אורך ואמיתך» = 1032"), 1032);
  assert.deepEqual([missed.sums, missed.missed], [[], { phrase: "שלח אורך ואמיתך", value: 1032, own: 1042 }]);
  assert.equal(findingClaim2029(found(1, "«שלח אורך ואמתך» = 1032"), 1032).sums.length, 1, "the spelling of the verse itself is a different spelling, and it adds up");
  // תיאור של פסוק אינו הביטוי עצמו, ושיטה שלא נכתבה אינה מנוחשת
  assert.equal(findingClaim2029(found(1, "גימטריית הפסוק המלא בתהילים ק\"ג ח = 1032"), 1032).missed, undefined);
  assert.equal(findingClaim2029(found(1, "«עופר וינטר» במילוי = 1820"), 1820).missed, undefined);
  assert.deepEqual(findingQuotes2029('גימטריית "ותשועה" ↔ השנה תשפ"ז'), ["ותשועה"]);
});

test("one message of a researcher is one record, with every phrase, its credit and both of its doors", () => {
  const items = findingItems2029([found(1, "«נתתי בענן» = 1032"), found(1, "«קפאו תהמת» = 1032"), found(1, "«שלח אורך ואמיתך» = 1032"), found(1, "ייתכן שהחזרה על הערך 1032 מרמזת על קשר", { kindLabel: "השערה" }), found(1, "«נתתי בענן» = 1032", { status: "candidate" }), found(2, "«בית ישראל חי אני» = 1032", { status: "candidate" })], 1032);
  assert.equal(items.length, 2);
  const [one, waiting] = items;
  assert.deepEqual([one.sums.map((sum) => sum.phrase), one.missed.length, one.people, one.pending], [["נתתי בענן", "קפאו תהמת"], 1, [WHO], false]);
  assert.match(one.href, /^\/world\?finding=/); assert.match(one.sourceHref, /sourceRef=/);
  assert.ok(waiting.pending && waiting.waiting);
  assert.deepEqual(findingItems2029([found(3, "«נתתי בענן» = 1032", { contributor: "רזיאל · AI" })], 1032)[0].people, [], "a machine is not a writer");
});

test("every ray holds its own claim: verified, not verified and interpretation never change places", () => {
  const made = axis(1032, { cards: [listed({ phrases: ["נתתי בענן", "קפאו תהמת", "והנה רכב וסוסי אש"], hint: "x" })], findings: [found(1, "«נתתי בענן» = 1032"), found(1, "«והנה רכב וסוסי אש» = 1032"), found(1, "ייתכן שהחזרה על הערך 1032 מרמזת על קשר", { kindLabel: "השערה" })] });
  assert.deepEqual(ray(made, "sum").map((row) => [row.why.sum.phrase, row.more.length]), [["נתתי בענן", 1], ["קפאו תהמת", 0]], "recorded twice stands first");
  assert.deepEqual(ray(made, "link").map((row) => [row.why.short, row.more.length]), [["והנה רכב וסוסי אש: כתוב 1032, והמנוע מחשב 731", 1]]);
  assert.equal(ray(made, "read").length, 1);
  for (const one of made.items) for (const why of one.why.filter((two) => two.kind === "sum")) assert.equal(why.sum.value, 1032);
});

test("a topic keeps its phrases in any of its three shapes, and a card the engine opened alone has no writer and stays in the depth", () => {
  for (const findings of [{ phrases: ["נתתי בענן"] }, { rows: [{ p: "נתתי בענן", v: 1032 }] }, { bullets: ["«נתתי בענן» = 1032 (רגיל)", { t: "עוד" }] }]) assert.equal(revelationFocus2029(1032, [listed(findings)]).sums[0].phrase, "נתתי בענן");
  const auto = axis(1032, { cards: [listed({ auto: true, hint: "x" }, { slug: "gapfill-1032", created_by: "מנוע · gap-fill" })] });
  assert.deepEqual([auto.items[0].people, auto.items[0].open, auto.rated], [[], false, []]);
});

test("the heart names a phrase only when one was recorded more than any other; a tie opens the topic instead", () => {
  const tie = axis(1032, { cards: [listed({ phrases: ["נתתי בענן", "קפאו תהמת"] })] });
  assert.deepEqual([tie.focus.title, tie.focus.topic], [null, { name: "רחום וחנון", href: "/topic/seven" }]);
  const clear = axis(1032, { cards: [listed({ phrases: ["נתתי בענן", "קפאו תהמת"] })], findings: [found(1, "«קפאו תהמת» = 1032")] });
  assert.deepEqual([clear.focus.title.phrase, clear.focus.topic], ["קפאו תהמת", null]);
  assert.equal(axis(787, { findings: [found(1, "«ותשועה» = 787", { status: "candidate" })] }).focus.title, null, "a candidate names nothing");
});

test("a message that already stands on the axis takes its findings with it and is never counted twice", () => {
  const made = axis(1032, { messages: [message(1, { text: "נתתי בענן = 1032" })], findings: [found(1, "«קפאו תהמת» = 1032")] });
  assert.equal(made.items.length, 1);
  assert.deepEqual(made.items[0].sums.map((one) => one.phrase), ["נתתי בענן", "קפאו תהמת"]);
});

test("three cuts of the same material: directly linked, new, and everything that carries the number", () => {
  const rows = [found(1, "«נתתי בענן» = 1032"), found(2, "«קפאו תהמת» = 1032", { sourceCreatedAt: "2026-12-20T10:00:00Z" }), found(3, "«בית ישראל חי אני» = 1032", { status: "candidate" })], made = axis(1032, { findings: rows });
  assert.equal(revelationCut2029(made, "direct", NOW).items.length, 2);
  assert.deepEqual(revelationCut2029(made, "new", NOW).items.map((one) => one.iso), ["2026-12-20"]);
  assert.equal(revelationCut2029(made, "all", NOW).items.length, 3);
  const quiet = revelationCut2029(axis(1032, { findings: rows.slice(0, 1) }), "new", NOW);
  assert.equal(quiet.items.length, 1); assert.match(quiet.say, /לא נרשם כאן דבר חדש/);
});

test("choices combine: any of one lens, all of the lenses together, and no lens offers an empty answer", () => {
  const made = axis(1032, { findings: [found(1, "«נתתי בענן» = 1032, תהילים פרק ק\"ג פסוק ח"), found(2, "«קפאו תהמת» = 1032", { sourceCreatedAt: "2025-03-01T10:00:00Z" }), found(3, "«בית ישראל חי אני» = 1032", { contributor: "חוקר אחר" })] }), items = made.items, by = (...picks) => revelationPicked2029(made, items, picks.map(([lens, key]) => ({ lens, key }))).length;
  assert.equal(by(["time", "2026"]), 2);
  assert.equal(by(["time", "2026"], ["time", "2025"]), 3);
  assert.equal(by(["time", "2026"], ["author", WHO]), 1);
  assert.equal(by(["time", "2025"], ["author", "חוקר אחר"]), 0);
  const left = revelationPicked2029(made, items, [{ lens: "author", key: "חוקר אחר" }, { lens: "time", key: "2025" }], "time");
  assert.deepEqual(revelationLens2029(made, "time", left).map((one) => one.key), ["2026"]);
  assert.equal(revelationLens2029(made, "verse", items)[0].ids.length, 1);
});

test("a verse is linked only when book, chapter and verse were written", () => {
  assert.deepEqual(versesIn2029("הפסוק בתהילים ק\"ג ח'").map((one) => one.href), ["/world?view=access&family=verse&book=26&chapter=103&verse=8"]);
  assert.equal(versesIn2029("דברים רבים על שמות ועל מספרים").length, 0);
});

test("the ground is counts and never a score: one writer is said to be one, and stored ratings stay beside it as they are", () => {
  const made = axis(1032, { cards: [listed({ phrases: ["נתתי בענן", "והנה רכב וסוסי אש"] })], findings: [found(1, "«נתתי בענן» = 1032"), found(1, "«והנה רכב וסוסי אש» = 1032")] }), ground = revelationGround2029(made);
  assert.deepEqual([ground.sums, ground.items, ground.sources.length, ground.sole, ground.missed], [1, 2, 2, WHO, 1]);
  assert.ok(!Object.keys(ground).some((key) => /score|total|rank/i.test(key)));
  assert.deepEqual([made.rated[0].quality, made.rated[0].meter], [0, 68]);
  assert.equal(axis(56, { cards: [listed({ phrases: [] }, { numbers: [2212, 56] })] }).rated.length, 0, "the rating of another number is not inherited");
});

test("findings come through the existing public reader, a slow one never holds the page, and more is read only on request", async () => {
  const none = async () => [], pages = async (number, cursor) => ({ rows: [cursor ? found(5, "«קפאו תהמת» = 1032") : found(4, "«נתתי בענן» = 1032")], hasMore: !cursor, nextCursor: "next" });
  const made = await readRevelation2029(none, 1032, { findings: pages });
  assert.deepEqual([made.items.length, made.cursor, made.missing], [1, "next", []]);
  const more = await moreRevelation2029(made, pages);
  assert.deepEqual([more.items.length, more.cursor, more.focus.title], [2, null, made.focus.title]);
  assert.deepEqual((await readRevelation2029(none, 1032, { findings: async () => { throw new Error("down"); } })).missing, ["ממצאי החוקרים"]);
  const reader = read("src/lib/research/revelationRead2029.js");
  assert.match(reader, /fetchWorldPublicFindingsPage/); assert.match(reader, /getPublicResearchClient/);
  assert.doesNotMatch(reader, /^import .*(?:worldPublicFindingReader|researchViewMode|worldZviApprovedFindings2029)/m, "loaded only when the axis opens");
  // ZURIEL 25.12.2026: the findings of Tzvi do not stand on the axis. Their homes, the number page and the writer's page, read them as before.
  assert.match(reader, /numberMaterial: true, exceptContributorId: ZVI_SOURCE_CONTRIBUTOR_ID \}\)/);
  for (const home of ["src/components/number2029/NumberZviPublicResearch2029.jsx", "src/components/number2029/NumberLivingWorld2029.jsx", "src/lib/research/contributorFindingsProjection.js"]) assert.doesNotMatch(read(home), /exceptContributorId/);
});

test("a topic opened only from Tzvi's findings and an internal work note stay off the axis; a shared topic and a plain message stay on it", async () => {
  const card = (slug, more) => ({ id: slug, slug, title: `1032 · ${slug}`, subtitle: "", numbers: [1032], findings: [{ type: "gematria", text: "נתתי בענן = 1032" }], status: "approved", approved_at: "2026-10-01T00:00:00Z", ...more });
  const note = (id, text) => ({ id, text, channel: "gilui-yomi", status: "live", page_only: false, created_at: "2026-09-11T10:00:00Z" });
  const rows = async (path) => path.startsWith("topic_cards_public") ? [card("alone", { created_by: "צבי (OPOC)" }), card("shared", { created_by: "צבי (OPOC) · יניב לוי" }), card("other", { created_by: "ai" })]
    : path.startsWith("channel_updates") ? [note("00000000-0000-4000-8000-000000000001", "1032 כבר קיים ב־channel_updates"), note("00000000-0000-4000-8000-000000000002", "נתתי בענן = 1032")] : [];
  const { items } = await readRevelation2029(rows, 1032);
  assert.deepEqual(items.map((one) => one.id).sort(), ["00000000-0000-4000-8000-000000000002", "topic-other", "topic-shared"]);
  const empty = await readRevelation2029(async (path) => path.startsWith("topic_cards_public") ? [card("alone", { created_by: "צבי (OPOC)", findings: { writer: "צבי (OPOC)", items: [] } })] : [], 1032);
  assert.equal(empty.items.length, 0);
  assert.match(read("src/components/research/Revelation2029.jsx"), /לציר של \{number\}\. מה שנרשם על המספר נמצא בדף שלו\.<\/p><p className="rv29-doors"><Link to=\{`\/number\/\$\{number\}`\}>/, "an empty axis leads on");
});

test("the page keeps kinds of evidence, ground, stored rating and public activity apart, and opens nothing by force", () => {
  const view = read("src/components/research/Revelation2029.jsx");
  for (const name of ["בסיס המחקר", "דירוג שנשמר בנושא", "פעילות ציבורית"]) assert.ok(view.includes(`<h3>${name}</h3>`), name);
  assert.match(view, /<details className="rv29-key rv29-ground">/);
  assert.match(view, /<ConvergenceRatings2029 quality=\{card\.quality\} meterScore=\{card\.meter\}/);
  assert.match(view, /<WorldHeichalHandoff2029/); assert.match(view, /calculatorSavedExpressionHref/);
});
