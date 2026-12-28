// 337 · זרם האירועים: השם, היום והמפגשים נגזרים מהתיעודים כפי שהם. שום מילה אינה משתנה ושום תאריך אינו מומצא.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { momentCarriers2029, momentCenter2029, momentGatherings2029, momentMarks2029, momentMeetings2029, momentNumbers2029, momentTitle2029, momentWhen2029, momentWords2029, realityMoments2029 } from "../src/lib/research/realityMoments2029.js";
import { awakeLayers2029, awakeNumbers2029 } from "../src/lib/research/recordNumbers2029.js";
import { parasha2029 } from "../src/lib/research/realityParasha2029.js";
import { briefLines2029 } from "../src/lib/research/treasuryRecord2029.js";
import { treasuryFilters2029 } from "../src/lib/research/realityTreasury2029.js";

const doc = (id, more = {}) => ({ id, ids: [id], url: "x", name: "", description: "", primaries: [], values: more.primaries || [], chosenFor: [], tags: [], ...more, date: { iso: "", label: "", basis: "", ...(more.date || {}) } });
const on = (iso, basis = "תאריך האירוע") => ({ iso, basis });

test("הערת עדכון יורדת מהשם בלבד, ומה שנכתב על היום נשאר", () => {
  const of = (name) => momentTitle2029({ name });
  assert.deepEqual(of("עדכון 23/4/2026 נוספו 3 תמונות חדשות"), { title: "", note: true });
  assert.deepEqual(of("עדכון 15/4/2021 יום העצמאות ה73 של מדינת ישראל נוספה תמונה"), { title: "יום העצמאות ה73 של מדינת ישראל", note: true });
  assert.deepEqual(of("עדכון 29/7/2020 ערב תשעה באב - נוספה תמונה חדשה"), { title: "ערב תשעה באב", note: true });
  assert.equal(of("עדכון 6.3.2018 תמונה 2 מתוך 3").title, "");
  assert.deepEqual(of("עדכון תוכנה לטיל"), { title: "", note: false }, "כלל השמות הקנוני נשאר בתוקף");
  assert.deepEqual(of("רעידת אדמה בעוצמה 4.5"), { title: "רעידת אדמה בעוצמה 4.5", note: false });
});

test("בלי שם, השורה הראשונה שנכתבה היא הכותרת ואינה חוזרת; שורה ארוכה נשארת במקומה", () => {
  const words = momentWords2029(doc("a", { name: "עדכון 1/2/2020", description: "דוד מגיע לירושלים\n\nהמשך הדברים\nדוד = 14" }));
  assert.equal(words.title, "דוד מגיע לירושלים");
  assert.deepEqual(words.lines.map((line) => line.text), ["המשך הדברים", "דוד = 14"]);
  const long = "א".repeat(120), kept = momentWords2029(doc("b", { description: long }));
  assert.equal(kept.title, ""); assert.equal(kept.lines[0].text, long);
  const said = momentWords2029(doc("w", { url: "", description: "שורה קצרה\nועוד אחת" }));
  assert.equal(said.title, ""); assert.equal(said.lines.length, 2, "מילים בלי תמונה עומדות שלמות");
  assert.deepEqual(momentWords2029(doc("c", { description: "## הקפצה\nשורה אמיתית" })).title, "שורה אמיתית");
});

test("הפתיחה הקצרה עוצרת בסוף שורה, ולעולם לא באמצעה", () => {
  const lines = ["ראשונה ".repeat(20).trim(), "שנייה ".repeat(20).trim(), "שלישית ".repeat(20).trim()].map((text) => ({ text })), brief = briefLines2029(lines);
  assert.ok(brief.more); assert.ok(brief.lines.every((line) => lines.includes(line)));
  const one = briefLines2029([{ text: "מ".repeat(900) }]);
  assert.equal(one.lines.length, 1); assert.equal(one.more, false);
});

test("יום הוספה, יום עדכון ויום פרסום אינם מוצגים כיום האירוע", () => {
  const say = (more) => momentWhen2029(doc("a", more)).say;
  assert.equal(say({ date: on("2026-12-21") }), "יום האירוע");
  assert.equal(say({ name: "עדכון 23/4/2026 נוספה תמונה", date: on("2026-04-23", "התאריך שנרשם בכותרת") }), "יום העדכון באתר");
  assert.equal(say({ date: on("2020-01-01", "תאריך שמופיע בתוך התמונה") }), "התאריך שבתמונה");
  const added = momentWhen2029(doc("b", { arrived: "2026-12-24T10:00:00Z" }));
  assert.equal(added.say, "נוסף לזרם"); assert.equal(added.dated, false);
  const none = momentWhen2029(doc("c"));
  assert.equal(none.hebrew, ""); assert.equal(none.dated, false);
});

