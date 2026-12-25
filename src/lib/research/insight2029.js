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
// מה באמת השתנה בתוך ההחלפה, במילים שלמות: בלי ההקשר שנכתב סביבו כדי למצוא את המקום
function changed({ find, put }) {
  let from = 0, back = 0;
  while (from < find.length && from < put.length && find[from] === put[from]) from += 1;
  while (from && /\S/u.test(find[from - 1])) from -= 1;
  while (back < find.length - from && back < put.length - from && find.at(-1 - back) === put.at(-1 - back)) back += 1;
  while (back && /[\p{L}\p{N}]/u.test(find.at(-back))) back -= 1;
  return { from, back, was: find.slice(from, find.length - back), now: put.slice(from, put.length - back) };
}
function editPlaces2029(source, edit) {
  return edit.changes.flatMap((change) => {
    const places = [], { from, back, was, now } = changed(change);
    for (let at = source.indexOf(change.find); at >= 0; at = source.indexOf(change.find, at + change.find.length)) places.push({ at: at + from, end: at + change.find.length - back, was, now });
    return places.length === (change.times || 1) ? places : [];
  }).sort((a, b) => a.at - b.at);
}
export function insightWording2029(original, edits = [], accepted = []) {
  const source = String(original ?? ""), cuts = edits.filter((edit) => accepted.includes(edit.id)).flatMap((edit) => editPlaces2029(source, edit).map((place) => ({ ...place, id: edit.id }))).sort((a, b) => a.at - b.at);
  const parts = [];
  let cursor = 0;
  for (const cut of cuts) {
    if (cut.at < cursor) continue; // שני תיקונים על אותה מילה: הראשון קובע
    if (cut.at > cursor) parts.push({ text: source.slice(cursor, cut.at) });
    parts.push({ text: cut.now, was: cut.was, id: cut.id });
    cursor = cut.end;
  }
  if (cursor < source.length || !parts.length) parts.push({ text: source.slice(cursor) });
  return { text: parts.map((part) => part.text).join(""), parts, changed: cuts.length > 0 };
}

/** כל מקום שתיקון נוגע בו, כשני צדדים של אותו משפט: כפי שנכתב, וכפי שמוצע. מה שסביב המילה מובא מהמקור, אות באות. */
export function insightPairs2029(original, edit) {
  const source = String(original ?? ""), stops = /\n|, |\. | — /gu;
  return editPlaces2029(source, edit).map(({ at, end, was, now }) => {
    const edges = [...source.matchAll(stops)], from = edges.filter((one) => one.index + one[0].length <= at).at(-1), to = edges.find((one) => one.index >= end);
    return { before: source.slice(from ? from.index + from[0].length : 0, at), was, now, after: source.slice(end, to ? to.index : source.length) };
  });
}

const computed = ({ phrase, method }) => { try { return METHODS.find((one) => one.key === method).fn(phrase); } catch { return null; } };
/** הגימטריות שנכתבו בתובנה: ביטוי שהמנוע הקנוני נתן לו בדיוק את המספר שנכתב לידו. לפי הסדר שבו נכתבו. */
export function insightSums2029(text) {
  const found = new Map();
  for (const line of String(text ?? "").split("\n")) for (const part of researchTextParts2029(line)) {
    // שיטה שנכתבה ליד המספר אינה הוכחה: המנוע מחשב שוב, ורק מה שיצא שווה נקרא גימטריה
    if (part.expression && part.method && part.value > 9 && !found.has(part.phrase) && computed(part) === part.value) found.set(part.phrase, { phrase: part.phrase, value: part.value, method: part.method });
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

/** מה תלוי על ענפי התובנה בעץ: המספרים שנכתבו במילים, ומהשכבה של רזיאל רק מה שסומן ואושר. ענף שאין בו דבר אינו גדל. */
export function insightBranches2029({ text, layer = [] }) {
  const sums = [...insightSums2029(text), ...layer.filter((one) => one.kind === "sum").flatMap((one) => one.sums.map(([phrase, value]) => ({ phrase, value, method: "רגיל", added: true })))];
  const numbers = sums.filter((sum, i) => sums.findIndex((one) => one.phrase === sum.phrase && one.value === sum.value) === i);
  const own = (kind) => layer.filter((one) => one.kind === kind);
  return [{ id: "verses", title: "הפרשה והפסוקים", items: own("verse") }, { id: "numbers", title: "המספרים", items: numbers }, { id: "records", title: "תיעודים קודמים", items: own("record") }].filter((branch) => branch.items.length);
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
      temporalRole: happened ? "occurred" : written ? "recorded" : added ? "admitted" : null, added: added && added !== date ? added : null, discovered: doc.discovered && doc.discovered !== date ? doc.discovered : null, href: doc.ref?.startsWith("research_contributions:") ? null : `/reality#doc=${doc.id}`, credit: doc.credit || null };
  });
}
