// The AI reading of a word structure from the calculator. It is a kind of number reading (same contract, daily allowance, budget, truth filter and
// streaming) with its own closed request: the client sends only the phrase, and the server computes every value with the engine and copies verses from
// tanach_verses. Pure: the one reader it needs is passed in.
import { hebrewWords, sumAt, wordTriangle } from "./wordTriangle.js";
import { hebrewNumeral } from "./readingVerses.js";

export const STRUCTURE_READING_SURFACE = "calculator:structure-reading";
export const STRUCTURE_PHRASE_CHARS = 180;
// The regular reading of a structure was cut at 1,500 tokens in the lab (internal reasoning is part of the cap).
export const STRUCTURE_READING_CAPS = Object.freeze({ regular: 2200, full: 3200 });
export const STRUCTURE_READING_HINT = "מבנה המילים כמשולש: מה בצלעות ומה בשאר. רמז משלים חם, לא נבואה.";

const SR_KEYS = ["kind", "again", "contract", "subject", "visitor_id", "structure_request", "interaction_id", "surface", "mode"];
const SR_OPTIONAL = ["visitor_id", "interaction_id"];
const srExact = (value, keys, optional = []) => !!value && typeof value === "object" && !Array.isArray(value)
  && Object.keys(value).every((key) => keys.includes(key)) && keys.every((key) => optional.includes(key) || Object.hasOwn(value, key));

export function parseStructureReadingRequest(body, contract) {
  const bad = (error = "bad_request") => ({ ok: false, error });
  if (body.contract !== contract) return bad("contract_mismatch");
  if (!srExact(body, SR_KEYS, SR_OPTIONAL)) return bad();
  if (typeof body.again !== "boolean" || !["regular", "deep"].includes(body.mode)) return bad();
  if (typeof body.subject !== "string" || body.subject.length > STRUCTURE_PHRASE_CHARS) return bad();
  for (const id of [body.visitor_id, body.interaction_id]) if (id != null && (typeof id !== "string" || id.length > 80)) return bad();
  const phrase = body.structure_request?.phrase;
  if (!srExact(body.structure_request, ["phrase"]) || typeof phrase !== "string" || phrase.length > STRUCTURE_PHRASE_CHARS) return bad("bad_phrases");
  const words = hebrewWords(phrase);
  if (!words || !wordTriangle(words.length)) return bad("bad_phrases");
  return { ok: true, request: Object.freeze({ subject: words.join(" "), structure: Object.freeze({ words: Object.freeze(words) }), facts: "", root: 0,
    again: body.again, mode: body.mode, phrases: Object.freeze([]) }) };
}

// Lab-proven wording (25.12.2026): the number-reading rules, told about a structure.
export const STRUCTURE_READING_SYSTEM = "אתה פרשן עברי באתר גימטריה ותורה, וכותב לקורא על ביטוי אחד ועל המבנה של מילותיו.\n" +
  "חוקי ברזל:\n" +
  "1. אל תחשב גימטריה בעצמך, ואל תוסיף מספר, ביטוי, מקור או פסוק שלא כתובים בבקשה.\n" +
  "2. שוויון הערך הוא עובדה; המשמעות היא פירוש. אמור פעם אחת בלבד בכל הקריאה שהפירוש הוא רמז.\n" +
  "3. בלי נבואות, תאריכים עתידיים או טענות על אנשים חיים.\n" +
  "4. אם אין במבנה דבר מעניין, אמור זאת ביושר.\n" +
  "5. אל תספר מה אמרו חז״ל, המסורת או חוקרים אם זה לא כתוב בבקשה. על פסוק אמור רק מה שלשונו אומרת.\n" +
  "6. החשבון ולשון הפסוק הם עובדה; כל קשר ביניהם הוא פירוש.\n\n" +
  "סגנון חובה:\n" +
  "1. עברית תקנית, חמה ומדויקת. בלי מילים מומצאות ובלי אות משפה אחרת.\n" +
  "2. פסקאות רגילות בלבד, בלי כותרות ותבליטים.\n" +
  "3. המשפט הראשון אומר את הביטוי ואת ערכו.\n" +
  "4. הקורא לא רואה את הבקשה: הצג כל מילה או רעיון במלואם לפני שאתה נשען עליהם.\n" +
  "5. אל תייחס לקורא תכונה, תפקיד, ייעוד או עתיד.\n" +
  "6. אל תכתוב על הנחיות, נתונים שקיבלת, מנוע, מאגר או סדר עבודה.\n" +
  "7. פסוק מצטטים רק בסימן שלו. מספרים בספרות ורק כפי שנכתבו בבקשה, לא במילים.\n" +
  "8. תאר רק את הצורה, השורות והערכים שכתובים. אל תחשב ואל תוסיף סכומים.\n" +
  "9. קרא שוב ותקן כתיב, מין ומספר.";
