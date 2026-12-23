// 337 · התפקיד של כל מספר בתיעוד אחד: ראשי, קשור, מוזכר או תאריך. נגזר רק ממה שכבר שמור על התמונה (שדות, כותרת, תיאור וטקסט התמונה).
// אין כאן חישוב, אימות או כתיבה: מספר שמופיע בתמונה הוא הזמנה לבדיקה ואינו ממצא. הבדיקה נעשית בחלונית המספר, במנועים הקנוניים.
import { numberExpressionFocusHref } from "./numberExpressionFocus.js";
import { numberWorldHref } from "./numberWorldMaterial2029.js";
import { imageDate2029, writtenDates2029 } from "./realityTreasury2029.js";

const plain = (value) => (typeof value === "string" ? value.replace(/\\n|\r/g, "\n").replace(/\\t|\t/g, " ").replace(/\\+(?=")/g, "") : "");
const CLOCK = /(?<!\d)\d{1,2}:\d{2}(?::\d{2})?(?!\d)/gu;
const SHORT_DATE = /(?:עדכון|עודכן|תאריך)[^\d\n]{0,14}\d{1,2}\s*[./-]\s*\d{1,2}(?![\d./-])/gu;
// "4 תמונות", "מס' 6468", "אשכול 846359": כמות או מזהה, לא מספר שהכותב הדגיש.
const COUNT = /(?<!\d)\d[\d,]*\s*(?:תמונות|תמונה|מסרים|מסר|רמזים|סרטונים|הודעות|תגובות|דקות|שעות|ימים)|(?:אשכול(?: מספר)?|עמוד|טלפון)\s*:?\s*\d[\d,]*/gu;
const WHOLE = /(?<![\d.,/:-])(\d{1,3}(?:,\d{3})+|\d{1,9})(?![\d/:-]|[.,]\d)/gu;
// שורות הפלט של תוכנת הגימטריה כפי שנקראו מהתמונה: "רגיל 1127", "מסתתר גדול 5780".
const METHOD_LINE = /^\s*((?:רגיל|גדול|קטן|משולש|ריבוע|מילוי|מסתתר|הכפלה|לפני|אחרי|מיקום האות|ראשי תיבות|סופי תיבות|ר["״]ת|א["״][תל]|אי["״]ק|אח["״]ס)[^\d\n:=]{0,26}?)[\s:=]+(\d[\d,]*)\s*$/u;
const number = (text) => Number(text.replace(/,/g, ""));

// "ב 10.10" הוא תאריך רק כשהיום והחודש שייכים לתאריך מלא שנכתב באותו תיעוד; אחרת הנקודה נשארת חלק מהמספר.
function withoutDates(text, days) {
  let rest = text;
  for (const { start, end } of writtenDates2029(text).reverse()) rest = `${rest.slice(0, start)} · ${rest.slice(end)}`;
  return rest.replace(SHORT_DATE, " · ").replace(CLOCK, " · ")
    .replace(/(?<![\d./-])(\d{1,2})[./-](\d{1,2})(?![\d./-]\d)/gu, (all, day, month) => (days.has(`${+day}.${+month}`) ? " · " : all));
}
const written = (text, days) => [...withoutDates(text, days).replace(COUNT, " · ").matchAll(WHOLE)].map((m) => number(m[1]));

export function treasuryNumbers2029(doc, { ocrText = "" } = {}) {
  const inside = plain(ocrText).split(/\n\s*תיאור:/u)[0], name = plain(doc.name), description = plain(doc.description);
  // תאריכים: מה שנכתב בכותרת, בתיאור ובתמונה. חלקי התאריך (יום, חודש, שנה) אינם מספרים של התיעוד.
  const dates = new Map(), parts = new Set(), days = new Set();
  const addDate = (iso, basis) => { if (!dates.has(iso)) dates.set(iso, { iso, basis }); };
  for (const [text, basis] of [[name, "בכותרת"], [description, "בתיאור"], [inside, "בתמונה"]]) {
    const single = basis === "בתמונה" ? imageDate2029(text) : null;
    for (const { iso } of writtenDates2029(text)) {
      const [year, month, day] = iso.split("-").map(Number);
      for (const part of [year, year % 100, month, day]) parts.add(part);
      days.add(`${day}.${month}`);
      if (basis !== "בתמונה" || iso === single) addDate(iso, basis);
    }
  }
  if (doc.date?.iso) { addDate(doc.date.iso, doc.date.basis); parts.add(Number(doc.date.iso.slice(0, 4))); }

  const authored = new Set([...written(name, days), ...written(description, days)]);
  const free = new Set([...authored, ...written(inside, days)]);
  // שנה שנשמרה כערך רק משום שהיא חלק מתאריך: היא תאריך, גם אם נרשמה כערך הראשי.
  const isDate = (value) => parts.has(value) && !free.has(value);
  const yearOnly = (value) => value >= 1990 && isDate(value);

  const methods = new Map();
  for (const line of inside.split("\n")) {
    const hit = METHOD_LINE.exec(line);
    if (hit && !methods.has(number(hit[2]))) methods.set(number(hit[2]), hit[1].replace(/\s+/g, " ").trim());
  }
  const seen = new Set(), out = { primary: null, related: [], mentions: [], dates: [...dates.values()].sort((a, b) => b.iso.localeCompare(a.iso)) };
  const take = (list, value, basis) => {
    if (!Number.isSafeInteger(value) || value < 1 || seen.has(value)) return;
    seen.add(value);
    list.push({ value, basis, method: methods.get(value) || null });
  };
  const primaries = doc.primaries.filter((value) => !yearOnly(value));
  if (primaries.length) { const first = []; take(first, primaries[0], "stored"); out.primary = first[0] || null; }
  for (const value of primaries.slice(1)) take(out.related, value, "stored");
  for (const tag of doc.tags) if (/^\d{1,9}$/.test(tag)) take(out.related, Number(tag), "tag");
  for (const value of authored) if (value > 9 && !yearOnly(value)) take(out.related, value, "authored");
  for (const value of doc.values) if (methods.has(value) && !isDate(value)) take(out.related, value, "calculated");
  for (const value of doc.values) if (!isDate(value)) take(out.mentions, value, "seen");
  return out;
}

export const TREASURY_ROLE_TEXT_2029 = Object.freeze({
  primary: "המספר הראשי של התיעוד", tag: "קשור לתיעוד", stored: "קשור לתיעוד", authored: "נכתב עם התיעוד",
  calculated: "חישוב שמופיע בתמונה", seen: "מוזכר בתמונה, לא נבדק",
});

export function treasuryFocus2029(numbers, wanted) {
  const all = [numbers.primary, ...numbers.related, ...numbers.mentions].filter(Boolean);
  return all.find((entry) => entry.value === wanted) || all[0] || null;
}
export const treasuryRole2029 = (numbers, entry) => (!entry ? "" : entry === numbers.primary ? TREASURY_ROLE_TEXT_2029.primary : TREASURY_ROLE_TEXT_2029[entry.basis]);

// לאן ממשיכים מהמוקד. רק יעדים קיימים: דף המספר, החומר המחובר בעץ, הטופיקים, הנהרות ותיעודים נוספים.
export function treasuryRoutes2029(doc, value, { cards = [], families = {}, docs = [] } = {}) {
  const owned = new Set(doc.ids);
  const topics = cards.filter((card) => (card.numbers || []).includes(value) || (card.image_ids || []).some((id) => owned.has(id)))
    .map((card) => ({ slug: card.slug, title: card.title, byNumber: (card.numbers || []).includes(value) }))
    .sort((a, b) => Number(b.byNumber) - Number(a.byNumber) || a.title.localeCompare(b.title, "he"));
  return {
    number: numberExpressionFocusHref(value),
    tree: numberWorldHref({ value, kind: "findings" }),
    topics: topics.slice(0, 4),
    families: Object.keys(families).map(Number).filter((base) => families[base].includes(value)),
    more: docs.filter((other) => other.id !== doc.id && (other.primaries.includes(value) || other.values.includes(value))).length,
  };
}

// נקודת החיבור למסעות: אותו Research Context של כל האתר. buildResearchPathStep הקיים הופך אותו לתחנה, בלי מאגר ובלי סוג חדש.
// תמונה נרשמת בזהות הקיימת של הגלריה ושל הטופיק, image, כדי שאותה תמונה תישאר תחנה אחת בכל האתר.
// הנושא הוא התמונה עצמה, הבחירה היא המספר שבמוקד, והכתובת מחזירה בדיוק לאותה תמונה ולאותו מוקד.
export function treasuryResearchContext2029(doc, entry, { href, role = null } = {}) {
  return {
    subject: { id: doc.id, type: "image", label: doc.name.trim() || doc.galleries[0]?.name || "תיעוד מהגלריה", href },
    selection: {
      entityId: doc.id, entityType: "image", sourceRef: `gallery_images:${doc.id}`, locator: href.slice(href.indexOf("#")),
      resultValue: entry?.value ?? null, focusKind: role,
    },
    lens: "sources",
  };
}
