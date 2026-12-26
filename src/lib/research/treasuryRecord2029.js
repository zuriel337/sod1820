// 337 · הרישום המלא של תיעוד, כפי שהוא שמור: התיאור המקורי, הגימטריות, המקור והקרדיט.
// קריאה בלבד של שורות גלריה ציבוריות. אין כאן חישוב או השלמה: מה שלא נרשם נאמר במפורש שלא נרשם.
import { publicMediaCaption, publicMediaTitle } from "../presentation/contentTitle.js";
import { publicCreditName } from "../publicIdentity.js";
import { treasuryNumbers2029 } from "./treasuryNumbers2029.js";

const RECORD_FIELDS = "id,ocr_text,credit:ocr_meta->>credit,image_credit:ocr_meta->>image_credit,author:ocr_meta->>author,source_name:ocr_meta->>source_name,source:ocr_meta->>source,source_url:ocr_meta->>source_url,rows:ocr_meta->gematria_rows";
const BATCH = 40;
const known = new Map(); // הרישומים הציבוריים שכבר נקראו בביקור הזה
const waiting = new Map();
const text = (value) => (typeof value === "string" ? value.trim() : "");
// סימון פנימי של הקליטה (user_screenshot_comments) אינו שם של מקור
const named = (value) => { const name = text(value); return name && !/^[a-z0-9_.-]*_[a-z0-9_.-]*$/i.test(name) && name.length < 80 ? name : ""; };
const link = (value) => { try { const url = new URL(text(value)); return url.protocol === "https:" ? url.href : ""; } catch { return ""; } };

export const treasuryRecordRow2029 = (doc) => known.get(doc.id) || null;
/** רישום שהגיע יחד עם התיעוד עצמו (הודעה, הדגמה בפריוויו) ואינו נקרא שוב. */
export const keepTreasuryRecord2029 = (id, row) => { known.set(id, row); };

/** קורא יחד את כל הרישומים שחסרים על המסך. תיעוד שכבר נקרא, או שנמצא בקריאה, אינו נקרא שוב. */
export async function readTreasuryRecords2029(client, docs) {
  const missing = docs.filter((doc) => !known.has(doc.id) && !waiting.has(doc.id));
  for (let i = 0; i < missing.length; i += BATCH) {
    const part = missing.slice(i, i + BATCH);
    const job = (async () => {
      const { data, error } = await client.from("gallery_images").select(RECORD_FIELDS).in("id", part.flatMap((doc) => doc.ids))
        .eq("published", 1).eq("min_tier", 0).not("curator_hidden", "is", true);
      if (error) throw error;
      const rows = new Map((data || []).map((row) => [row.id, row]));
      for (const doc of part) {
        const own = doc.ids.map((id) => rows.get(id)).filter(Boolean);
        const first = (key) => own.map((row) => row[key]).find((value) => (Array.isArray(value) ? value.length : text(value))) || null;
        known.set(doc.id, Object.fromEntries(["ocr_text", "credit", "image_credit", "author", "source_name", "source", "source_url", "rows"].map((key) => [key, first(key)])));
      }
    })().finally(() => part.forEach((doc) => waiting.delete(doc.id)));
    part.forEach((doc) => waiting.set(doc.id, job));
  }
  await Promise.all(new Set(docs.map((doc) => waiting.get(doc.id)).filter(Boolean)));
}

