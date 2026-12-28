// 337 · ההיסטוריה של הגלריות כפי שנבנו: גלריה נפתחה, תמונות נוספו לה בקבוצות, וכשנגמרה נפתחה הבאה.
// הכול נקרא משלושה דברים שכבר רשומים: סדר התמונות בגלריה, הערת העדכון שנכתבה על התמונה הראשונה של כל קבוצה, ושם הגלריה.
// אין כאן קריאה, מאגר או ניחוש. תמונה שלא נרשם עם מי נוספה נשארת עם השכנות שלה בגלריה, וזה מה שנאמר עליה.
import { decodePublicEntities } from "../presentation/contentTitle.js";
import { writtenDates2029 } from "./realityTreasury2029.js";

const uniq = (list) => [...new Set(list)];
const clean = (value) => decodePublicEntities(String(value || "")).replace(/\s+/gu, " ").trim();
const THINGS = "(?:תמונות|מסרים|רמזים|צילומים|סרטונים)";
const KIND = /מסר|רמז|צילו|סרטו/u, KINDS = Object.freeze({ מסר: "מסרים", רמז: "רמזים", צילו: "צילומים", סרטו: "סרטונים" });
const COUNT = new RegExp(`(?<![\\d./\\\\-])(\\d{1,2})\\s*(?:-\\s*)?${THINGS}`, "u"), SPOKEN = new RegExp(`(שתי|שני|שלוש(?:ה)?|ארבע(?:ה)?|חמש(?:ה)?)\\s+${THINGS}`, "u");
const NAMED = Object.freeze({ שת: 2, שנ: 2, של: 3, אר: 4, חמ: 5 });
const ONE = /(?:נוספה|התקבלה|תמונה חדשה|נוסף מסר|נוסף רמז)/u;
const NOTE = new RegExp(`^[\\s#*(]*(?:עדכון|עודכן|הקפצ|הוקפ)|נוספ(?:ו|ה|ת)?\\s+(?:עוד\\s+)?(?:\\d{1,2}|שתי|שני|שלוש|ארבע|חמש)?\\s*(?:תמונ|מסר|רמז)|^תמונות? חדשו?ת`, "u");

/** הערת העדכון שנכתבה על תמונה: המילים כלשונן, היום שנרשם בהן וכמה תמונות נוספו. מה שלא נכתב נשאר ריק. */
export function galleryNote2029(name) {
  const text = clean(name);
  if (!text || !NOTE.test(text)) return null;
  const day = writtenDates2029(text)[0], digits = text.match(COUNT), spoken = !digits && text.match(SPOKEN);
  // מה נוסף, כפי שנכתב: "נוספו 5 מסרים" אינו חמש תמונות
  const what = KINDS[(digits?.[0] || spoken?.[0] || (ONE.test(text) ? text.match(ONE)[0] : "")).match(KIND)?.[0]] || "תמונות";
  return { text, what, iso: day?.iso || null, count: digits ? Number(digits[1]) : spoken ? NAMED[spoken[1].slice(0, 2)] : ONE.test(text) ? 1 : null };
}

