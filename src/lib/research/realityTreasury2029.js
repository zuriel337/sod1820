// 337 · אוצר התיעודים לפי זמן — עדשת קריאה על אותם מקורות ציבוריים של הגלריות.
// אין מאגר, אין שכפול מדיה ואין כתיבה: קוראים את gallery_images/galleries שכבר מוצגים לציבור,
// משפחת מספרים נגזרת מקשתות ×10 הקיימות בעץ האחד, ונושאים מהתגיות הקיימות.
// חיבור לעץ אינו תנאי להצגה — תיעוד ציבורי מוצג גם בלי צומת.
import { isPublicSourceImage } from "./topicSourceContext.js";
import { gallerySourceHref2029 } from "./gallerySourceHref2029.js";
import { recordCenter2029 } from "./recordNumbers2029.js";
import { insightHref2029, isTextInsight2029 } from "./insight2029.js";

export const TREASURY_FAMILY_BASES_2029 = Object.freeze([14, 16, 45]);

// סט מחקרי: כמה משפחות שנקראות יחד. אין כאן קשר בעץ ואין טענה: רק קריאה משותפת של אותם תיעודים.
export const TREASURY_SETS_2029 = Object.freeze([
  Object.freeze({ key: "14-45", title: "14 ו־45", bases: Object.freeze([14, 45]) }),
]);

// נושאים שנשענים על תגיות קיימות. "core" = תגית או מילה מפורשת; "maybe" = הצעה לאישור בלבד.
export const TREASURY_TOPICS_2029 = Object.freeze([
  Object.freeze({ key: "lotto", title: "לוטו", tags: ["לוטו", "מספרי לוטו"],
    core: /לוטו|(?<![א-ת])[בהו]?הפיס(?![א-ת])|(?<![א-ת])ו?בפיס(?![א-ת])/u, maybe: /הגרלה|הגרלת|חיש.?גד/u }),
  Object.freeze({ key: "aviation", title: "תעופה", tags: ["מטוס", "FZ1073", "Flydubai"],
    core: /מטוס|תעופה|טיסה|FZ1073/u, maybe: /נתב.ג|אל.על/u }),
]);

// נהר 16 מאושר, ויש לו דף משלו (approved). לוטו והסט 14 עם 45 התקבלו לציבור ב־25.12.2026 (accepted). 14 לבד ו־45 לבד מועמדים. כל נהר אחר הוא הצעה בלבד, עד אישור ZURIEL.
export const TREASURY_RIVERS_2029 = Object.freeze({
  "family:16": Object.freeze({ approved: "/#river16" }), "family:14": Object.freeze({ candidate: true }), "topic:lotto": Object.freeze({ accepted: true }),
  "family:45": Object.freeze({ candidate: true }), "set:14-45": Object.freeze({ accepted: true }),
});
// true בפריוויו העולם, כדי שZURIEL יראה את המועמדים ויקבל אותם. false בחבילת השחרור: לציבור מוצע רק נהר שאושר.
export const TREASURY_SHOWS_CANDIDATES_2029 = false;
export const treasuryRiverAccepted2029 = (river) => Boolean(river?.approved || river?.accepted);
export const treasuryRiverOffered2029 = (key, candidates = TREASURY_SHOWS_CANDIDATES_2029) => candidates || treasuryRiverAccepted2029(TREASURY_RIVERS_2029[key]);
// מה כתובת פותחת לציבור: הספר, האוצר ונהר שאושר. כתובת של מועמד נפתחת על אותה בחירה באוצר, ושער של נושא קיים נפתח בלי הדף החי שעוד לא עבר לכתובת שלו.
export function admittedView2029(filters, candidates = TREASURY_SHOWS_CANDIDATES_2029) {
  if (candidates) return filters;
  const picked = [filters.family && `family:${filters.family}`, filters.set && `set:${filters.set}`, filters.topic && `topic:${filters.topic}`, filters.card && `card:${filters.card}`,
    filters.nums?.length && "nums", filters.number != null && "number"].filter(Boolean);
  const river = filters.view === "river" && !(picked.length === 1 && treasuryRiverOffered2029(picked[0], false));
  const gate = filters.view === "topic" && picked.length > 0 && !filters.card;
  return { ...filters, look: filters.look === "hall" ? null : filters.look, page: null, manage: false, asis: false, view: river || gate ? "years" : filters.view };
}

