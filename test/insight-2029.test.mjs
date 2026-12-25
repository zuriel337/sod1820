// 337 · תובנה שהיא מילים בלבד: נאמנות למילים, זהות אחת, תאריכים שלא הושלמו, וטיקר עם חלון. הטקסט כאן נכתב לבדיקה; תובנה שעוד לא אושרה נשארת חתומה ואינה במאגר.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { TICKER_DEFAULT_HOURS_2029, headlineChoices2029, insightHref2029, insightNumbers2029, insightRow2029, insightSums2029, insightTickerRow2029, insightWording2029, isTextInsight2029, onTicker2029, regular2029, revelationAxis2029 } from "../src/lib/research/insight2029.js";
import { INSIGHT_DEMO_ID_2029, insightCase2029, insightDemoDoc2029, insightDemoTicker2029, setInsightCase2029, withInsightDemo2029 } from "../src/lib/research/insightDemo2029.js";
import { buildTreasuryDocs2029 } from "../src/lib/research/realityTreasury2029.js";

const ORIGINAL = `אחרי הלימוד של השבוע חיפשנו מילה אחת לזכור, וצריך לדעת שהיא קרובה — ״לב״ אותיות ״בל״.

ראינו כבר את החיבור בין ״שיר״ לימים שלפני החג.

שיר שלום בגימטריה 886, שזה בהיפוך 688 — חיים כתר. זו גם הגימטריה של שלום שיר — 886.

גם כשהמילים קטנות, הם נשארים איתם בכל מקום.`;
const EDITS = [
  { id: "word", kind: "כתיב", from: "אחת", to: "יחידה", why: "לבדיקה", changes: [{ find: "מילה אחת", put: "מילה יחידה" }] },
  { id: "marks", kind: "פיסוק", from: "שיר שלום", to: "״שיר שלום״", why: "לבדיקה", changes: [{ find: "שיר שלום בגימטריה", put: "״שיר שלום״ בגימטריה" }, { find: "688 — חיים כתר.", put: "688 — ״חיים כתר״." }] },
];
const LAYER = [{ id: "mirror", kind: "sum", text: "אותן ספרות בסדר הפוך. זו קריאה, לא שוויון.", sums: [["שיר שלום", 886], ["חיים כתר", 688]] }];
setInsightCase2029({ original: ORIGINAL, edits: EDITS, layer: LAYER });
const read = (path) => fs.readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const HOUR = 36e5, NOW = Date.parse("2026-12-25T12:00:00Z");
const gallery = { id: "g", name: "עדכוני גלריה", wp_gallery_id: 10001 };
const draft = (more = {}) => ({ original: ORIGINAL, accepted: [], layer: [], event: null, discovered: null, hours: 48, headline: "״לב״ אותיות ״בל״", from: null, publishedAt: new Date(NOW).toISOString(), ...more });

test("the author's words are shown letter for letter unless a correction was accepted one by one", () => {
  const as = (accepted) => insightWording2029(ORIGINAL, EDITS, accepted);
  assert.equal(as([]).text, ORIGINAL);
  assert.equal(as([]).changed, false);
  assert.equal(ORIGINAL.split("\n").filter(Boolean).length, 4);
  const all = as(EDITS.map((edit) => edit.id));
  assert.equal(all.changed, true);
  // אותיות המילים אינן משתנות מעבר לתיקוני הכתיב והלשון המוצעים, ושום משפט אינו נוסף או נעלם
  assert.equal(all.text.split("\n").length, ORIGINAL.split("\n").length);
  assert.equal(all.text.split(/\s+/).length, ORIGINAL.split(/\s+/).length);
  assert.equal(all.parts.map((part) => part.text).join(""), all.text);
  for (const edit of EDITS) assert.ok(edit.why && edit.from && edit.to, "every proposal says what changes and why");
  assert.doesNotMatch(read("src/components/research/InsightDesk2029.jsx"), /accepted:\s*(?:given|insightCase2029\(\))\.edits/, "nothing is preselected");
});