test("אירועים מאותו יום בארכיון נאספים; מה שנוסף לזרם עומד לבדו", () => {
  const list = realityMoments2029([doc("a", { arrived: "2026-12-24", date: on("2026-12-16") }), doc("b", { arrived: "2026-12-16", date: on("2026-12-16") }), doc("c", { date: on("2019-07-25") }), doc("d", { date: on("2019-07-25") }), doc("e"), doc("f")]);
  assert.deepEqual(list.map((one) => one.docs.map((d) => d.id).join("")), ["a", "b", "cd", "e", "f"]);
});

test("יום זהה בשנה אחרת נחשב מפגש רק כשאותו מספר עומד במרכז של שניהם", () => {
  const now = doc("a", { primaries: [16], date: on("2026-12-16") }), docs = [now, doc("b", { primaries: [16], date: on("2019-12-16") }), doc("c", { primaries: [45], date: on("2018-12-16") }), doc("d", { values: [16], date: on("2017-12-16") }), doc("e", { primaries: [14], date: on("2026-12-16") })];
  const found = momentMeetings2029(now, docs);
  assert.deepEqual(found.find((one) => one.key === "civil").rows.map((row) => row.doc.id), ["b"]);
  assert.deepEqual(found.find((one) => one.key === "day").docs.map((one) => one.id), ["e"]);
  assert.deepEqual([...new Set(found.map((one) => one.kind))].sort(), ["date", "fact"]);
  assert.ok(!momentMeetings2029(doc("z", { primaries: [16], arrived: "2026-12-16" }), docs).some((one) => one.kind === "date"), "תיעוד בלי יום אירוע אינו מקבל מפגש תאריך");
});

test("רק גימטריה שהמנוע אימת מוצגת כמאומתת", () => {
  const found = momentMeetings2029(doc("a", { description: "דוד = 14\nדוד = 15", primaries: [14] }), []).filter((one) => one.kind === "sum");
  assert.deepEqual(found.map((one) => one.value), [14]);
});

test("שנים ומספרים חד־ספרתיים אינם חיבור; מה מתאסף נספר לפי ימים שונים", () => {
  assert.deepEqual(momentNumbers2029(doc("a", { primaries: [5, 14, 2026, 5787] })), [14]);
  const at = (id, day, n) => doc(id, { primaries: [n], date: on(day) });
  assert.equal(momentCarriers2029([at("a", "2026-12-01", 45), at("b", "2019-01-01", 45), at("c", "2019-01-01", 14)])(45), 2);
});

test("מספר מתעורר: שלושה ימי אירוע ב־90 יום או שניים ב־30, ולפחות פעם אחת במרכז", () => {
  const now = Date.parse("2026-12-26"), at = (id, day, n, more = {}) => doc(id, { primaries: [n], date: on(day), ...more });
  const awake = (docs) => momentGatherings2029(docs, { now }).map((one) => [one.value, one.days.length, one.central]);
  assert.deepEqual(awake([at("a", "2026-12-01", 14), at("b", "2026-11-01", 14), at("c", "2026-10-01", 14)]), [[14, 3, 3]]);
  assert.deepEqual(awake([at("a", "2026-12-20", 45), at("b", "2026-12-01", 45)]), [[45, 2, 2]]);
  assert.deepEqual(awake([at("a", "2026-12-01", 45), at("b", "2026-11-01", 45), at("c", "2026-09-01", 45)]), [], "יום מלפני יותר מ־90 יום אינו נספר");
  assert.deepEqual(awake([at("a", "2026-12-26", 45), at("b", "2026-11-26", 45)]), [], "30 ימים כולל היום: מ־27.11 ועד 26.12");
  assert.deepEqual(awake([at("a", "2026-12-26", 45), at("b", "2026-11-27", 45)]), [[45, 2, 2]]);
  assert.deepEqual(awake(["d", "e", "f"].map((id) => at(id, "2026-12-01", 45))), [], "שלושה תיעודים ביום אחד הם יום אחד");
  assert.deepEqual(awake([at("a", "2026-12-20", 14, { tags: ["75"] }), at("b", "2026-12-01", 45, { tags: ["75"] })]), [], "קשור בלבד, בלי מרכז, אינו מתעורר");
  assert.deepEqual(awake([at("a", "2026-12-20", 75), at("b", "2026-12-01", 45, { tags: ["75"] })]), [[75, 2, 1]]);
  assert.deepEqual(awake([at("a", "2026-12-20", 75), at("b", "2026-12-01", 45, { values: [45, 75] })]), [], "מספר שרק מוזכר בתמונה אינו נספר");
  assert.deepEqual(awake([at("a", "2026-12-20", 45), at("b", "2026-12-01", 45, { name: "עדכון 1/12/2026 נוספה תמונה", date: on("2026-12-01", "התאריך שנרשם בכותרת") }), doc("c", { primaries: [45], arrived: "2026-12-10" })]), [], "יום עדכון ויום הוספה אינם יום אירוע");
  assert.deepEqual(awake([at("a", "2026-12-20", 14, { description: "דילוג 4287" }), at("b", "2026-12-01", 4287)]), [], "דילוג של צופן אינו נספר");
});

