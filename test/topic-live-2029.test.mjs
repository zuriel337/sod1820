import test from "node:test";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { METHODS } from "../src/lib/gematria.js";
import { PHRASE_EVENTS_2029, phraseKey2029, shownByTime2029 } from "../src/lib/research/gematriaTime2029.js";
import { topicChosen2029, topicEvents2029, topicLetters2029, topicNewest2029, topicPhrases2029, topicPlaces2029, topicResearchers2029, topicWrittenBy2029 } from "../src/lib/research/topicLive2029.js";
import { TOPIC_PROPOSALS_2029, applyTopicDraft2029, moveTopicItem2029, readTopicDraft2029, topicDraftChanges2029, writeTopicDraft2029 } from "../src/lib/research/topicDraft2029.js";

const value = (phrase, method) => METHODS.find((one) => one.key === method).fn(phrase);
const word = (id, phrase, extra = {}) => ({ word_id: id, node_id: null, phrase, method: "רגיל", value: 1237, vip_source: "", source: "", method_engine_verified: true, computed_at: "2026-11-26T10:00:00Z", ...extra });
const doc = (id, extra = {}) => ({ id, ids: [id], name: "", description: "", primaries: [], values: [], tags: [], chosenFor: [], date: { iso: null }, arrived: null, ...extra });

test("letters: the opening expression is spelled by the existing engine, and only when it adds up to the stored value", () => {
  const spelled = topicLetters2029({ phrase: "התגלות", method: "מסתתר", value: 1237 });
  assert.equal(spelled.between, true);
  assert.deepEqual(spelled.words[0].values, [395, 397, 27, 24, 394]);
  assert.deepEqual(topicLetters2029({ phrase: "עלות השחר", method: "מסתתר", value: 1237 }).words.map((one) => one.values.length), [3, 3]);
  assert.equal(topicLetters2029({ phrase: "התגלות", method: "רגיל", value: 844 }).between, false);
  assert.equal(topicLetters2029({ phrase: "התגלות", method: "רגיל", value: 1237 }), null);
});

test("phrases: one row per phrase and method, credits are people only, a bulk import is not a date, a switched-off node stays out", () => {
  const bulk = Array.from({ length: 8 }, (_, i) => word(`b${i}`, `ביטוי ${"אבגדהוזח"[i]}`, { computed_at: "2026-08-29T03:00:00Z" }));
  const out = topicPhrases2029([word("1", "וראית את אחרי", { vip_source: "יניב לוי" }), word("2", "וְראית את אחרי"), word("3", "שלש מאות כסף", { source: "wp36103" }), word("4", "מלך המשיח תשפד", { node_id: "off" }),
    word("5", "גלריה", { source: "גלריית לילה כיום" }), word("6", "לא נבדק", { method_engine_verified: false }), ...bulk], { posts: [{ wp_id: 36103, author: "ציון סיבוני" }], offNodes: ["off"] });
  assert.equal(out.filter((one) => /אחרי/.test(one.phrase)).length, 1);
  assert.equal(out.find((one) => one.id === "1").credit, "יניב לוי");
  assert.equal(out.find((one) => one.id === "3").credit, "ציון סיבוני");
  assert.equal(out.find((one) => one.id === "5").credit, null);
  assert.equal(out.some((one) => one.id === "4" || one.id === "6"), false);
  assert.equal(out.find((one) => one.id === "b0").date, "");
  assert.equal(out.find((one) => one.id === "1").date, "2026-11-26");
});

test("a new approved finding enters by itself, first in the newest, without touching the card or the draft", () => {
  const live = { records: [doc("r1", { date: { iso: "2024-01-01" } })], phrases: topicPhrases2029([word("1", "עלות השחר", { computed_at: "2026-09-01T00:00:00Z" })]), posts: [], hints: [], ciphers: [] };
  assert.deepEqual(topicNewest2029(live).map((one) => one.key), ["1", "r1"]);
  const after = { ...live, records: [...live.records, doc("r2", { arrived: "2026-12-24T09:00:00Z" })], hints: [{ id: "h1", entered_at: "2026-12-25T09:00:00Z" }], findings: [{ id: "f1", createdAt: "2026-12-26T09:00:00Z" }] };
  assert.deepEqual(topicNewest2029(after).map((one) => one.key), ["f1", "h1", "r2", "1", "r1"]);
  const twice = topicPhrases2029([word("1", "עלות השחר"), word("1", "עלות השחר", { method: "מסתתר" })]);
  assert.equal(topicNewest2029({ phrases: twice }).length, 1, "אותו ביטוי בשתי שיטות הוא חידוש אחד");
});

test("chosen: the editor's order, a copy of a picture leads to the same record once", () => {
  const records = [doc("a", { ids: ["a", "a2"] }), doc("b")];
  assert.deepEqual(topicChosen2029(records, ["b", "a2", "a", "gone"]).map((one) => one.id), ["b", "a"]);
});