test("the engine confirms every sum that is written, and a mirror is never an equality", () => {
  assert.deepEqual(insightSums2029(ORIGINAL).map((sum) => [sum.phrase, sum.value]).sort((a, b) => a[1] - b[1] || a[0].localeCompare(b[0], "he")),
    [["חיים כתר", 688], ["שיר שלום", 886], ["שלום שיר", 886]].sort((a, b) => a[1] - b[1] || a[0].localeCompare(b[0], "he")));
  for (const [phrase, value] of [["שיר שלום", 886], ["שלום שיר", 886], ["חיים כתר", 688], ["לב", 32]]) assert.equal(regular2029(phrase), value, phrase);
  assert.deepEqual(insightNumbers2029(ORIGINAL), [886, 688]);
  const mirror = LAYER.find((one) => one.id === "mirror");
  assert.match(JSON.stringify(mirror), /לא שוויון/);
});

test("a sum the engine does not confirm is not recognised as one", () => {
  assert.deepEqual(insightSums2029("שיר שלום בגימטריה 885"), []);
  assert.deepEqual(insightNumbers2029("בשנת 2026 נפגשו 3 אנשים"), []);
});

test("a words-only insight is one stream record with one lasting address, and pictures keep their own rule", () => {
  const row = insightRow2029({ id: "a-1", text: ORIGINAL, publishedAt: "2026-12-25T12:00:00Z", gallery });
  assert.equal(isTextInsight2029(row), true);
  assert.equal(isTextInsight2029({ ...row, source: "gallery" }), false);
  assert.equal(isTextInsight2029({ ...row, published: 0 }), false);
  assert.equal(isTextInsight2029({ ...row, min_tier: 1 }), false);
  assert.equal(isTextInsight2029({ ...row, description: "" }), false);
  assert.equal(row.occurred_at, null);
  const docs = buildTreasuryDocs2029({ gals: [gallery], imgs: [row, { ...row, id: "a-2", description: "", image_url: null }] });
  assert.equal(docs.length, 1);
  assert.equal(docs[0].description, ORIGINAL);
  assert.equal(docs[0].href, insightHref2029("a-1"));
  assert.equal(docs[0].url, null);
});

test("the ticker is a window: it closes on its own time, and the record stays everywhere else", () => {
  assert.equal(TICKER_DEFAULT_HOURS_2029, 48);
  const at = new Date(NOW).toISOString();
  assert.equal(onTicker2029({ publishedAt: at, hours: 48 }, NOW + 47 * HOUR), true);
  assert.equal(onTicker2029({ publishedAt: at, hours: 48 }, NOW + 49 * HOUR), false);
  assert.equal(onTicker2029({ publishedAt: at, hours: 0 }, NOW), false);
  assert.equal(insightDemoTicker2029(draft(), NOW + HOUR).length, 1);
  assert.equal(insightDemoTicker2029(draft(), NOW + 50 * HOUR).length, 0);
  assert.equal(insightDemoTicker2029(draft({ headline: null }), NOW).length, 0, "a line is chosen, never written for the author");
  assert.equal(insightDemoDoc2029(draft()).id, INSIGHT_DEMO_ID_2029);
  assert.equal(insightTickerRow2029({ id: "x", text: ORIGINAL, headline: "h", publishedAt: at }).href, insightHref2029("x"));
});

test("every ticker line offered is an exact piece of the words", () => {
  const lines = headlineChoices2029(ORIGINAL);
  assert.ok(lines.length >= 3);
  for (const line of lines) assert.ok(ORIGINAL.includes(line), line);
});