test("פרשת השבוע לפי ארץ ישראל; בשבת של חג אין פרשה", () => {
  assert.equal(parasha2029("2026-12-24").name, "ויחי");
  assert.equal(parasha2029("2023-03-15").name, "ויקהל־פקודי");
  assert.equal(parasha2029("2026-04-04"), null);
});

test("כתובות קיימות נשארות כפי שהיו; הספר הוא תצוגה ולא מוצר נוסף", () => {
  assert.equal(treasuryFilters2029("look=book").look, "book");
  assert.equal(treasuryFilters2029("look=book").layout, "reading");
  assert.equal(treasuryFilters2029("look=book&layout=book").layout, "book");
  assert.equal(treasuryFilters2029("look=book&layout=other").layout, "reading");
  const page = readFileSync(new URL("../src/components/research/RealityTreasury2029.jsx", import.meta.url), "utf8"), view = readFileSync(new URL("../src/components/research/RealityEvents2029.jsx", import.meta.url), "utf8");
  const plain = new RegExp(page.match(/\/(\^\(\?:\(\?:doc\|at\|focus\)[^/]*)\/u\.test\(given\)/)[1], "u"), one = "44360880-9aa4-44a8-9030-b7f9582a08db";
  for (const place of [`doc=${one}`, `at=${one}`, `doc=${one}&focus=14`]) assert.ok(plain.test(place), `${place}: קישור לתיעוד אחד נפתח בזרם`);
  for (const chosen of ["treasury", "family=16&view=river", `number=14&doc=${one}`, `look=hall&at=${one}`]) assert.ok(!plain.test(chosen), `${chosen}: כתובת עם בחירה נשארת כפי שהיא`);
  assert.match(view, /import\("\.\.\/\.\.\/lib\/research\/realityParasha2029\.js"\)/, "לוח הפרשות נטען אחרי הזרם");
  assert.doesNotMatch(view, /fetch\(|supabase|\.rpc\(/, "אין כאן קריאה נוספת");
});

test("יום מתוך תאריך כתוב אינו המספר של האירוע, ואינו יוצר מפגש", () => {
  assert.deepEqual(momentCenter2029(doc("a", { description: "31/12/2019 21:21 מסר מספר 429", primaries: [31] })), []);
  assert.deepEqual(momentCenter2029(doc("b", { description: "14/7/2026 14 = דוד", primaries: [14] })), [14]);
  assert.deepEqual(momentCenter2029(doc("c", { description: "בלי מספר", primaries: [45] })), [45], "מספר שנקבע לתיעוד נשאר");
  assert.deepEqual(momentCenter2029(doc("r", { description: "רמזי 14/45 מלבנון בשעה 3:58 = משיח", primaries: [14, 58] })), [14, 58]);
  const now = doc("d", { description: "16 מיליון ביום ה־16", primaries: [16], date: on("2026-12-16") });
  assert.ok(!momentMeetings2029(now, [now, doc("e", { description: "16/12/2019 מסר מספר 404", primaries: [16], date: on("2019-12-16") })]).some((one) => one.key === "civil"));
});

test("הכלל האחד חל גם על שכבת המחקר, בנפרד ובלי ספירה כפולה", () => {
  const now = Date.parse("2026-12-26"), mark = (source, day, value, central = true) => ({ source, day, value, central });
  const awake = (marks) => awakeNumbers2029(marks, { now }).map((one) => [one.value, one.days.length]);
  assert.deepEqual(awake([mark("cipher:a", "2026-12-20", 1820), mark("finding:b", "2026-12-10", 1820)]), [[1820, 2]]);
  assert.deepEqual(awake([mark("cipher:a", "2026-12-20", 1820), mark("cipher:a", "2026-12-10", 1820)]), [], "אותו צופן שנשמר פעמיים הוא מקור אחד");
  assert.deepEqual(awake([mark("finding:b", "2025-01-01", 683), mark("finding:b", "2026-12-20", 683), mark("cipher:a", "2026-12-10", 683)]), [], "ממצא ישן שחזר נספר ביומו הראשון");
  assert.deepEqual(awake([mark("cipher:a", "2026-12-20", 2026), mark("finding:b", "2026-12-10", 2026)]), [], "שנה אינה מספר מתעורר");
  const late = [mark("a", "2026-12-26", 45), mark("b", "2026-12-20", 45)];
  assert.equal(awakeNumbers2029(late, { now: Date.parse("2026-12-25T21:30:00Z") }).length, 0, "23:30 בישראל, היום עוד לא 26.12");
  assert.equal(awakeNumbers2029(late, { now: Date.parse("2026-12-25T22:30:00Z") }).length, 1, "אחרי חצות בישראל זה כבר 26.12");
  const docs = [doc("a", { primaries: [1820], date: on("2026-12-20") })];
  assert.deepEqual(momentGatherings2029(docs, { now }), []);
  assert.deepEqual(awake([mark("cipher:a", "2026-12-10", 1820)]), [], "יום אחד אינו מעיר, בשום שכבה לבדה");
});

test("השכבה המשולבת: ימי מציאות וימי מחקר מצטרפים, יום משותף נספר פעם אחת", () => {
  const now = Date.parse("2026-12-26"), mark = (source, day, value, more = {}) => ({ source, day, value, central: true, ...more });
  const layers = (reality, research) => { const out = awakeLayers2029({ reality, research }, { now }); return Object.fromEntries(Object.entries(out).map(([key, list]) => [key, list.map((one) => [one.value, one.days.length, one.both])])); };
  assert.deepEqual(layers([mark("r1", "2026-12-20", 1820)], [mark("c1", "2026-12-10", 1820)]), { reality: [], research: [], joined: [[1820, 2, false]] });
  assert.deepEqual(layers([mark("r1", "2026-12-20", 1820)], [mark("c1", "2026-12-20", 1820)]).joined, [], "אותו יום בשתי השכבות הוא יום אחד");
  assert.deepEqual(layers([mark("c1", "2026-12-20", 1820)], [mark("c1", "2026-12-10", 1820)]).joined, [], "תיעוד של אותו צופן אינו מקור שני");
  assert.deepEqual(layers([mark("r1", "2026-12-20", 1820, { central: false })], [mark("c1", "2026-12-10", 1820, { central: false })]).joined, [], "בלי מרכז אחד לפחות אין התעוררות");
  assert.deepEqual(layers([mark("r1", "2026-12-20", 14), mark("r2", "2026-12-01", 14)], []), { reality: [[14, 2, false]], research: [], joined: [] }, "מציאות לבדה אינה משולבת");
  assert.deepEqual(layers([mark("r1", "2026-12-20", 14), mark("r2", "2026-12-01", 14)], [mark("f1", "2026-12-20", 14), mark("f2", "2026-12-05", 14)]), { reality: [[14, 2, true]], research: [[14, 2, true]], joined: [[14, 3, true]] });
  const [one] = awakeLayers2029({ reality: momentMarks2029([doc("a", { primaries: [683], date: on("2026-12-20") })]), research: [mark("f1", "2026-12-10", 683, { approved: false })] }, { now }).joined;
  assert.deepEqual([one.reality, one.research, one.marks.find((seen) => seen.layer === "research").approved], [["2026-12-20"], ["2026-12-10"], false], "כל יום נשאר עם השכבה והמעמד שלו");
});
