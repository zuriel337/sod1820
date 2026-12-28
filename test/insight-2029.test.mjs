// 337 · תובנה שהיא מילים בלבד: נאמנות למילים, זהות אחת, תאריכים שלא הושלמו, וטיקר עם חלון. הטקסט כאן נכתב לבדיקה; תובנה שעוד לא אושרה נשארת חתומה ואינה במאגר.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { TICKER_DEFAULT_HOURS_2029, headlineChoices2029, insightBranches2029, insightHref2029, insightNumbers2029, insightPairs2029, insightRow2029, insightSums2029, insightTickerRow2029, insightWording2029, isTextInsight2029, onTicker2029, regular2029, revelationAxis2029 } from "../src/lib/research/insight2029.js";
import { INSIGHT_DEMO_ID_2029, insightCase2029, insightDemoDoc2029, insightDemoTicker2029, setInsightCase2029, withInsightDemo2029 } from "../src/lib/research/insightDemo2029.js";
import { loadWorldRealm2029 } from "../src/lib/research/worldRealm2029.js";
import { buildTreasuryDocs2029 } from "../src/lib/research/realityTreasury2029.js";
import { DAY_NAMES_2029 } from "../src/lib/research/realityMoments2029.js";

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
const draft = (more = {}) => ({ original: ORIGINAL, accepted: [], layer: [], event: null, discovered: null, hours: 48, headline: "״לב״ אותיות ״בל״", from: null, publishedAt: new Date(NOW).toISOString(), approved: ORIGINAL, ...more });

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

test("each correction stands against the source: the same sentence twice, and only the corrected word differs", () => {
  const [word] = insightPairs2029(ORIGINAL, EDITS[0]);
  assert.deepEqual([word.was, word.now], ["אחת", "יחידה"]);
  assert.ok(ORIGINAL.includes(word.before + word.was + word.after), "the side of the source is an exact piece of the source");
  const marks = insightPairs2029(ORIGINAL, EDITS[1]);
  assert.ok(marks.length >= 2);
  for (const pair of marks) {
    assert.ok(ORIGINAL.includes(pair.before + pair.was + pair.after));
    assert.equal(pair.now, `״${pair.was}״`);
  }
  assert.deepEqual(insightPairs2029(ORIGINAL, { changes: [{ find: "מילה שאינה שם", put: "אחרת" }] }), [], "a correction that does not fit the source exactly is not offered");
  const compare = read("src/components/research/InsightCompare2029.jsx");
  assert.ok(compare.indexOf('name="המקור"') > 0 && compare.indexOf('name="המקור"') < compare.indexOf('name="המוצע"'), "the source comes first");
});

test("nothing appears anywhere before the exact wording is approved, and a change after the approval takes it back", () => {
  assert.equal(insightDemoDoc2029(draft({ approved: null })), null);
  assert.equal(insightDemoTicker2029(draft({ approved: null }), NOW + HOUR).length, 0);
  assert.equal(insightDemoDoc2029(draft({ accepted: ["word"] })), null, "another wording was approved");
  const text = insightWording2029(ORIGINAL, EDITS, ["word"]).text;
  assert.equal(insightDemoDoc2029(draft({ accepted: ["word"], approved: text })).description, text);
  assert.match(read("src/components/research/InsightCompare2029.jsx"), /keep\(\{ approved: null, publishedAt: null/);
});

test("on the tree hang only the numbers that were written and the connections that were marked", () => {
  const verse = { id: "v", kind: "verse", text: "פסוק", ref: "מקור" }, record = { id: "r", kind: "record", text: "תיעוד", href: "/x" };
  assert.deepEqual(insightBranches2029({ text: ORIGINAL }).map((one) => one.id), ["numbers"]);
  const branches = insightBranches2029({ text: ORIGINAL, layer: [...LAYER, verse, record] });
  assert.deepEqual(branches.map((one) => [one.id, one.items.length]), [["verses", 1], ["numbers", 3], ["records", 1]]);
  assert.deepEqual(insightBranches2029({ text: "מילים בלי מספר" }), [], "a branch that holds nothing does not grow");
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

test("the World reads a record of words from the stream, with its own address, beside the pictures", async () => {
  const gallery = { id: "g", name: "זרם", wp_gallery_id: 10001 }, asked = [];
  const row = { id: "44444444-4444-4444-8444-444444444444", gallery_id: "g", wp_gallery_id: 10001, gallery, image_url: null, published: 1, min_tier: 0, curator_hidden: false, source: "update", image_type: "gematria", name: null, description: ORIGINAL, primary_value: 32, all_values: [32, 37], related_values: [], occurred_at: null, discovered_at: "2026-12-20", stream_at: "2026-12-25T10:00:00Z" };
  const client = { from: (table) => { const step = new Proxy({}, { get: (_, key) => (key === "then" ? (ok, no) => Promise.resolve({ data: table === "gallery_images" ? [row, { ...row, id: "55555555-5555-4555-8555-555555555555", description: "" }] : [], error: null }).then(ok, no) : (...args) => { asked.push([table, key, ...args]); return step; }) }); return step; } };
  const { docs, axis } = await loadWorldRealm2029({ client });
  assert.deepEqual(docs.map((doc) => [doc.id, doc.description, doc.url, doc.href, doc.discovered]), [[row.id, ORIGINAL, null, insightHref2029(row.id), "2026-12-20"]]);
  assert.equal(axis.length, 1);
  assert.ok(asked.some((one) => one[0] === "gallery_images" && one[1] === "eq" && one[2] === "published") && asked.some((one) => one[1] === "not" && one[2] === "curator_hidden"), "the public conditions stay");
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
  // one vocabulary for the days in the stream, the axis and the open document; a day that was not recorded is said so
  assert.equal(DAY_NAMES_2029.unknown, "יום האירוע לא נרשם");
  for (const file of ["RevelationDays2029"]) assert.match(read(`src/components/research/${file}.jsx`), /temporalRole === "admitted" \? `\$\{DAY_NAMES_2029\.added\}\. \$\{DAY_NAMES_2029\.unknown\}`/, file);
});

test("continuing a message keeps its identity: no copy, and no second record in the stream", () => {
  const from = { id: "ecff24b3-b7f4-4106-8c06-1bc8c7616725", source: "קוד המציאות", credit: null };
  const doc = insightDemoDoc2029(draft({ from }));
  assert.equal(doc.id, from.id);
  assert.equal(withInsightDemo2029([]).length, 0, "without a published demo in this browser nothing is added");
});

test("the additions stay a separate, labelled layer with a source or a calculation, and nothing here writes", () => {
  for (const one of LAYER) assert.ok(one.href || one.sums || one.source || one.ref, `${one.id} says where it comes from`);
  for (const file of ["src/components/research/InsightDesk2029.jsx", "src/components/research/InsightLayer2029.jsx", "src/components/research/InsightCompare2029.jsx", "src/components/research/InsightLife2029.jsx", "src/components/research/InsightTree2029.jsx", "src/components/research/InsightTracks2029.jsx", "src/lib/research/contributionStream2029.js", "src/lib/research/insight2029.js", "src/lib/research/insightDemo2029.js"]) {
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