const LETTER = "אבגדהוזחט", TENS = Object.freeze({ ע: 70, פ: 80 });
const DAVID = /^דוד(?: המלך)?$/u; // סדרת 14 המשיכה בשם דוד, שהוא 14: "14 - 13" ואחריה "דוד מספר 14"
/** המקום של גלריה בתוך סדרה, רק כשהוא כתוב בשם שלה: מספר סידורי, או שנה עברית. */
export function gallerySeat2029(name) {
  const text = clean(name).replace(/^גלרי(?:ית|ה|ת|ית)\s*/u, "").replace(/(?:^|\s)(?:[הב]?מספר|מס['׳]?)(?=\s)/gu, "").replace(/["״]/gu, "").replace(/\s+/gu, " ").trim();
  const stem = (value) => (DAVID.test(value) ? "14" : value);
  const dashed = text.match(/^(.+?)\s*-\s*(\d{1,2})$/u);
  if (dashed) return { stem: stem(dashed[1]), index: Number(dashed[2]), by: "number" };
  const spaced = text.match(/^(\D+?)\s+(\d{1,2})$/u);
  if (spaced) return { stem: stem(spaced[1]), index: Number(spaced[2]), by: "number" };
  const lettered = text.match(/^(\d+)\s+([א-ט])$/u);
  if (lettered) return { stem: lettered[1], index: LETTER.indexOf(lettered[2]) + 1, by: "number" };
  if (/^\d+$/u.test(text)) return { stem: text, index: 1, by: "number" };
  const year = text.match(/^(.+?)\s+(?:57(\d\d)|(?:תש(?=[עפ])|(?=[עפ][א-ט]))([עפ])([א-ט]?)(?:\s*-\s*[עפ]?[א-ט]?)?)$/u);
  if (year) return { stem: year[1].trim(), index: 5700 + (year[2] ? Number(year[2]) : TENS[year[3]] + (year[4] ? LETTER.indexOf(year[4]) + 1 : 0)), by: "year" };
  return null;
}

/** קבוצות העדכון של גלריה אחת, מהחדשה לישנה. rows = השורות של הגלריה. סדר 0 הוא התמונה העליונה, החדשה. */
export function galleryBatches2029(rows) {
  const seats = new Map(), list = rows.filter((row) => Number.isFinite(row.order)).sort((a, b) => a.order - b.order);
  for (const row of list) seats.set(row.order, (seats.get(row.order) || 0) + 1);
  if (seats.size < 2) return []; // לכל התמונות אותו מקום: הסדר לא נשמר
  const out = [];
  for (let i = 0; i < list.length; i += 1) {
    const note = galleryNote2029(list[i].name);
    if (!note?.count) {
      // בלי כמות: תמונות צמודות שעל כל אחת מהן נכתב אותו יום עדכון נוספו באותו עדכון
      const before = out.at(-1);
      if (note?.iso && before && before.note.iso === note.iso && !before.note.count && before.rows.at(-1) === list[i - 1]) before.rows.push(list[i]);
      else if (note) out.push({ note, rows: [list[i]], known: false });
      continue;
    }
    const last = list[i].order + note.count - 1, group = [list[i]];
    for (let k = i + 1; k < list.length && list[k].order <= last && !galleryNote2029(list[k].name); k += 1) group.push(list[k]);
    // שתי תמונות על אותו מקום: אי אפשר לדעת מי מהן נוספה בקבוצה הזאת
    if (group.some((row) => seats.get(row.order) > 1) && note.count > 1) out.push({ note, rows: [list[i]], known: false });
    else out.push({ note, rows: group, known: true });
  }
  for (const batch of out) if (!batch.known && batch.rows.length > 1) batch.known = true;
  return out;
}

const books = new WeakMap();
const latest = (a, b) => (b.doc.arrived || "").localeCompare(a.doc.arrived || "");
/** הסדר שבו נוספו התמונות, מהחדשה לישנה: יום ההוספה כשכולן נושאות אותו, אחרת הסדר הרשום בגלריה. false = הסדר לא נשמר. */
function arrange(rows) {
  if (rows.length > 1 && rows.every((row) => row.doc.arrived)) { rows.sort(latest); for (const row of rows) row.sure = true; return true; }
  const placed = rows.filter((row) => Number.isFinite(row.order)), seats = new Map();
  for (const row of placed) seats.set(row.order, (seats.get(row.order) || 0) + 1);
  if (seats.size < 2) return false;
  // תמונה בלי מקום רשום, שנוספה לזרם בימינו, חדשה מכל מה שמסודר בגלריה הישנה
  const fresh = rows.filter((row) => !Number.isFinite(row.order) && row.doc.arrived).sort(latest), lost = rows.filter((row) => !Number.isFinite(row.order) && !row.doc.arrived);
  placed.sort((x, y) => x.order - y.order);
  for (const row of fresh) row.sure = true;
  for (const row of placed) row.sure = seats.get(row.order) === 1; // שתי תמונות על אותו מקום: אין לדעת מי קדמה
  rows.splice(0, rows.length, ...fresh, ...placed, ...lost);
  return true;
}
/** הספר של כל הגלריות, פעם אחת לכל טעינה */
export function galleryBook2029(docs) {
  if (books.has(docs)) return books.get(docs);
  const galleries = new Map(), series = new Map();
  for (const doc of docs) for (const seat of doc.seats || []) {
    if (!galleries.has(seat.wp)) galleries.set(seat.wp, { wp: seat.wp, name: doc.galleries.find((one) => one.wp === seat.wp)?.name || "", rows: [] });
    galleries.get(seat.wp).rows.push({ ...seat, doc, sure: false });
  }
  for (const gallery of galleries.values()) {
    gallery.ordered = arrange(gallery.rows);
    gallery.batches = galleryBatches2029(gallery.rows);
    const seat = gallerySeat2029(gallery.name);
    if (seat) { const key = `${seat.by}:${seat.stem}`; series.set(key, [...(series.get(key) || []), { ...seat, wp: gallery.wp, name: gallery.name }]); }
  }
  for (const list of series.values()) {
    if (new Set(list.map((one) => one.index)).size < 2) continue;
    list.sort((x, y) => x.index - y.index || x.wp - y.wp);
    list.forEach((one, i) => { galleries.get(one.wp).series = { by: one.by, stem: one.stem, index: one.index, size: list.length, before: list[i - 1] || null, after: list[i + 1] || null }; });
  }
  books.set(docs, galleries);
  return galleries;
}

const NEAR = 2;
/** ההקשר של תיעוד אחד: הקבוצה שאיתה נוסף, ובלעדיה השכנות שלו; המקום בגלריה; והסדרה שהגלריה שייכת לה. null = אין לו מקום רשום בגלריה. */
export function recordContext2029(doc, docs, occurrenceId = null) {
  const book = galleryBook2029(docs), places = (doc.seats || []).map((seat) => {
    const gallery = book.get(seat.wp), at = gallery.rows.findIndex((row) => row.id === seat.id), row = gallery.rows[at], batch = gallery.batches.find((one) => one.rows.some((two) => two.id === seat.id));
    const group = batch?.known ? uniq(batch.rows.map((one) => one.doc)) : [], near = (list) => uniq(list.map((one) => one.doc)).filter((one) => one !== doc);
    return { wp: gallery.wp, id: seat.id, name: gallery.name, total: gallery.rows.length, note: batch?.note || null, group,
      // איך ידוע שהן יחד: all = כמות שנכתבה וכולן כאן, part = נכתבה כמות ורק חלקן מוצגות, day = רק אותו יום עדכון, בלי כמות
      how: group.length < 2 ? null : !batch.note.count ? "day" : batch.note.count > batch.rows.length ? "part" : "all",
      missing: batch?.known && batch.note.count ? Math.max(0, batch.note.count - batch.rows.length) : 0,
      // התמונה הראשונה שנוספה היא מספר 1, כדי שהמספור יגדל עם הזמן
      number: row.sure ? gallery.rows.length - at : null, series: gallery.series || null,
      beside: row.sure ? { newer: near(gallery.rows.slice(Math.max(0, at - NEAR), at)), older: near(gallery.rows.slice(at + 1, at + 1 + NEAR)) } : { newer: [], older: [] } };
  });
  if (!places.length) return null;
  // אותו קובץ בכמה גלריות: קודם המקום שבו ידוע עם מי נוסף
  // A direct arrival selects its admitted occurrence before the default
  // historical group. A shared file may occur twice in the same gallery.
  const main = places.find((one) => one.id === occurrenceId) || places.find((one) => one.group.length > 1) || places.find((one) => one.note) || places[0];
  return { ...main, also: places.filter((one, i) => one.id !== main.id && places.findIndex((two) => two.id === one.id) === i).map(({ wp, id, name, number }) => ({ wp, id, name, number })) };
}