test("researchers: only who signed a finding. A photo credit is not a researcher, and an ambiguous name opens no profile", () => {
  assert.equal(topicWrittenBy2029(doc("1", { description: "מאת עמיחי: אני כותב לכם שוב" })), "עמיחי");
  assert.equal(topicWrittenBy2029(doc("2", { description: "צילום: EPA ,AP" })), null);
  assert.equal(topicWrittenBy2029(doc("3", { description: "רמז יפה מאת הבורא" })), null);
  const profile = (id, display_name, slug, wa_names = []) => ({ id, slug, display_name, wa_names, active: true, locked: false, building: false });
  const people = topicResearchers2029({ phrases: [{ credit: "סלי מור", phrase: "א", value: 1, method: "רגיל" }], records: [doc("1", { description: "מאת עמיחי: שלום" }), doc("4", { description: "מאת סאלי מור: שלום" })],
    profiles: [profile("1", "סלי מור", "sali-mor", ["סאלי מור"]), profile("2", "עמיחי", "a1"), profile("3", "עמיחי", "a2")] });
  assert.deepEqual(people.map(({ name, href }) => [name, Boolean(href)]), [["סלי מור", true], ["עמיחי", false]]);
});

test("proposal 1237: every written finding is exact in the canonical engine, and all six pictures of the card are kept", () => {
  const proposal = TOPIC_PROPOSALS_2029["1237"];
  assert.equal(value(proposal.findings.opening.phrase, proposal.findings.opening.method), 1237);
  for (const one of proposal.findings.bullets) {
    const [, phrase, stated, method] = /^(.+) = (\d+) \((.+)\)$/u.exec(one);
    assert.equal(value(phrase, method === "משולש" ? "קדמי" : method), Number(stated), one);
  }
  for (const step of proposal.journey) if (step.number) assert.equal(value(step.number.phrase, step.number.method), step.number.value);
  for (const id of ["467caeeb", "98d32015", "c63c64fa", "84d4f578", "5579cca1", "3fbb81ba"]) assert.ok(proposal.image_ids.some((full) => full.startsWith(id)), id);
  assert.equal(new Set(proposal.image_ids).size, proposal.image_ids.length);
});

test("draft: stays in the tab, changes only what an editor decides, and says exactly what would change", () => {
  const card = { title: "1237 — קורונה, תשובה, דוד", subtitle: "", numbers: [1237, 450], image_ids: ["a", "b"], findings: { bullets: ["x"], caveat: "y" } }, store = new Map();
  const tab = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: (k) => store.delete(k) };
  assert.deepEqual(topicDraftChanges2029(applyTopicDraft2029(card, null), applyTopicDraft2029(card, null)), []);
  const draft = { image_ids: moveTopicItem2029(card.image_ids, 1, 0), numbers: [1237] };
  writeTopicDraft2029("1237", draft, tab);
  const view = applyTopicDraft2029(card, readTopicDraft2029("1237", tab));
  assert.deepEqual([view.title, view.image_ids, view.findings.caveat], [card.title, ["b", "a"], "y"]);
  assert.deepEqual(topicDraftChanges2029(applyTopicDraft2029(card, null), view), ["סדר הנבחרים ישתנה", "תמונת השער תתחלף", "יוסר ממספרי הטופיק: 450"]);
  writeTopicDraft2029("1237", null, tab);
  assert.equal(readTopicDraft2029("1237", tab), null);
  assert.deepEqual(card.image_ids, ["a", "b"]);
});

test("proposal 1237, dawn: the methods and every chapter sum are exact, each of the ten source pictures stands in one place, 450 and 2137 stay as explained links", () => {
  const { findings, image_ids, numbers } = TOPIC_PROPOSALS_2029["1237"], key = (method) => (method === "משולש" ? "קדמי" : method);
  for (const [method, stated] of findings.methods.rows) assert.equal(value(findings.methods.phrase, key(method)), stated, method);
  for (const chapter of findings.chapters) for (const one of [...chapter.calcs, chapter.next].filter(Boolean)) assert.equal(value(one.phrase, key(one.method)), one.value, one.phrase);
  for (const chapter of findings.chapters) for (const one of chapter.calcs) assert.equal(one.value, 1237, "הציר הוא 1237 בלבד");
  const sums = findings.chapters.flatMap(({ calcs }) => calcs), by = (method) => sums.filter((one) => one.method === method).map((one) => one.phrase).sort();
  assert.deepEqual(by("מסתתר"), ["התגלות", "מסרים של המשיח", "עלות השחר", "התחלת הגאולה"].sort());
  assert.deepEqual(by("משולש"), ["יהוה הנה מקום"]);
  assert.deepEqual(by("רגיל"), ["וראית את אחרי", "תיקון כל התיקונים", "מתוקן בעץ הדעת", "תורת הצופן", "משיח מוצפן בתורה", "יתנו לך כתר מלוכה"].sort());
  for (const one of findings.methods.meet) assert.equal(value(one.phrase, key(one.method)), 1237, one.phrase);
  const source = sums.find((one) => one.phrase === "יהוה הנה מקום"); // הקריאה הרעיונית יושבת בתוך המקור שלה, ואינה חישוב נוסף ברשימה
  assert.deepEqual([source.note, source.idea.phrase, value(source.idea.phrase, "קדמי")], ["שמות ל״ג, כ״א", "הנה מקום יהוה", 1237]);
  assert.match(source.idea.note, /ולא פסוק נוסף או ראיה נוספת/u);
  assert.equal(findings.chapters.at(-1).next.phrase, "התגלות משיח");
  assert.deepEqual(findings.chapters.map((one) => one.next?.value ?? null), [null, null, null, 1789]);
  assert.equal(value("מסרים של המשיח", "מילוי"), 2137);
  assert.deepEqual([numbers, findings.links.map((one) => one.value)], [[1237, 450], [450, 2137]]);
  for (const id of ["a5373ccb", "afa1be5c", "c22b5594", "467caeeb", "5f64f048", "40932f91", "6596f584", "ecbcf5dd", "84abb8ac", "9c58b475"]) assert.equal(image_ids.filter((full) => full.startsWith(id)).length, 1, id);
  const inside = findings.chapters.flatMap((one) => one.image_ids);
  assert.equal(new Set(inside).size, inside.length);
  for (const id of inside) assert.ok(image_ids.includes(id), id);
});