// קטגוריה = סוג התיעוד שכבר שמור בגלריות. לא מומצאות קטגוריות חדשות.
export const TREASURY_KINDS_2029 = Object.freeze([
  Object.freeze({ key: "gematria", title: "גימטריות" }),
  Object.freeze({ key: "hint", title: "רמזים" }),
]);
// רק תמונות שאין תאריך בכותרת שלהן ויש תבנית תאריך בטקסט הקיים שלהן. קריאה בלבד, בלי הפעלת OCR.
const DATE_LIKE = "[0-9] *[./-] *[0-9]{1,2} *[./-] *[0-9]{2}";
const PUBLIC_EXTRA_FIELDS = "id,tags,importance";
const WORDS_FIELDS = "id,gallery_id,wp_gallery_id,image_url,thumb_url,ordering,published,min_tier,curator_hidden,occurred_at,created_at,date_derived:ocr_meta->>date_derived,stream_at,name,description,primary_value,all_values,related_values,image_type,source,tags,importance";
// "נבחר" = דירוג שאדם נתן (4 ומעלה). 20 הוא ברירת המחדל של המסד לכל תמונה חדשה, ולכן אינו בחירה של איש.
const CHOSEN_FROM = 4, AUTOMATIC_RATING = 20;
const ratedByHand = (value) => Number.isFinite(value) && value >= CHOSEN_FROM && value !== AUTOMATIC_RATING;
const ints = (value) => (Array.isArray(value) ? value : [value]).filter(Number.isSafeInteger);
const uniq = (list) => [...new Set(list)];

export function familyFromEdges2029(base, edges = []) {
  const family = new Set([base]);
  for (let grew = true; grew;) {
    grew = false;
    for (const { a, b } of edges) if (family.has(a) && !family.has(b) && b > a) { family.add(b); grew = true; }
  }
  return [...family].sort((x, y) => x - y);
}

const dayLabel = (iso) => iso.split("-").reverse().join(".");
const NO_DATE = Object.freeze({ iso: "", year: null, label: "", basis: null, rank: 9 });
const dated = (iso, basis, rank) => ({ iso, year: iso.slice(0, 4), label: dayLabel(iso), basis, rank });
const DAY = String.raw`(\d{1,2})\s*[./\\-]\s*(\d{1,2})`;
const FULL_DATE = new RegExp(String.raw`(?<![\d.,:/\\-])${DAY}\s*[./\\-]\s*(\d{4}|\d{2})(?!\d|[.:/-]\d)`, "gu");
const HEADING = /^\s*(?:עדכון|עודכן)/u;