test("the axis stands on the day it happened, or says plainly that the day was not recorded", () => {
  const doc = (more) => ({ id: "d", url: "u", name: "שם", description: "", date: { iso: null }, primaries: [14], arrived: "2026-12-24T10:00:00Z", href: "/x", ...more });
  const [happened, added, written, unknown] = revelationAxis2029([doc({ date: { iso: "2026-12-16", basis: "תאריך האירוע" } }), doc({}), doc({ date: { iso: "2026-12-20", basis: "מהשם" } }), doc({ arrived: null })]);
  assert.deepEqual([happened.date, happened.temporalRole, happened.added], ["2026-12-16", "occurred", "2026-12-24"]);
  assert.deepEqual([added.date, added.temporalRole], ["2026-12-24", "admitted"]);
  assert.equal(written.temporalRole, "recorded");
  assert.deepEqual([unknown.date, unknown.temporalRole], [null, null]);
  const said = insightDemoDoc2029(draft({ headline: null }));
  assert.equal(revelationAxis2029([said])[0].label, ORIGINAL.split("\n")[0], "words of an insight are not cut");
  assert.match(read("src/components/research/RevelationAxis2029.jsx"), /תאריך האירוע לא נרשם/);
});

test("continuing a message keeps its identity: no copy, and no second record in the stream", () => {
  const from = { id: "ecff24b3-b7f4-4106-8c06-1bc8c7616725", source: "קוד המציאות", credit: null };
  const doc = insightDemoDoc2029(draft({ from }));
  assert.equal(doc.id, from.id);
  assert.equal(withInsightDemo2029([]).length, 0, "without a published demo in this browser nothing is added");
});

test("the additions stay a separate, labelled layer with a source or a calculation, and nothing here writes", () => {
  for (const one of LAYER) assert.ok(one.href || one.sums || one.source || one.ref, `${one.id} says where it comes from`);
  for (const file of ["src/components/research/InsightDesk2029.jsx", "src/components/research/InsightLayer2029.jsx", "src/lib/research/insight2029.js", "src/lib/research/insightDemo2029.js"]) {
    assert.doesNotMatch(read(file), /\.(?:insert|upsert|update|rpc)\(|\.from\([^)]*\)[^;]*\.delete\(/, file);
    assert.doesNotMatch(read(file), /בעלים|צוריאל/, file);
  }
  const world = read("src/components/research/WorldRealm2029.jsx");
  assert.match(world, /RESEARCHER_HALLS_REVIEW \? React\.lazy\(\(\) => import\("\.\/InsightDesk2029\.jsx"\)\) : null/);
});

test("internal notes stay with whoever manages; the public keeps the finding, the number and the source", () => {
  const shelf = read("src/components/research/WorldKnowledgeTypes2029.jsx");
  for (const note of ["מיקום בדוח #", "למה עדיין לא חובר", "מזהה ומיקום מדויק", "מבנים בבדיקת קליטה", "גישה: ציבורי"]) {
    const at = shelf.indexOf(note);
    assert.ok(at > 0, `${note} is kept`);
    const before = shelf.slice(0, at);
    assert.ok(before.split("<ManagerNote2029").length > before.split("</ManagerNote2029>").length, `${note} is a manager note`);
  }
  assert.match(shelf, /להופעת המקור בספריית צבי/);
  assert.match(read("src/components/research/ManagerNote2029.jsx"), /isAdmin === true/);
});

test("an insight that is not approved yet is sealed: the public code holds no words of it, and without the link the screen opens empty", async () => {
  const sealed = read("src/lib/research/insightCaseSealed2029.js");
  assert.match(sealed, /export default "[A-Za-z0-9+/=]+\.[A-Za-z0-9+/=]+";/);
  assert.doesNotMatch(sealed.split("export default")[1], /[א-ת]/);
  const source = read("src/lib/research/insightDemo2029.js");
  assert.match(source, /history\.replaceState/, "the key leaves the address at once");
  assert.match(read("src/components/research/InsightDesk2029.jsx"), /openInsightCase2029\(\)\.then/);
  setInsightCase2029(null);
  assert.equal(insightCase2029().original, "");
  setInsightCase2029({ original: ORIGINAL, edits: EDITS, layer: LAYER });
});