test("places: a chosen record stands once, in its chapter, else in this time or in the history by its own date", () => {
  const [a, b, c, d] = [doc("a", { ids: ["a", "a2"] }), doc("b"), doc("c", { date: { iso: "2026-05-01" } }), doc("d", { date: { iso: "2020-05-24" } })];
  const out = topicPlaces2029([a, b, c, d], [{ key: "x", image_ids: ["a2", "a", "gone"] }, { key: "y", image_ids: ["a", "b"] }], (iso) => String(iso).startsWith("2026"));
  assert.deepEqual(out.essence.map((one) => one.docs.map(({ id }) => id)), [["a"], ["b"]]);
  assert.deepEqual([out.now, out.history].map((list) => list.map(({ id }) => id)), [["c"], ["d"]]);
});

test("years: the editor may keep other years apart, show them together or hide them; nothing is dropped from the data", () => {
  const rows = ["התגלות", "מלך המשיח תשפד", "משיח בן דוד יבוא בהתשפז"].map((phrase) => ({ phrase })), now = { hebrew: 5787, gregorian: 2026 };
  const names = (list) => list.map((one) => one.phrase), as = (mode) => shownByTime2029(rows, { mode, now });
  assert.deepEqual([names(as().main), as().years.map((one) => one.label), as().held], [["התגלות", "משיח בן דוד יבוא בהתשפז"], ["תשפ״ד"], 0]);
  assert.deepEqual([names(as("together").main), as("together").years], [names(rows), []]);
  assert.deepEqual([names(as("hidden").main), as("hidden").held, rows.length], [["התגלות", "משיח בן דוד יבוא בהתשפז"], 1, 3]);
});

test("events: each phrase once, registered or only written on the card, with its event and its earliest record kept apart", () => {
  const records = [doc("late", { description: "אתר הגרעין בפורדו = 1237", date: { iso: "2025-06-20" } }), doc("first", { description: "מאת עמיחי: נגיף קורונה - תשובה - דוד = 1237 רגיל", date: { iso: "2020-05-24" } })];
  const out = topicEvents2029({ phrases: [{ phrase: "אתר הגרעין בפורדו", value: 1237, method: "רגיל" }, { phrase: "התגלות", value: 1237, method: "מסתתר" }], bullets: ["נגיף קורונה תשובה דוד = 1237 (רגיל)", "אתר הגרעין בפורדו = 1237 (רגיל)", "אלוסטרה = 1237 (משולש)", "טקסט חופשי"], records });
  assert.deepEqual(out.map((one) => [one.phrase, one.about.when, one.doc?.id ?? null]), [["אתר הגרעין בפורדו", "13.6.2025", "late"], ["נגיף קורונה תשובה דוד", "2020", "first"], ["אלוסטרה", "2020", null]]);
  for (const [key, one] of Object.entries(PHRASE_EVENTS_2029)) { assert.equal(key, phraseKey2029(one.phrase)); assert.ok(one.event && one.when); }
});

test("the site owner's private name is never a credit on a phrase, and a researcher's name stays", () => {
  const row = (word_id, phrase, vip_source) => ({ word_id, phrase, vip_source, method: "רגיל", value: 1237, computed_at: "2026-01-01" });
  const credits = Object.fromEntries(topicPhrases2029([row("a", "ביטוי ראשון", "צוריאל"), row("b", "ביטוי שני", "צוריאל פולייס"), row("c", "ביטוי שלישי", "סלי מור")]).map(({ phrase, credit }) => [phrase, credit]));
  assert.deepEqual(credits, { "ביטוי ראשון": null, "ביטוי שני": null, "ביטוי שלישי": "סלי מור" });
  assert.match(readFileSync(new URL("../src/components/topic2029/TopicLiveParts2029.jsx", import.meta.url), "utf8"), /publicAuthorName\(methods\.by\)/u);
});
