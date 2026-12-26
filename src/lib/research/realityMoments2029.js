// 337 · זרם המציאות: מה קרה, מתי, ומה נפגש סביבו. המודל שמאחורי תצוגת האירועים.
// הכול נגזר מהתיעודים שכבר נקראו לאוצר. אין כאן קריאה, מאגר, ציון או טוקנים: אותם תיעודים נותנים תמיד אותם מפגשים.
// תאריך חסר נשאר חסר. היום שבו תיעוד נוסף לזרם נאמר כיום הוספה, ולעולם לא כיום האירוע.
import { decodePublicEntities, publicMediaTitle } from "../presentation/contentTitle.js";
import { formatFullContentCardDate } from "./contentCardDate2029.js";
import { carries2029 } from "./realityTreasury2029.js";
import { recordCenter2029, skipNumbers2029 } from "./recordNumbers2029.js";
import { treasuryNumbers2029 } from "./treasuryNumbers2029.js";
import { hebrewDay2029, writtenSums2029 } from "./revelation2029.js";
import { descriptionLines2029 } from "./treasuryRecord2029.js";

const uniq = (list) => [...new Set(list)];

// "עדכון 23/4/2026 נוספו 3 תמונות חדשות" הוא הערת עבודה על הגלריה ולא שם של אירוע. בזרם היא יורדת מהתצוגה בלבד; מה שנכתב בה על היום עצמו נשאר.
const NOTE = /^\s*(?:עדכון|עודכן)\s*(?:ליום|ב־|ב-)?\s*\d{1,2}\s*[./\\-]\s*\d{1,2}(?:\s*[./\\-]\s*\d{2,4})?/u;
const NOTE_TAIL = /[\s,–—-]*(?:\(?הוקפץ|\d*\s*הקפצה|נפתח(?:ה|ת)?\s+(?:ה)?גלרי|נ?מ?נ?וספ[הו]|נוסף|נוספת|התקבל[הו]?)(?:.*)$/u;
const NOTE_ONLY = /^[(#\s]*(?:תמונה\s|\d+\s+תמונות|עודכנ|גלריה חדשה|רענון|הקפצ)/u; // גם אחרי שהתאריך ירד, זו עדיין הערה על הגלריה
/** השם של האירוע כפי שנכתב, בלי הערת העדכון. note = היה כאן יום עדכון ולא יום אירוע. */
export function momentTitle2029(doc) {
  const raw = decodePublicEntities(String(doc.name || "")).replace(/\s+/g, " ").trim();
  if (!NOTE.test(raw)) return { title: (publicMediaTitle(doc.name) || "").replace(/\s+[·|–—-]+\s*$/u, ""), note: false };
  const rest = raw.replace(NOTE, "").replace(NOTE_TAIL, "").replace(/^(?:\d{4})?[\s,:|·–—-]+|[\s,:|·–—(-]+$/gu, "");
  return { title: /\p{L}{2}/u.test(rest) && !NOTE_ONLY.test(rest) ? rest : "", note: true };
}

const HEAD = 96, BUMP = /^[#\s\d]*הקפצ[הת][\s\d]*$/u;
// "\\t" שנשאר מהעתקה הוא רווח ולא אות. שורה שכולה "הקפצה" היא הערת עבודה
const linesOf = (doc) => descriptionLines2029(doc.description).map((line) => (line.text.includes("\\t") ? { ...line, text: line.text.replace(/(?:\\t|\s)+/gu, " ").trim() } : line)).filter((line) => !BUMP.test(line.text));
/** מה עומד בראש האירוע ומה מתחתיו. כשאין שם, השורה הראשונה שנכתבה היא הכותרת, והיא אינה חוזרת. אף מילה אינה משתנה. */
export function momentWords2029(doc) {
  const { title, note } = momentTitle2029(doc), lines = linesOf(doc), first = lines.findIndex((line) => line.text);
  // תובנה שהיא מילים בלבד עומדת שלמה במקום התמונה, ולכן אף שורה אינה עולה ממנה לכותרת
  if (title || first < 0 || !doc.url) return { title, note, lines: first < 0 ? [] : lines.slice(first), lifted: false };
  const lead = lines[first];
  if (lead.text.length > HEAD) return { title: "", note, lines: lines.slice(first), lifted: false };
  const rest = lines.slice(first + 1), next = rest.findIndex((line) => line.text);
  return { title: lead.text, note, lines: next < 0 ? [] : rest.slice(next), lifted: true };
}

/** השמות של הימים, אחד לכל סוג, בזרם, בנהר, בציר ובתיעוד הפתוח. */
export const DAY_NAMES_2029 = Object.freeze({ event: "יום האירוע", update: "יום העדכון באתר", published: "יום הפרסום", written: "התאריך שנרשם", added: "נוסף לזרם", unknown: "יום האירוע לא נרשם" });
/** היום של האירוע, ומה בדיוק הוא. יום הוספה, יום עדכון ויום פרסום נקראים בשמם. */
export function momentWhen2029(doc) {
  const full = (value) => { const at = formatFullContentCardDate(value); return at && { hebrew: at.hebrew, civil: at.gregorian, dateTime: at.dateTime }; };
  const own = full(doc.date.iso), basis = doc.date.basis || "";
  const say = !own ? "" : basis === "תאריך האירוע" ? DAY_NAMES_2029.event : momentTitle2029(doc).note || basis.includes("העדכון") ? DAY_NAMES_2029.update : basis.includes("פורסם") ? DAY_NAMES_2029.published : basis.includes("בתוך התמונה") ? "התאריך שבתמונה" : DAY_NAMES_2029.written;
  const added = doc.arrived ? full(doc.arrived) : null;
  if (own) return { ...own, say, added: added && added.civil !== own.civil ? added : null, dated: true };
  return { ...(added || { hebrew: "", civil: "", dateTime: "" }), say: added ? DAY_NAMES_2029.added : "", added: null, dated: false, partial: doc.date.label || "" };
}

// מספר שיכול לחבר שני אירועים: שנה לועזית או עברית ומספר חד־ספרתי אינם חיבור
const telling = (n) => Number.isSafeInteger(n) && n > 9 && !(n >= 1990 && n <= 2040) && !(n >= 5770 && n <= 5800);
/** המספרים שבמרכז האירוע: אותו כלל אחד של האוצר (recordCenter2029), שבו יום מתוך תאריך אינו מספר של התיעוד. */
export const momentCenter2029 = recordCenter2029;
export const momentNumbers2029 = (doc) => { const center = momentCenter2029(doc); return uniq([...center, ...doc.values.filter((n) => !doc.primaries.includes(n) || center.includes(n))]).filter(telling); };

/** האירועים לפי הסדר שבו הגיעו מהאוצר: קודם מה שנוסף לזרם, כל אחד לבדו, ואחריו הארכיון, יום אחר יום. */
export function realityMoments2029(items) {
  const moments = [];
  for (const doc of items) {
    const last = moments.at(-1);
    if (last && !doc.arrived && !last.arrived && doc.date.iso && last.iso === doc.date.iso) last.docs.push(doc);
    else moments.push({ key: doc.id, iso: doc.date.iso, year: doc.date.iso.slice(0, 4), arrived: Boolean(doc.arrived), docs: [doc] });
  }
  return moments;
}

const indexes = new WeakMap();
// ימים בשני הלוחות, פעם אחת לכל טעינה. רק תיעוד שהתאריך שלו נרשם נכנס.
function indexOf(docs) {
  if (indexes.has(docs)) return indexes.get(docs);
  const days = new Map(), civil = new Map(), hebrew = new Map(), add = (map, key, doc) => { if (map.has(key)) map.get(key).push(doc); else map.set(key, [doc]); };
  for (const doc of docs) {
    if (!doc.date.iso) continue;
    const at = hebrewDay2029(doc.date.iso);
    add(days, doc.date.iso, doc); add(civil, doc.date.iso.slice(5), doc); add(hebrew, `${at.day} ${at.month.replace(/ I{1,2}$/, "")}`, doc);
  }
  const index = { days, civil, hebrew };
  indexes.set(docs, index);
  return index;
}

// אותו מספר עומד במרכז של שני התיעודים. מספר שרק מוזכר בהם אינו מספיק
const shared = (doc, other) => { const mine = momentCenter2029(doc).filter(telling); return mine.length ? mine.filter((n) => other.primaries.includes(n) && momentCenter2029(other).includes(n)) : mine; };

/** מה נפגש באירוע הזה. כל שורה אומרת באיזו דרגה היא: עובדה, גימטריה שהמנוע אימת, התאמה לתאריך או קשר מחקרי מוצע.
    יום זהה בשנה אחרת מוצג רק כשגם אותו מספר עומד במרכז שני התיעודים: בארכיון כזה כמעט לכל יום יש יום זהה, ולבדו הוא אינו מפגש.
    portion = פונקציה שמחזירה את פרשת השבוע של יום, כשהיא כבר נטענה. */
export function momentMeetings2029(doc, docs, { portion = null } = {}) {
  const out = [], { days, civil, hebrew } = indexOf(docs), iso = doc.date.iso, own = new Set(doc.ids);
  const sums = new Map();
  for (const sum of writtenSums2029(`${momentTitle2029(doc).title}\n${doc.description}`)) sums.set(sum.value, [...(sums.get(sum.value) || []), sum]);
  for (const [value, list] of sums) if (telling(value) || momentCenter2029(doc).includes(value)) out.push({ kind: "sum", key: `sum-${value}`, value, sums: list });
  if (iso) {
    const same = days.get(iso).filter((one) => !own.has(one.id));
    if (same.length) out.push({ kind: "fact", key: "day", docs: same });
    const seen = new Set([doc.id, ...same.map((one) => one.id)]), at = hebrewDay2029(iso);
    const meet = (key, list) => {
      const rows = (list || []).filter((one) => !seen.has(one.id) && one.date.iso.slice(0, 4) !== iso.slice(0, 4)).map((one) => ({ doc: one, numbers: shared(doc, one) })).filter((one) => one.numbers.length)
        .sort((a, b) => b.doc.date.iso.localeCompare(a.doc.date.iso));
      for (const row of rows) seen.add(row.doc.id);
      if (rows.length) out.push({ kind: "date", key, rows });
    };
    meet("hebrew", hebrew.get(`${at.day} ${at.month.replace(/ I{1,2}$/, "")}`));
    meet("civil", civil.get(iso.slice(5)));
    const week = portion?.(iso);
    if (week) { out.push({ kind: "date", key: "week", name: week.name }); }
  }
  for (const card of doc.chosenFor) out.push({ kind: "link", key: `topic-${card.slug}`, topic: card });
  return out;
}

/** מספר שעומד במרכז האירוע, וכמה תיעודים עוד נושאים אותו. אותה ספירה בדיוק שתיפתח בלחיצה. */
export function momentCarriers2029(docs) {
  const counts = new Map();
  return (n) => { if (!counts.has(n)) counts.set(n, docs.filter((doc) => carries2029(doc, n)).length); return counts.get(n); };
}

/** מתי מספר מתעורר (ZURIEL, 26.12.2026): שלושה ימי אירוע שונים ב־90 הימים האחרונים, או שניים ב־30, ולפחות באחד מהם הוא במרכז התיעוד. */
export const AWAKE_2029 = Object.freeze([{ within: 90, least: 3 }, { within: 30, least: 2 }]);
/** המספרים שמתעוררים. נספרים ימים ולא תיעודים, ורק יום אירוע שנרשם: לא יום עדכון, פרסום או הוספה. מספר נספר כשהוא ראשי או קשור;
    מה שרק מוזכר בתמונה, יום מתוך תאריך ודילוג של צופן אינם נספרים. זה הכלל היחיד; מי שמציג "מתעורר" קורא אותו ואינו סופר מחדש. */
export function momentGatherings2029(docs, { now = Date.now(), limit = 5 } = {}) {
  const back = (days) => new Date(now - days * 864e5).toISOString().slice(0, 10), today = back(-1), found = new Map();
  for (const doc of docs) {
    const day = doc.date.iso;
    if (!day || day <= back(AWAKE_2029[0].within) || day > today || momentWhen2029(doc).say !== DAY_NAMES_2029.event) continue;
    const { primary, related } = treasuryNumbers2029(doc), center = momentCenter2029(doc), skips = skipNumbers2029(`${doc.name || ""}\n${doc.description || ""}`);
    for (const n of uniq([primary, ...related].filter(Boolean).map((one) => one.value)).filter((one) => telling(one) && !skips.includes(one)))
      found.set(n, [...(found.get(n) || []), { doc, day, central: center.includes(n) }]);
  }
  const met = (list) => AWAKE_2029.some(({ within, least }) => { const near = list.filter((one) => one.day > back(within)); return near.some((one) => one.central) && new Set(near.map((one) => one.day)).size >= least; });
  return [...found].filter(([, list]) => met(list)).map(([value, list]) => ({ value, docs: list.map((one) => one.doc), days: uniq(list.map((one) => one.day)).sort(), central: list.filter((one) => one.central).length }))
    .sort((a, b) => b.days.length - a.days.length || b.central - a.central || a.value - b.value).slice(0, limit);
}
