// 337 · תובנה אחת, מקור אחד, מספר תצוגות. המודל של תובנת טקסט: המילים כפי שנמסרו, תיקון קל שמוצג לאישור, שלושה תאריכים, חלון הטיקר והמקום על הציר.
// פונקציות טהורות בלבד. אין כאן מאגר, מנוע, כתיבה או פרסום: הרשומה היא אותה רשומת "רמז" של זרם המציאות (gallery_images, source=update), בלי תמונה.
import { METHODS } from "../gematria.js";
import { researchTextParts2029 } from "./researchTextNumbers2029.js";

const REGULAR = METHODS.find((method) => method.key === "רגיל");
export const regular2029 = (phrase) => { try { return REGULAR.fn(phrase); } catch { return null; } };

/** כמה זמן התובנה עומדת בטיקר. 48 שעות הן ברירת המחדל; עריכה אינה מחדשת את הזמן, ומה שיורד מהטיקר נשאר בזרם. */
export const TICKER_WINDOWS_2029 = Object.freeze([{ hours: 24, label: "יום" }, { hours: 48, label: "יומיים" }, { hours: 168, label: "שבוע" }, { hours: 0, label: "בלי הטיקר" }]);
export const TICKER_DEFAULT_HOURS_2029 = 48;
export function onTicker2029({ publishedAt, hours }, now = Date.now()) {
  const from = Date.parse(publishedAt || "");
  return hours > 0 && Number.isFinite(from) && now >= from && now < from + hours * 36e5;
}

/**
 * תיקון קל הוא החלפה מדויקת שנכתבה מראש, עם מספר המקומות שבהם היא חלה. הוא נכנס רק כשאושר.
 * הנוסח המקורי אינו משתנה לעולם: מוחזר טקסט חדש, והמקור נשמר לידו. תיקון שאינו מתאים למקור במדויק אינו חל כלל.
 */
export function insightWording2029(original, edits = [], accepted = []) {
  const source = String(original ?? ""), cuts = [];
  for (const edit of edits) {
    if (!accepted.includes(edit.id)) continue;
    for (const { find, put, times = 1 } of edit.changes) {
      const places = [];
      for (let at = source.indexOf(find); at >= 0; at = source.indexOf(find, at + find.length)) places.push(at);
      if (places.length === times) for (const at of places) cuts.push({ at, end: at + find.length, put, id: edit.id });
    }
  }
  cuts.sort((a, b) => a.at - b.at);
  const parts = [];
  let cursor = 0;
  for (const cut of cuts) {
    if (cut.at < cursor) continue; // שני תיקונים על אותה מילה: הראשון קובע
    if (cut.at > cursor) parts.push({ text: source.slice(cursor, cut.at) });
    parts.push({ text: cut.put, was: source.slice(cut.at, cut.end), id: cut.id });
    cursor = cut.end;
  }
  if (cursor < source.length || !parts.length) parts.push({ text: source.slice(cursor) });
  return { text: parts.map((part) => part.text).join(""), parts, changed: cuts.length > 0 };
}

/** הגימטריות שנכתבו בתובנה: ביטוי שהמנוע הקנוני נתן לו בדיוק את המספר שנכתב לידו. לפי הסדר שבו נכתבו. */
export function insightSums2029(text) {
  const found = new Map();
  for (const line of String(text ?? "").split("\n")) for (const part of researchTextParts2029(line)) {
    if (part.expression && part.method && part.value > 9 && !found.has(part.phrase)) found.set(part.phrase, { phrase: part.phrase, value: part.value, method: part.method });
  }
  return [...found.values()];
}
export const insightNumbers2029 = (text) => [...new Set(insightSums2029(text).map((sum) => sum.value))];