// כל התאריכים המלאים והתקינים בטקסט (יום/חודש/שנה), לפי סדר הופעתם. תאריך שאינו קיים בלוח נפסל.
export function writtenDates2029(text) {
  if (typeof text !== "string") return [];
  return [...text.matchAll(FULL_DATE)].flatMap((m) => {
    const iso = `${m[3].length === 2 ? `20${m[3]}` : m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
    const day = new Date(`${iso}T00:00:00Z`);
    const real = Number.isFinite(+day) && day.toISOString().slice(0, 10) === iso && iso >= "2010" && iso < "2100";
    return real ? [{ iso, start: m.index, end: m.index + m[0].length }] : [];
  });
}

// תאריך שמופיע בתוך התמונה, רק כשהוא יחיד. "חבר מתאריך" הוא תאריך ההצטרפות של גולש בפורום, לא של התיעוד.
export function imageDate2029(ocrText) {
  if (typeof ocrText !== "string") return null;
  const text = ocrText.replace(/\\n/g, "\n");
  const days = new Set(writtenDates2029(text).filter((d) => !/חבר/u.test(text.slice(Math.max(0, d.start - 18), d.end + 18))
    && !/הודעות|מדרגים|נקודות/u.test(text.slice(d.end, d.end + 45))).map((d) => d.iso));
  return days.size === 1 ? [...days][0] : null;
}

// "עדכון 25/3/2020 התקבלו 4 מסרים": הכותרת נכתבה על התמונה הראשונה וחלה על N התמונות שלה.
// רק כשהכמות כתובה, רק באותה גלריה, ורק על תמונות בלי כותרת משלהן. תיקיית ההעלאה משמשת כאן רק לפסילה:
// תמונה שהועלתה בתקופה אחרת היא חומר ישן שצורף לעדכון, והכותרת אינה התאריך המקורי שלה.
const SAME_PERIOD = 62 * 864e5;
export function headingDates2029(imgs = []) {
  const found = new Map(), byGallery = new Map();
  for (const row of imgs) if (Number.isFinite(row?.ordering)) byGallery.set(row.gallery_id, [...(byGallery.get(row.gallery_id) || []), row]);
  for (const rows of byGallery.values()) {
    let iso = null, last = -1;
    for (const row of rows.sort((a, b) => a.ordering - b.ordering)) {
      const name = typeof row.name === "string" ? row.name.trim() : "";
      if (!name) { if (iso && row.ordering <= last && Math.abs(Date.parse(iso) - Date.parse(row.occurred_at)) <= SAME_PERIOD) found.set(row.id, iso); continue; }
      const own = writtenDates2029(name)[0];
      const count = Number(name.match(/(\d{1,2})\s*(?:תמונות|מסרים|רמזים)/u)?.[1] || 0);
      if (own) { iso = own.iso; last = row.ordering + count - 1; } else if (HEADING.test(name)) iso = null;
    }
  }
  return found;
}

// מתי התיעוד נוסף לזרם (stream_at). לפי חוק זרם המציאות זהו זמן ההוספה בלבד, ולעולם לא תאריך האירוע: הוא קובע סדר, ומוצג רק כ"נוסף לזרם".
export function treasuryArrival2029(row) {
  const time = Date.parse(row?.stream_at || "");
  return Number.isFinite(time) ? new Date(time).toISOString() : null;
}
// המקום על ציר הזמן: התאריך הרשום של התיעוד. תיעוד חדש שעדיין אין לו תאריך עומד ביום שבו נוסף, ולא נעלם בסוף.
export const treasuryDay2029 = (doc) => doc.date.iso || doc.arrived?.slice(0, 10) || "";

// התאריך שZURIEL רשם קודם לכול: בכותרת, בראש התיאור או בראש התמונה. תאריך תיקיית ההעלאה, מועד הקליטה ומועד
// ההוספה לזרם אינם תאריך של תיעוד ולעולם לא מוצגים. לכל תאריך נשמר המקור שלו.
export function treasuryDate2029(row, { ocrText = null, heading = null } = {}) {
  const title = writtenDates2029(row?.name)[0];
  if (title) return dated(title.iso, "התאריך שנרשם בכותרת", 1);
  // "ראש התיאור" = תאריך שמתחיל ב־48 התווים הראשונים. קוראים את הטקסט השלם: חיתוך באמצע תאריך הפך את 2026 ל־2020.
  const described = writtenDates2029(row?.description).find((day) => day.start < 48);
  if (described) return dated(described.iso, "התאריך שנרשם בראש התיאור", 2);
  // source=update: occurred_at הוא תאריך האירוע לפי חוק זרם המציאות, אלא אם נגזר מתיקיית ההעלאה.
  const day = typeof row?.occurred_at === "string" ? row.occurred_at.slice(0, 10) : "";
  if (row?.source === "update" && row.date_derived !== "path" && /^\d{4}-\d{2}-\d{2}$/.test(day)) return dated(day, "תאריך האירוע", 3);
  const inside = imageDate2029(ocrText);
  if (inside) return { ...dated(inside, "תאריך שמופיע בתוך התמונה", 4), inImage: true };
  if (heading) return dated(heading, "התאריך שנרשם בכותרת העדכון של קבוצת התמונות", 5);
  // "עדכון 19.6": היום והחודש נרשמו, השנה לא. מציגים בדיוק מה שנרשם ולא משלימים שנה.
  const partial = HEADING.test(row?.name || "") && new RegExp(`${DAY}(?![\\d./-])`, "u").exec(row.name);
  if (partial && Number(partial[1]) <= 31 && Number(partial[2]) <= 12)
    return { ...NO_DATE, label: `${partial[1].padStart(2, "0")}.${partial[2].padStart(2, "0")}`, basis: "היום והחודש נרשמו בכותרת, השנה לא נרשמה", rank: 6 };
  return NO_DATE;
}

export function buildTreasuryDocs2029({ gals = [], imgs = [], extras = [], galleryExtras = [], ocr = [], cards = [] } = {}) {
  const ocrText = new Map(ocr.map((row) => [row.id, row.ocr_text]));
  const headings = headingDates2029(imgs);
  const moreImage = new Map(extras.map((row) => [row.id, row]));
  const moreGallery = new Map(galleryExtras.map((row) => [row.id, row]));
  const galleries = new Map(gals.filter((g) => g?.id && gallerySourceHref2029(g.wp_gallery_id)).map((g) => [g.wp_gallery_id, g]));
  const byUrl = new Map();
  for (const row of imgs) {
    const said = isTextInsight2029(row); // תובנה של הזרם שהיא טקסט בלבד: אותו תיעוד, בלי תמונה
    if (!said && !isPublicSourceImage(row)) continue;
    const gallery = galleries.get(row.wp_gallery_id);
    if (!gallery || row.gallery_id !== gallery.id) continue;
    const href = said ? insightHref2029(row.id) : gallerySourceHref2029(gallery.wp_gallery_id, row.id);
    if (!href) continue;
    const extra = moreImage.get(row.id) || {};
    const meta = moreGallery.get(gallery.id) || {};
    const name = typeof row.name === "string" ? row.name : "";
    const description = typeof row.description === "string" ? row.description : "";
    const next = {
      id: row.id, ids: [row.id], url: row.image_url || null, thumbUrl: row.thumb_url || null, href,
      name, description, source: row.source || null, kind: row.image_type || null,
      primaries: ints(row.primary_value), values: uniq([...ints(row.all_values), ...ints(row.related_values)]),
      tags: Array.isArray(extra.tags) ? extra.tags.filter((t) => typeof t === "string") : [],
      rated: ratedByHand(extra.importance), chosenFor: [], arrived: treasuryArrival2029(row),
      galleries: [{ wp: gallery.wp_gallery_id, name: gallery.name, type: meta.gallery_type || null }],
      // המקום בגלריה והכותרת כפי שנכתבה בה: מהם נקראת הקבוצה שאיתה התמונה נוספה (galleryHistory2029)
      seats: [{ wp: gallery.wp_gallery_id, id: row.id, order: Number.isFinite(row.ordering) ? row.ordering : null, name }],
      anchors: uniq([...ints(meta.anchor_number), ...ints(meta.anchor_numbers)]),
      date: treasuryDate2029(row, { ocrText: ocrText.get(row.id), heading: headings.get(row.id) }),
    };
    if (row.discovered_at) next.discovered = String(row.discovered_at).slice(0, 10); // מתי נמצא: רק כשנמסר, ובנפרד מהאירוע ומההוספה
    const seen = byUrl.get(next.url || next.id);
    if (!seen) { byUrl.set(next.url || next.id, next); continue; }
    // אותו קובץ בכמה גלריות = תיעוד אחד, עם כל ההופעות שלו.
    for (const key of ["ids", "primaries", "values", "tags", "anchors"]) seen[key] = uniq([...seen[key], ...next[key]]);
    if (!seen.galleries.some((g) => g.wp === gallery.wp_gallery_id)) seen.galleries.push(next.galleries[0]);
    seen.seats.push(next.seats[0]);
    seen.rated = seen.rated || next.rated;
    if ((next.arrived || "") > (seen.arrived || "")) seen.arrived = next.arrived;
    // המקור החזק יותר קובע; בין שני רישומים שווים נשמר המוקדם, כי הוא המקורי.
    if (next.date.rank < seen.date.rank || (next.date.rank === seen.date.rank && next.date.iso < seen.date.iso)) seen.date = next.date;
    seen.name = seen.name || next.name;
    seen.description = seen.description || next.description;
  }
  const docs = [...byUrl.values()];
  // מספר ראשי שהוא רק היום מתוך תאריך כתוב יורד כאן, במקום אחד, ולכן אינו חוזר בעיגול, בקישור, בנהר או בציר. הוא נשמר כ־calendar, והרשומה עצמה אינה משתנה.
  for (const doc of docs) {
    const center = recordCenter2029(doc), days = doc.primaries.filter((n) => !center.includes(n));
    if (days.length) Object.assign(doc, { primaries: center, values: doc.values.filter((n) => !days.includes(n)), calendar: days });
  }
  const chosen = new Map();
  for (const { slug, title, numbers, image_ids } of cards) for (const id of image_ids || []) chosen.set(id, [...(chosen.get(id) || []), { slug, title: topicShortName2029(title), value: numbers?.[0] ?? null }]);
  for (const doc of docs) doc.chosenFor = [...new Map(doc.ids.flatMap((id) => chosen.get(id) || []).map((card) => [card.slug, card])).values()];
  return docs;
}

/** הכתובת של תיעוד בתוך גלריה אחת, במקום המדויק שלו בה. אותו קובץ יכול לעמוד בכמה גלריות, ולכל הופעה מזהה משלה. */
export const recordSourceHref2029 = (doc, wp) => gallerySourceHref2029(wp, doc.seats?.find((seat) => seat.wp === wp)?.id ?? (doc.ids.length === 1 ? doc.id : null));

// ממצא נבחר: דורג ביד, או צורף ביד לנושא. חדש אינו נבחר, ונבחר אינו קודם לחדש: אלה שתי קריאות נפרדות.
export const treasuryChosen2029 = (doc) => doc.rated || doc.chosenFor.length > 0;

// צירוף מספרים: רק מספר שרשום על התמונה עצמה (ראשי, ערכים או תגית), כמו בסינון הקיים של דף הגלריות. עוגן של גלריה אינו נחשב, אחרת כל תמונה בה הייתה "חיתוך".
export const carries2029 = (doc, n) => doc.primaries.includes(n) || doc.values.includes(n) || doc.tags.some((tag) => Number(tag) === n);
export const combinationMatch2029 = (doc, { nums = [], mode, primary }) => !nums.length
  || (mode === "and" ? nums.every((n) => (primary ? doc.primaries.includes(n) : carries2029(doc, n))) : nums.some((n) => (primary ? doc.primaries.includes(n) : carries2029(doc, n))));

// "36, 360" או "36 ו־360" הם צירוף מספרים; כל דבר אחר הוא מילות חיפוש.
export function parseCombination2029(text) {
  const value = String(text ?? "").trim();
  if (!/\d/.test(value) || !/^(?:\d{1,9}|[\s,+;/&]|ו[־-]?(?=\d))+$/u.test(value)) return { nums: [], q: value };
  return { nums: uniq([...value.matchAll(/\d+/g)].map((m) => Number(m[0]))).slice(0, 12), q: "" };
}

// המספרים שמופיעים יחד עם הבחירה, באותן תמונות. שנים וספרות בודדות אינן מוצעות. ספירה בלבד, בלי טענה על קשר.
export function treasuryCompanions2029(items, chosen = [], limit = 10) {
  const counts = new Map();
  for (const doc of items) for (const n of new Set([...doc.primaries, ...doc.values])) {
    if (n > 9 && n < 1e7 && !(n >= 1990 && n <= 2040) && !chosen.includes(n)) counts.set(n, (counts.get(n) || 0) + 1);
  }
  return [...counts].filter(([, count]) => count > 1).sort((a, b) => b[1] - a[1] || a[0] - b[0]).slice(0, limit).map(([value, count]) => ({ value, count }));
}

// אילו צירופים מתוך המספרים של נושא כבר נפגשים בתמונות
export function treasuryPairs2029(docs, numbers = []) {
  const out = [];
  numbers.forEach((a, i) => numbers.slice(i + 1).forEach((b) => {
    const count = docs.filter((doc) => carries2029(doc, a) && carries2029(doc, b)).length;
    if (count) out.push({ nums: [a, b], count });
  }));
  return out.sort((x, y) => y.count - x.count);
}

export function familyMatch2029(doc, family) {
  if (!family?.length) return "core";
  const set = new Set(family);
  const tagged = doc.tags.some((tag) => set.has(Number(tag)) || family.some((n) => tag === `משפחת ${n}`));
  if (tagged || doc.primaries.some((n) => set.has(n)) || doc.anchors.some((n) => set.has(n))) return "core";
  return doc.values.some((n) => set.has(n)) ? "mentioned" : null;
}

export function topicMatch2029(doc, topic) {
  if (!topic) return "core";
  const text = `${doc.name} ${doc.description}`;
  if (doc.tags.some((tag) => topic.tags.includes(tag)) || topic.core.test(text)) return "core";
  return topic.maybe.test(text) ? "suggested" : null;
}

export function treasuryFilters2029(search = "") {
  const p = new URLSearchParams(search);
  const int = (key) => (/^\d{1,9}$/.test(p.get(key) || "") ? Number(p.get(key)) : null);
  const day = (key) => (/^\d{4}-\d{2}-\d{2}$/.test(p.get(key) || "") ? p.get(key) : null);
  return {
    family: int("family"),
    set: TREASURY_SETS_2029.some((t) => t.key === p.get("set")) ? p.get("set") : null,
    meet: p.get("meet") === "1",
    topic: TREASURY_TOPICS_2029.some((t) => t.key === p.get("topic")) ? p.get("topic") : null,
    card: /^[\p{L}\p{N}_-]{1,120}$/u.test(p.get("card") || "") ? p.get("card") : null,
    number: int("number"),
    // אותם שמות ואותה משמעות כמו בדף הגלריות: כמה מספרים, לפחות אחד (or) או כולם באותה תמונה (and)
    nums: uniq((p.get("nums") || "").split(/[,\s]+/).filter((v) => /^\d{1,9}$/.test(v)).map(Number)).slice(0, 12),
    mode: p.get("mode") === "and" ? "and" : "or",
    primary: p.get("primary") === "1",
    layout: ["compact", "book"].includes(p.get("layout")) ? p.get("layout") : "reading",
    year: /^(\d{4}|none)$/.test(p.get("year") || "") ? p.get("year") : null,
    gallery: int("gallery"),
    kind: TREASURY_KINDS_2029.some((k) => k.key === p.get("kind")) ? p.get("kind") : null,
    from: day("from"),
    to: day("to"),
    important: p.get("important") === "1",
    wide: p.get("wide") === "1",
    q: (p.get("q") || "").slice(0, 120).trim(),
    view: ["river", "years", "topic"].includes(p.get("view")) ? p.get("view") : "new",
    // חלופות לאותו זרם, לקבלה בלבד: אולם, או ספר מציאות פתוח באולם
    look: ["hall", "book"].includes(p.get("look")) ? p.get("look") : null,
    // התיעוד הפתוח והמספר שבמוקד: מקום בתוך האוצר, לא סינון.
    doc: /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(p.get("doc") || "") ? p.get("doc") : null,
    focus: int("focus"),
    // התמונה שעומדת במרכז האולם
    at: /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(p.get("at") || "") ? p.get("at") : null,
    // דף טופיק חי: שלוש חלופות לקבלה, השער הפתוח בתוכו, הכרטיס כמו שהוא היום, ומסך הניהול
    page: ["dawn", "clock", "veil"].includes(p.get("page")) ? p.get("page") : null,
    part: /^[a-z]{2,12}$/.test(p.get("part") || "") ? p.get("part") : null,
    gem: /^\d{4}$/.test(p.get("gem") || "") ? p.get("gem") : null, // השנה הפתוחה בגימטריות משנים אחרות
    asis: p.get("asis") === "1",
    manage: p.get("manage") === "1",
    // תחנה פתוחה בנהר המאושר (רישום קיים של נהר 16)
    hint: /^\d{1,2}$/.test(p.get("hint") || "") ? Number(p.get("hint")) : null,
  };
}

// הבחירות שבחלונית המתקדמת. השערים, הנבחרים והתצוגה אינם נספרים: הם גלויים תמיד.
export const treasuryAdvancedCount2029 = (f) => [f.number, f.nums?.length, f.nums?.length && f.primary, f.q, f.year, f.kind, f.gallery, f.from || f.to, (f.family || f.set) && f.wide].filter(Boolean).length;
export const treasuryHasFilter2029 = (f) => !!(f.family || f.set || f.topic || f.card || f.number || f.nums?.length || f.year || f.gallery || f.kind || f.from || f.to || f.important || f.q);

// לפי זמן: היום החדש קודם; תיעוד בלי תאריך ובלי מועד הוספה בסוף.
const newestFirst = (a, b) => treasuryDay2029(b).localeCompare(treasuryDay2029(a)) || (b.arrived || "").localeCompare(a.arrived || "") || a.id.localeCompare(b.id);
// החדש ביותר: מה שנוסף לזרם אחרון קודם, בלי קשר לדירוג, למשפחה או לנושא. אחריו האוצר הוותיק לפי תאריך.
export const latestFirst2029 = (a, b) => (b.arrived || "").localeCompare(a.arrived || "") || newestFirst(a, b);

export function filterTreasury2029(docs, filters, { families = {}, cards = [] } = {}) {
  const group = TREASURY_SETS_2029.find((t) => t.key === filters.set) || null;
  const sets = (filters.family ? [filters.family] : group?.bases || []).map((base) => families[base] || [base]);
  const family = sets.length ? sets.flat() : null;
  const meeting = group && filters.meet ? group.bases.map((base) => families[base] || [base]) : null;
  const topic = TREASURY_TOPICS_2029.find((t) => t.key === filters.topic) || null;
  const card = filters.card ? new Set(cards.find((c) => c.slug === filters.card)?.image_ids || []) : null;
  const needle = filters.q.normalize("NFC").toLocaleLowerCase("he");
  const items = [], suggested = [];
  for (const doc of docs) {
    // מפגש: שני המספרים רשומים באותה תמונה, גם אם אחד מהם רק מוזכר בה
    if (meeting && !meeting.every((one) => familyMatch2029(doc, one))) continue;
    const byFamily = familyMatch2029(doc, family);
    const byTopicChoice = filters.important && family && doc.chosenFor.some((card) => family.includes(card.value));
    if (!byFamily || (byFamily === "mentioned" && !filters.wide && !byTopicChoice)) continue;
    if (card && !doc.ids.some((id) => card.has(id))) continue;
    if (filters.number != null && !familyMatch2029(doc, [filters.number])) continue;
    if (!combinationMatch2029(doc, filters)) continue;
    if (filters.year && (treasuryDay2029(doc).slice(0, 4) || "none") !== filters.year) continue;
    if (filters.gallery && !doc.galleries.some((g) => g.wp === filters.gallery)) continue;
    if (filters.important && !treasuryChosen2029(doc)) continue;
    if (filters.kind && doc.kind !== filters.kind) continue;
    // טווח תאריכים מחזיר רק תיעודים שיש להם תאריך מאומת.
    if ((filters.from || filters.to) && (!doc.date.iso || (filters.from && doc.date.iso < filters.from) || (filters.to && doc.date.iso > filters.to))) continue;
    if (needle && !`${doc.name} ${doc.description} ${doc.tags.join(" ")} ${doc.galleries.map((g) => g.name).join(" ")}`
      .normalize("NFC").toLocaleLowerCase("he").includes(needle)) continue;
    const byTopic = topicMatch2029(doc, topic);
    if (!byTopic) continue;
    (byTopic === "suggested" ? suggested : items).push(doc);
  }
  const order = filters.view === "new" && !filters.important ? latestFirst2029 : newestFirst;
  // צירוף שנבחר לבדו נקרא כמו סט: על כל תמונה רואים אילו מהמספרים שלו רשומים בה
  const nums = family ? [] : filters.nums || [];
  return { items: items.sort(order), suggested: suggested.sort(newestFirst), family: family || (nums.length ? nums : null), sets: nums.length > 1 ? nums.map((n) => [n]) : sets };
}

// בסט: קודם המספר המרכזי של התיעוד עצמו, ואחריו מה שמכל משפחה רשום או מוזכר בו. כך רואים על כל תמונה אם המספרים נפגשים בה.
export function treasuryFaces2029(doc, sets = []) {
  const own = treasuryFace2029(doc), faces = new Map(own == null ? [] : [[own, false]]);
  for (const family of sets) {
    const match = familyMatch2029(doc, family);
    if (match !== "core" && match !== "mentioned") continue;
    const value = family.find((n) => doc.primaries.includes(n)) ?? family.find((n) => carries2029(doc, n));
    if (value != null && !faces.has(value)) faces.set(value, !doc.primaries.includes(value));
  }
  return [...faces].map(([value, mentioned]) => ({ value, mentioned })).sort((a, b) => Number(a.mentioned) - Number(b.mentioned));
}

export function treasuryYears2029(items) {
  const years = new Map();
  for (const doc of items) {
    const key = treasuryDay2029(doc).slice(0, 4);
    if (!years.has(key)) years.set(key, []);
    years.get(key).push(doc);
  }
  return [...years].map(([year, docs]) => ({ year: year || null, docs }))
    .sort((a, b) => (a.year && b.year ? b.year.localeCompare(a.year) : a.year ? -1 : 1));
}

// הפנים של תיעוד: המספר המרכזי שנרשם לו. המשפחה שבה צופים רק בוחרת בין כמה מספרים מרכזיים, ואינה מחליפה אותם.
// בלי מספר מרכזי: מספר הגלריה, ורק כשהוא רשום גם בתיעוד עצמו.
export function treasuryFace2029(doc, family) {
  return family?.find((n) => doc.primaries.includes(n)) ?? doc.primaries[0] ?? doc.anchors.find((n) => carries2029(doc, n)) ?? null;
}

// השם של טופיק בלי המספר שלו: המספר מוצג לבד, על המדליון.
/** דף הטופיק. בפריוויו נפתח הדף החי שמוצע לקבלה; עד הקבלה, בחבילת השחרור, הכתובת היא דף הטופיק הקיים. */
export const topicHref2029 = (slug, live = TREASURY_SHOWS_CANDIDATES_2029) => (live ? `/reality#look=book&view=topic&card=${encodeURIComponent(slug)}&page=dawn` : `/topic/${encodeURIComponent(slug)}`);
export const topicShortName2029 = (title) => title.replace(/^\d+\s*[—–]\s*/u, "").replace(/\s*[—–·]\s*\d[\d\s·→]*$/u, "");

// הטופיקים הקיימים שיש להם תיעודים באוצר, לפי הקשרים השמורים בטופיק עצמו. הפנים: המספר של הטופיק והשם בלי המספר.
export function treasuryTopicGates2029(docs, cards = []) {
  const owner = new Map(docs.flatMap((doc) => doc.ids.map((id) => [id, doc.id])));
  return cards.map((card) => ({
    slug: card.slug, title: card.title, value: card.numbers?.[0] ?? null,
    short: topicShortName2029(card.title),
    count: new Set((card.image_ids || []).map((id) => owner.get(id)).filter(Boolean)).size,
  })).filter((gate) => gate.count > 0).sort((a, b) => b.count - a.count || a.short.localeCompare(b.short, "he"));
}

// שער: ספירות אמיתיות בלבד מהתיעודים שעברו את הסינון.
export function treasuryGate2029(items, cards = [], numbers = []) {
  const galleries = new Map();
  for (const doc of items) for (const g of doc.galleries) galleries.set(g.wp, { ...g, count: (galleries.get(g.wp)?.count || 0) + 1 });
  const years = items.map((d) => d.date.year).filter(Boolean).sort();
  const ids = new Set(items.flatMap((d) => d.ids));
  const topics = cards.map((card) => ({ slug: card.slug, title: card.title,
    shared: (card.image_ids || []).filter((id) => ids.has(id)).length,
    byNumber: numbers.length > 0 && (card.numbers || []).some((n) => numbers.includes(n)) }))
    .filter((card) => card.shared > 0 || card.byNumber)
    .sort((a, b) => b.shared - a.shared || a.title.localeCompare(b.title, "he")).slice(0, 6);
  return {
    documents: items.length,
    galleries: [...galleries.values()].sort((a, b) => b.count - a.count),
    from: years[0] || null, to: years.at(-1) || null,
    topics,
  };
}

export async function loadFamilies2029(client, bases) {
  const families = {};
  const numberIds = new Map();
  const { data: nodes, error } = await client.from("nodes").select("id,label").eq("type", "number")
    .in("label", bases.flatMap((b) => [b, b * 10, b * 100, b * 1000]).map(String));
  if (error) throw error;
  for (const node of nodes || []) numberIds.set(node.id, Number(node.label));
  const ids = [...numberIds.keys()];
  const { data: edges, error: edgeError } = ids.length ? await client.from("edges").select("from_node,to_node")
    .in("relation_type", ["scale_x10", "zero_scale"]).in("from_node", ids).in("to_node", ids) : { data: [] };
  if (edgeError) throw edgeError;
  const pairs = (edges || []).map((e) => ({ a: numberIds.get(e.from_node), b: numberIds.get(e.to_node) }));
  for (const base of bases) families[base] = familyFromEdges2029(base, pairs);
  return families;
}

export async function loadTreasury2029({ client, readOverview, bases = TREASURY_FAMILY_BASES_2029 }) {
  const [overview, extras, galleryExtras, families, cards, ocr, published, words] = await Promise.all([
    readOverview({ publicSourceOnly: true, client }),
    client.from("gallery_images").select(PUBLIC_EXTRA_FIELDS).eq("published", 1).eq("min_tier", 0)
      .not("curator_hidden", "is", true).or("importance.gte.4,tags.neq.{}").limit(1000),
    client.from("galleries").select("id,anchor_number,anchor_numbers,gallery_type").limit(1000),
    loadFamilies2029(client, bases),
    client.from("topic_cards_public").select("slug,title,numbers,image_ids").limit(500),
    client.from("gallery_images").select("id,ocr_text").eq("published", 1).eq("min_tier", 0).not("curator_hidden", "is", true)
      .filter("ocr_text", "match", DATE_LIKE).or(`name.is.null,name.not.match."${DATE_LIKE}"`).limit(1000),
    // פרסומים ציבוריים עם תמונה וגימטריה הם חלק מהזרם. קריאה שלא ענתה אינה מפילה את האוצר, והוא מסומן כחלקי.
    import("./streamMessages2029.js").then(async (m) => ({ join: m.withMessageDocs2029, rows: await m.readStreamMessages2029(client) })).catch(() => null),
    // תובנה של הזרם שהיא מילים בלבד. קריאת התמונות דורשת תמונה, ולכן היא נקראת לידה, ונפתחת באותה כתובת קבועה.
    client.from("gallery_images").select(WORDS_FIELDS).eq("published", 1).eq("min_tier", 0).not("curator_hidden", "is", true)
      .eq("source", "update").is("image_url", null).limit(200),
  ]);
  if (extras.error) throw extras.error;
  if (galleryExtras.error) throw galleryExtras.error;
  const docs = buildTreasuryDocs2029({ gals: overview.gals, imgs: [...overview.imgs, ...(words.data || [])], extras: [...(extras.data || []), ...(words.data || [])], galleryExtras: galleryExtras.data || [], cards: cards.error ? [] : cards.data || [],
      ocr: ocr.error ? [] : ocr.data || [] });
  return {
    docs: published ? published.join(docs, published.rows) : docs,
    families,
    cards: cards.error ? [] : cards.data || [],
    partial: overview.coverage?.partial === true || !published || Boolean(words.error),
  };
}


// תמונה מוצגת רק כשגודלה ידוע (או כשנכשלה), ולכן היא מופיעה במקומה ואינה קופצת אליו. הכלל עצמו ב־realityTreasury2029.css.
const seen2029 = (event) => event.currentTarget.removeAttribute("data-wait");
export const treasuryPicture2029 = Object.freeze({ "data-wait": "", onLoad: seen2029, onError: seen2029, ref: (img) => { if (img?.complete && img.naturalWidth) img.removeAttribute("data-wait"); } });
