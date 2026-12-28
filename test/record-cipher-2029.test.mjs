import test from "node:test";
import assert from "node:assert/strict";
import { cipherClue2029, cipherHref2029, matchCiphers2029, readRecordCiphers2029, saysTerm2029 } from "../src/lib/research/recordCipher2029.js";
import { ownNumbers2029, recordCenter2029, skipNumbers2029 } from "../src/lib/research/recordNumbers2029.js";

const row = (id, slug, search_term, skip_distance) => ({ id, slug, search_term, skip_distance });
const LIBRARY = [row(1, "עלה-בידי-4287", "עלה בידי", 4287), row(2, "עלה-בידי-4287-3", "עלה בידי", 4287), row(3, "משיח-טבת-עשירי-1820", "משיח טבת עשירי", 1820), row(4, "אחר-1820", "ביטוי אחר לגמרי", 1820)];

test("כתובת שנכתבה בתיעוד מובילה למופע הזה ולא למופע הדומה לו", () => {
  const clue = cipherClue2029('הצופן: "עלה בידי" (דילוג 4,287) — /codes/עלה-בידי-4287-3.');
  assert.deepEqual(clue.slugs, ["עלה-בידי-4287-3"]);
  assert.deepEqual(matchCiphers2029(clue, LIBRARY).map((one) => [one.row.id, one.by]), [[2, "address"]]);
  assert.equal(cipherHref2029(LIBRARY[1]), `/codes/${encodeURIComponent("עלה-בידי-4287-3")}`);
});

test("בלי כתובת נדרשים אותו ביטוי ואותו דילוג, ומופע אחד בלבד", () => {
  assert.deepEqual(matchCiphers2029(cipherClue2029("צופן משיח בטבת עשירי בדילוג 1820"), LIBRARY).map((one) => one.row.id), [3]);
  assert.deepEqual(matchCiphers2029(cipherClue2029('"עלה בידי" בדילוג 4287'), LIBRARY), [], "שני מופעים שמורים: אי אפשר לדעת איזה מהם");
  assert.deepEqual(matchCiphers2029(cipherClue2029("צופן בדילוג 1820"), LIBRARY), [], "דילוג לבדו אינו קשר");
});

test("תיעוד שאינו מזכיר צופן אינו קורא מהמסד", async () => {
  assert.equal(cipherClue2029("המספר 1820 בכותרת"), null);
  assert.deepEqual(await readRecordCiphers2029({ from() { throw new Error("no read expected"); } }, cipherClue2029("המספר 1820")), []);
});

test("הקריאה היא של צפנים שפורסמו לציבור בלבד", async () => {
  const asked = [], chain = { select: () => chain, eq: (k, v) => { asked.push([k, v]); return chain; }, in: (k, v) => { asked.push([k, v]); return chain; }, limit: async () => ({ data: LIBRARY, error: null }) };
  const found = await readRecordCiphers2029({ from: (table) => { asked.push(table); return chain; } }, cipherClue2029("/codes/משיח-טבת-עשירי-1820"));
  assert.deepEqual(found.map((one) => one.row.id), [3]);
  assert.deepEqual(asked, ["els_records", ["status", "published"], ["visibility", "public"], ["slug", ["משיח-טבת-עשירי-1820"]]]);
});

test("ביטוי קצר מדי או מילים שאינן ברצף אינם התאמה", () => {
  assert.ok(saysTerm2029("הצופן משיח בטבת עשירי", "משיח טבת עשירי"));
  assert.ok(!saysTerm2029("משיח בא, וטבת הוא החודש שבו נראה גם היום העשירי", "משיח טבת עשירי"));
  assert.ok(!saysTerm2029("דוד", "דוד"));
});

test("a skip is a detail of its cipher: it is not offered as a number the document is linked to", () => {
  assert.deepEqual(skipNumbers2029('יד = 14\nהצופן: "עלה בידי" (דילוג 4,287)'), [4287]);
  assert.deepEqual(skipNumbers2029("דילוג 1820, וגם משיח טבת עשירי = 1820"), [], "a number that also stands on its own stays linked");
  assert.deepEqual(skipNumbers2029("משיח = 358"), []);
});

test("יום מתוך תאריך ודילוג של צופן אינם מספרים של התיעוד, גם בדף הגלריה", () => {
  const center = (description, primaries, more = {}) => recordCenter2029({ name: "", description, primaries, ...more });
  assert.deepEqual(center("16/12/2019 01:02 מסר מספר 404", [16]), []);
  assert.deepEqual(center("עדכון 25.4.2018", [25]), [], "גם כשהתאריך נכתב בנקודות");
  assert.deepEqual(center("14/7/2026 14 = דוד", [14]), [14]);
  assert.deepEqual(center("עדכון 14/7/2018", [14], { anchors: [14] }), [14], "המספר של הגלריה עצמה נשאר");
  assert.deepEqual(ownNumbers2029({ description: "עלה בידי בדילוג 4,287. דוד = 14", primary: 14, numbers: [14, 4287, 131] }), [14, 131]);
  assert.deepEqual(ownNumbers2029({ description: "דילוג 1820", primary: 1820, numbers: [1820] }), [1820], "המספר הראשי נשאר גם כשהוא הדילוג");
});