// התיאור כלשונו, שורה אחר שורה. שורה שנרשמה כגימטריה ("דוד = 14") מסומנת כדי שתוצג כפסוק זהב; שום מילה אינה יורדת ואינה משתנה.
const SUM = /^(.{1,120}?[\p{L}"״׳'!?.) ]\s*(?:=\s*[^=\n]{1,80}?)*)\s*=\s*(\d[\d,]*)(\s*(?:[·(—–-].{0,80})?)$/u;
const SUM_FIRST = /^(\d[\d,]*)\s*=\s*(\p{L}[^=\n]{1,60})$/u;
const whole = (digits) => Number(digits.replace(/,/g, ""));
export function descriptionLines2029(description) {
  return publicMediaCaption(description).split("\n").map((raw) => {
    const line = raw.trim(), hit = SUM.exec(line), first = hit ? null : SUM_FIRST.exec(line);
    if (hit && /\p{L}/u.test(hit[1])) return { text: line, expression: hit[1].trim(), value: whole(hit[2]), note: hit[3].trim() };
    return first ? { text: line, expression: first[2].trim(), value: whole(first[1]), note: "" } : { text: line };
  });
}

const LETTERS = /\p{L}{2,}/u;
const clean = (name) => name.replace(/[\s"״',.:|\-–—/\\]+$/u, "").trim();
const credited = (name, basis) => { const shown = publicCreditName(name); return shown ? { name: shown, basis } : null; };
/** הקרדיט: קודם מה שנשמר, אחר כך מה שנכתב בתיאור או בתמונה עצמה. בלי ניחוש; המקור של כל קרדיט נכתב לידו. */
export function treasuryCredit2029(doc, row) {
  const stored = named(row?.image_credit) || named(row?.credit) || named(row?.author);
  if (stored) return credited(stored, "רשום בתיעוד");
  const inText = /(?:^|\n)\s*(?:מאת|קרדיט|צילום)\s*:?\s+([^\n|·()]{2,60})/u.exec(publicMediaCaption(doc.description)) || /(באדיבות\s+[^\n|·().,]{2,60})/u.exec(publicMediaCaption(doc.description))
    || /מקור התמונה\s*:\s*([^\n|·().]{2,60})/u.exec(publicMediaCaption(doc.description));
  if (inText && /\p{L}/u.test(inText[1])) return credited(clean(inText[1]), "כפי שנכתב בתיאור");
  const inPicture = /(?:^|[\s|(])צילו(?:ם|מים)\s*:\s*([^\n|·()\d]{2,48})/u.exec(text(row?.ocr_text).replace(/\\n/g, "\n"));
  if (inPicture && LETTERS.test(inPicture[1])) return credited(clean(inPicture[1]), "כפי שנקרא מהתמונה");
  return null;
}

export function treasuryRecord2029(doc, row) {
  const sourceUrl = link(row?.source_url), lines = descriptionLines2029(doc.description), title = publicMediaTitle(doc.name);
  // גימטריות שנרשמו כשורות מובנות מוצגות רק כשאינן כתובות ממילא בתיאור
  const rows = (Array.isArray(row?.rows) ? row.rows : []).filter((entry) => text(entry?.expression) && Number.isSafeInteger(entry.result) && !lines.some((line) => line.text.includes(entry.expression)));
  return {
    title, lines: lines.some((line) => line.text) ? lines : [], rows: rows.map(({ expression, method, result }) => ({ expression, method: text(method), value: result })),
    numbers: treasuryNumbers2029(doc, { ocrText: row?.ocr_text || "" }),
    credit: treasuryCredit2029(doc, row),
    source: named(row?.source_name) || named(row?.source) || (sourceUrl ? new URL(sourceUrl).hostname.replace(/^www\./, "") : ""), sourceUrl,
  };
}

// בתוך פסקה: רק ביטוי שגבולותיו נכתבו במפורש, במירכאות או בסוגריים. בלי זה אי אפשר לדעת היכן הביטוי מתחיל.
const QUOTED = /["״(]\s*(\p{L}[^"״()=\n]{1,48}?)["״]*\s*=\s*(\d[\d,]*)\s*["״)]/gu;
/** ביטויים שנרשמו בתיאורים ונותנים את אחד המספרים: "עזר כנגדו = 360". ציטוט של מה שנכתב, לא חישוב חדש ולא אימות. */
export function sharedExpressions2029(docs, nums, limit = 12) {
  const found = new Map();
  const add = (doc, phrase, value) => {
    const expression = clean(phrase.replace(/^[^\p{L}]+/u, ""));
    // "תזכורת לרמזי…" היא הפניה של הכותב ולא ביטוי
    if (!nums.includes(value) || !LETTERS.test(expression) || expression.length > 48 || /\d|^(?:ה?רמז|תזכורת|המספר)/u.test(expression)) return;
    const key = `${value}:${expression}`, entry = found.get(key) || { expression, value, docs: new Set() };
    entry.docs.add(doc.id); found.set(key, entry);
  };
  for (const doc of docs) for (const line of descriptionLines2029(doc.description)) {
    if (line.value != null) for (const part of line.expression.split("=")) add(doc, part, line.value);
    else for (const hit of line.text.matchAll(QUOTED)) add(doc, hit[1], whole(hit[2]));
  }
  return [...found.values()].map((entry) => ({ ...entry, docs: [...entry.docs] })).sort((a, b) => b.docs.length - a.docs.length || a.expression.length - b.expression.length).slice(0, limit);
}

const BRIEF = 300;
/** פתיחה קצרה: שורות שלמות עד בערך 300 אותיות. שורה אינה נחתכת באמצע. */
export function briefLines2029(lines) {
  const out = [];
  let length = 0;
  for (const line of lines) {
    if (out.some((one) => one.text) && length + line.text.length > BRIEF) break;
    out.push(line);
    length += line.text.length;
  }
  while (out.length && !out.at(-1).text) out.pop();
  return { lines: out, more: lines.slice(out.length).some((line) => line.text) };
}

/** שרשרת מספרים עם חצים ("16→160→216") נקראת משמאל לימין גם בתוך עברית, אחרת החץ מצביע אל המספר שלפניו. המילים אינן משתנות: נוסף רק סימון כיוון שאינו נראה. */
export const arrowsInOrder2029 = (text) => String(text || "").replace(/\d[\d,.]*(?:\s*→\s*\d[\d,.]*)+/gu, "\u2066$&\u2069");