/** שורות אפשריות לטיקר: קטעים מתוך המילים עצמן, אות באות. לא נכתבת כותרת חדשה, ודבר אינו נבחר במקום המפרסם. */
export function headlineChoices2029(text, limit = 4) {
  const source = String(text ?? ""), out = [];
  for (const sentence of source.split(/[\n.]+/u)) {
    const clauses = sentence.split(",").map((one) => one.trim());
    const quoted = sentence.split(" — ").slice(1).map((one) => one.trim()).filter((one) => /["״].+["״]/u.test(one));
    for (const one of [...clauses, ...quoted]) {
      if (one.length < 6 || one.length > 56 || !source.includes(one) || out.includes(one)) continue;
      if (/\d/.test(one) || (/^["״].+["״]$/u.test(one) && one.split(/["״]/u).length > 4)) out.push(one);
    }
  }
  return out.slice(0, limit);
}

/** תובנת טקסט ציבורית של הזרם: רשומה בלי תמונה שיש בה מילים. רשומת תמונה רגילה לעולם אינה עוברת כאן. */
export const isTextInsight2029 = (row) => Boolean(row && row.source === "update" && !row.image_url && row.published === 1 && !(Number(row.min_tier) > 0) && row.curator_hidden !== true
  && typeof row.description === "string" && row.description.trim());
/** כתובת הקבע של תובנת טקסט: אותו מקום בספר המציאות שבו נפתח כל תיעוד. */
export const insightHref2029 = (id) => `/reality#look=book&doc=${id}`;

/** השורה כפי שתישמר, באותם שדות קיימים: אירוע ב־occurred_at, פרסום ב־stream_at, גילוי במפתח בתוך ocr_meta. תאריך שלא נמסר נשאר ריק. */
export function insightRow2029({ id, text, event = null, discovered = null, publishedAt, gallery }) {
  const numbers = insightNumbers2029(text);
  return { id, gallery_id: gallery.id, wp_gallery_id: gallery.wp_gallery_id, gallery, image_url: null, thumb_url: null, published: 1, min_tier: 0, curator_hidden: false, source: "update", image_type: "gematria",
    name: "", description: text, occurred_at: event, date_derived: null, discovered_at: discovered, stream_at: publishedAt, primary_value: numbers[0] ?? null, all_values: numbers, related_values: [] };
}

/** שורת הטיקר, במבנה הקיים של הטיקר. */
export function insightTickerRow2029({ id, text, headline, publishedAt }) {
  const [sum] = insightSums2029(text);
  return { id: `insight:${id}`, headline, value: sum?.value ?? null, numbers: insightNumbers2029(text), href: insightHref2029(id), at: publishedAt, words: sum ? [{ text: sum.phrase, value: sum.value, method: sum.method }] : [] };
}

// תובנה שהיא מילים נקראת בשורה שנבחרה לה מתוך המילים, ובלי בחירה בפסקה הראשונה כולה; מילים של תובנה אינן מקוצרות. תיעוד רגיל נקרא בשמו.
const firstWords = (doc) => { const line = `${doc.name || ""}\n${doc.description || ""}`.replace(/<[^>]*>/g, " ").split("\n").map((one) => one.trim()).find(Boolean) || ""; return doc.headline || (doc.url && line.length > 90 ? `${line.slice(0, line.lastIndexOf(" ", 88))}…` : line); };
/** ציר ההתגלות: כל תיעוד של הזרם עומד פעם אחת. ביום שקרה, כשהוא רשום; אחרת ביום שבו נוסף, וזה נאמר. שום תאריך אינו מושלם. */
export function revelationAxis2029(docs) {
  return docs.map((doc) => {
    const happened = doc.date?.iso && doc.date.basis === "תאריך האירוע" ? doc.date.iso : null, written = !happened && doc.date?.iso ? doc.date.iso : null;
    const added = doc.arrived ? doc.arrived.slice(0, 10) : null, date = happened || written || added;
    return { id: doc.id, label: firstWords(doc) || (doc.primaries?.[0] != null ? `תיעוד ${doc.primaries[0]}` : "תיעוד"), date, numbers: doc.primaries?.slice(0, 1) || [],
      temporalRole: happened ? "occurred" : written ? "recorded" : added ? "admitted" : null, added: added && added !== date ? added : null, discovered: doc.discovered && doc.discovered !== date ? doc.discovered : null, href: `/reality#doc=${doc.id}` };
  });
}
