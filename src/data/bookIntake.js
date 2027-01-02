// The one standard by which a book is received into the library, for every book alike. The record itself is the book's manifest (bookReader2029.js):
// nothing is stored here. From it come the shelf, the words about the edition, a place inside the book and the list of what is still missing.
// Pure functions: no network, no React, no clock. A new book is one manifest, and no page changes for it.
export { bookDoor, isBookEntrance } from "./bookDoor.js";
import { PRODUCT_SUBJECT } from "../lib/productAcceptance2029.js";
import { chapterForBookPage, clampBookPage, getBookReaderManifest } from "./bookReader2029.js";

const COUNT = ["", "", "שני", "שלושה", "ארבעה", "חמישה", "שישה", "שבעה", "שמונה", "תשעה", "עשרה"];
/** "שמונה ספרים", counted from the shelf and never written by hand. */
export const booksInWords = n => (n === 1 ? "ספר אחד" : `${COUNT[n] || n} ספרים`);

const HEB = [[400, "ת"], [300, "ש"], [200, "ר"], [100, "ק"], [90, "צ"], [80, "פ"], [70, "ע"], [60, "ס"], [50, "נ"], [40, "מ"], [30, "ל"], [20, "כ"], [10, "י"], [9, "ט"], [8, "ח"], [7, "ז"], [6, "ו"], [5, "ה"], [4, "ד"], [3, "ג"], [2, "ב"], [1, "א"]];
const letters = n => { let rest = n, text = ""; for (const [value, letter] of HEB) while (rest >= value && !(rest === 15 || rest === 16)) { text += letter; rest -= value; } if (rest) text += rest === 15 ? "טו" : "טז"; return text.length === 1 ? `${text}׳` : `${text.slice(0, -1)}״${text.slice(-1)}`; };
/** The number that is printed on a page of the scan, or null where it was not looked at. A numbering that restarts says which run it is. */
export function printedPage(manifest, page) {
  const run = manifest?.intake?.printed.find(item => page >= item.from && page <= item.to); if (!run) return null;
  const step = page - run.from, where = run.run ? ` ב${run.run}` : "";
  if (!run.leaf) return { number: run.first + step, label: `עמוד ${run.letters ? letters(run.first + step) : run.first + step}${where}` };
  const number = run.first + Math.floor(step / 2), side = step % 2 ? "ב" : "א";
  return { number, side, label: `דף ${letters(number)} ע״${side}${where}` };
}

/** The way to the pages themselves: a scan of a print, or an edition that was typed and set for the site. */
export const pageWitness = manifest => (manifest?.intake?.edition.typed ? "במהדורה" : "בסריקה");
export const pageDoor = manifest => (manifest?.intake?.edition.typed ? "לעמודי המהדורה" : "לראות את הדפוס");

/** A place inside a book, said the same way to the reader, to a saved item and to a journey: the source, the edition, the page of the scan, the printed page and the way back. */
export function bookPlace(book, page, to = page) {
  const manifest = typeof book === "string" ? getBookReaderManifest(book) : book; if (!manifest) return null;
  const from = clampBookPage(manifest, page), end = Math.max(from, clampBookPage(manifest, to)), chapter = chapterForBookPage(manifest, from), printed = printedPage(manifest, from);
  return { slug: manifest.slug, source: manifest.intake?.identity || null, title: manifest.title, edition: manifest.intake?.edition.line || null, page: from, to: end, locator: end > from ? `p${from}-${end}` : `p${from}`, chapter: chapter?.id || null, printed: printed?.label || null,
    label: `${manifest.title}, ${end > from ? `עמודים ${from}–${end}` : `עמוד ${from}`} ${manifest.intake?.edition.typed ? "במהדורה" : `בסריקה${printed ? ` (${printed.label} בדפוס)` : ""}`}`, href: `/book/${manifest.slug}?page=${from}` };
}

/** A part of a book by the name it has in its address, or nothing when the book has no such part. */
export const bookPart = (manifest, id) => manifest?.chapters.find(part => part.id === id) || null;

/** The name and the words by which the entrance of a book is known outside it. */
export const bookEntranceMetadata = manifest => ({ title: `${manifest.title} · ${manifest.author}`, description: manifest.introduction, path: `/book/${manifest.slug}` });

const text = (value, least = 1) => typeof value === "string" && value.trim().length >= least;
/**
 * What a book still lacks. `missing` keeps it out of the library: without it the shelf, the reader or the source cannot be trusted.
 * `open` does not: it is said beside the book, and has to be closed before the book is accepted.
 */
export function intakeGaps(manifest, shelves = []) {
  const { intake, chapters = [] } = manifest, missing = [], open = [], need = (ok, words) => { if (!ok) missing.push(words); };
  need(/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(manifest.slug || ""), "כתובת"); need(text(manifest.title), "שם"); need(text(manifest.author), "מחבר"); need(text(manifest.language), "שפה"); need(text(manifest.introduction, 80), "מבוא"); need(manifest.readingKeys?.length === 3, "שלושה מפתחות קריאה");
  need(/^https:\/\//.test(manifest.pdfUrl || "") && manifest.pdfPages > 0, "מקור סרוק"); need(text(manifest.pageTextUrl), "טקסט לפי עמוד"); need(text(manifest.commentaryUrl), "הסבר לפי עמוד");
  need(chapters.length > 0 && chapters[0].from === 1 && chapters.at(-1).to === manifest.pdfPages && chapters.every((item, i) => item.to >= item.from && (!i || item.from === chapters[i - 1].to + 1)), "חלקים שמכסים את כל העמודים");
  need(/^book:[a-z0-9:-]+$/.test(intake?.identity || ""), "זהות מקור"); need(shelves.includes(intake?.shelf?.[0]) && Number.isInteger(intake?.shelf?.[1]), "מקום על המדף");
  need(text(intake?.edition?.line) && text(intake?.edition?.scan) && ["verified", "partial", "open"].includes(intake?.edition?.status), "מהדורה"); need(intake?.edition?.status === "verified" || text(intake?.edition?.open), "מה לא ידוע על המהדורה");
  need((intake?.printed || []).every((run, i, all) => run.from <= run.to && run.to <= manifest.pdfPages && run.first > 0 && (!i || run.from > all[i - 1].to)), "מספור הדפוס");
  need((intake?.subjects || []).every(subject => PRODUCT_SUBJECT.test(subject)), "קשרים בעץ");
  if (intake?.edition?.open) open.push(intake.edition.open); if (intake && !intake.registered) open.push("הספר עוד לא חובר לשאר המחקר באתר"); if (intake && !intake.printed.length) open.push("מספרי העמודים שבדפוס עוד לא הותאמו לסריקה");
  return { missing, open };
}