export const structureReadingSystem = (request) => STRUCTURE_READING_SYSTEM + (request?.mode === "deep"
  ? "\n10. שבע עד תשע פסקאות, כ־450 עד 600 מילים. בנה מהלך אחד: הלשון, המבנה, המשולש, ומה אפשר ללמוד מהם."
  : "\n10. ארבע או חמש פסקאות קצרות, כ־250 עד 300 מילים. שזור את השכבות לסיפור אחד שהולך ונבנה; אל תמנה רשימה.");

// Verses that make up the whole phrase, word for word and in order, inside one chapter. No match → no verse is quoted.
export async function findStructureVerses(words, read) {
  const want = words.join(" ");
  const clean = (text) => (hebrewWords(String(text ?? "").replace(/ [ספ]$/u, "")) || []).join(" ");
  const starts = await read(`tanach_verses?select=book,chapter,verse,text&text=like.${encodeURIComponent(`${words[0]} ${words[1]}*`)}&limit=6`);
  for (const first of Array.isArray(starts) ? starts : []) {
    if (!want.startsWith(clean(first.text))) continue;
    const rows = await read(`tanach_verses?select=book,chapter,verse,text&book=eq.${encodeURIComponent(first.book)}&chapter=eq.${Number(first.chapter)}`
      + `&verse=gte.${Number(first.verse)}&verse=lte.${Number(first.verse) + 4}&order=verse.asc`);
    const run = [];
    for (const row of Array.isArray(rows) ? rows : []) {
      run.push(row);
      const joined = run.map((r) => clean(r.text)).join(" ");
      if (joined === want) {
        return run.map((r, at) => ({ mark: ["א", "ב", "ג", "ד", "ה"][at], ref: `${r.book} ${hebrewNumeral(r.chapter)}, ${hebrewNumeral(r.verse)}`,
          text: clean(r.text), why: "חלק מהביטוי" }));
      }
      if (!want.startsWith(`${joined} `)) break;
    }
  }
  return [];
}

const bySeven = (value) => value > 26 && value % 26 === 0 ? ` ${value} = ${value / 26} × 26, ו־26 הוא ערך השם יהוה.` : "";

export function structureFacts(words, values, verses = []) {
  const shape = wordTriangle(words.length);
  const total = values.reduce((sum, v) => sum + v, 0);
  const sides = sumAt(values, shape.sides), inner = sumAt(values, shape.inner);
  const list = (indexes) => indexes.map((i) => words[i]).join(", ");
  const named = words.filter((w) => w === "יהוה").length;
  const lines = [
    "כל הערכים בשיטה הרגילה.",
    `${words.length} מילות הביטוי מסודרות לפי סדרן כמשולש של ${shape.rows.length} שורות (${shape.rows.map((row) => row.length).join(", ")} מילים).`,
    `המילים שבשתי הצלעות המשופעות (${shape.sides.length}): ${list(shape.sides)}. ערכן ${sides}.${bySeven(sides)}`,
    `${shape.inner.length === 1 ? "המילה האחרת" : `המילים האחרות (${shape.inner.length})`}: ${list(shape.inner)}. ערכן ${inner}.${bySeven(inner)}`,
    `ביחד ${total}.${bySeven(total)}`,
    `ערכי השורות מלמעלה למטה: ${shape.rows.map((row) => sumAt(values, row)).join(", ")}.`,
    `המילה הראשונה ״${words[0]}״ = ${values[0]}, והאחרונה ״${words.at(-1)}״ = ${values.at(-1)}.`,
    named > 1 ? `השם יהוה כתוב בביטוי ${named} פעמים.` : "",
  ];
  if (verses.length) {
    let at = 0;
    lines.push(`הביטוי הוא ${verses.length === 1 ? "פסוק אחד" : `${verses.length} פסוקים רצופים`}.`);
    for (const verse of verses) {
      const count = verse.text.split(" ").length;
      lines.push(`הפסוק {${verse.mark}}: ${count} מילים ו־${verse.text.replace(/ /g, "").length} אותיות, וערכו ${values.slice(at, at + count).reduce((s, v) => s + v, 0)}.`);
      at += count;
    }
  }
  return lines.filter(Boolean).join("\n");
}

// Every value is the engine's own (ragil_calc). One failed value → null, and the caller fails without spending a reading.
export async function structureReadingMaterial(request, read) {
  const words = request.structure.words;
  const byWord = new Map();
  await Promise.all([...new Set(words)].map(async (word) => byWord.set(word, await read("rpc/ragil_calc", { method: "POST", body: JSON.stringify({ t: word }) }))));
  const values = words.map((word) => byWord.get(word));
  if (!values.every((v) => Number.isSafeInteger(v) && v > 0)) return null;
  const verses = await findStructureVerses(words, read);
  return { facts: structureFacts(words, values, verses), verses };
}
