import test from "node:test";
import assert from "node:assert/strict";
import { METHODS } from "../src/lib/gematria.js";
import { topicChosen2029, topicLetters2029, topicNewest2029, topicPhrases2029, topicResearchers2029, topicWrittenBy2029 } from "../src/lib/research/topicLive2029.js";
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
