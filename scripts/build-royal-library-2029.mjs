#!/usr/bin/env node
// Which pages of the eight books carry each shared subject. Reads the page texts already in public/book-data and writes one small index.
// The page texts are machine extractions: a hit is a candidate until someone looked at the scan. Pages seen by eye are listed in src/data/royalLibrary2029.js.
//   node scripts/build-royal-library-2029.mjs [--check]
import { readFileSync, writeFileSync } from "node:fs";
import { getAllBookReaderManifests } from "../src/data/bookReader2029.js";

const dir = new URL("../public/book-data/", import.meta.url), out = new URL("royal-library.index.json", dir);
const PRE = "(?:[בדהומלכש]|וב|וה|שב|מה|וכ)?", G = "[\"'׳״’”“*]{0,2} ?";
export const LIBRARY_SUBJECTS = [
  ["yetzirah", "ספר יצירה", `${PRE}(?:ספר|ס${G}) ?יצירה`, ["sefer-yetzirah"]],
  ["zohar", "הזוהר", `${PRE}(?:ספר )?(?:ה)?זוהר`, []],
  ["letters", "כ״ב אותיות", `${PRE}(?:כ${G}ב|עשרים ושתים|עשרים ושתי|עשרים ושנים) (?:ה)?אותיות`, []],
  ["paths", "ל״ב נתיבות", `${PRE}(?:ל${G}ב|לב|שלשים ושתים|שלשים ושנים|שלושים ושתים) (?:ה)?נתיבות`, []],
  ["sefirot", "עשר ספירות", `${PRE}(?:עשר|י${G}|יוד) (?:ה)?ספירות`, []],
  ["gates", "רל״א שערים", `${PRE}(?:רל${G}א|רכ${G}א) (?:ה)?(?:שערים|פנים)`, []],
  ["names72", "ע״ב שמות", `${PRE}(?:ע${G}ב|שבעים ושתים|שבעים ושנים) (?:ה)?שמות|שם (?:בן |של )?ע${G}ב`, []],
  ["name", "שם המפורש", `${PRE}שם המפורש`, []],
  ["chariot", "המרכבה", `${PRE}(?:ה)?מרכבה`, []],
  ["limbs", "רמ״ח", `${PRE}רמ["'׳״’”“*]{1,2}ח`, []],
  ["mitzvot", "תרי״ג", `${PRE}תרי["'׳״’”“*]{1,2}ג`, []],
  ["gematria", "גימטריה", `${PRE}גי?מטרי(?:א|ה|ות)`, []],
];
const clean = text => String(text || "").normalize("NFC").replace(/[\u0591-\u05c7\u200e\u200f\u202a-\u202e]/g, "").replace(/\s+/g, " ");
const words = text => text.match(/[א-ת]{3,}/g) || [];

const books = getAllBookReaderManifests().map(({ slug, pdfPages }) => ({ slug, pages: pdfPages, text: JSON.parse(readFileSync(new URL(`${slug}.page-text.json`, dir), "utf8")).pages.map(p => [p.pdf_page, clean(p.text)]) }));
// How much of each extraction is Hebrew that exists elsewhere: in the Torah, or in at least two of the other books. A low share means a missing subject proves nothing.
const torah = new Set(words(clean(readFileSync(new URL("ahavat-torah.torah-words.txt", dir), "utf8")))), homes = new Map();
for (const book of books) for (const w of new Set(book.text.flatMap(([, t]) => words(t)))) homes.set(w, (homes.get(w) || 0) + 1);
const own = book => new Set(book.text.flatMap(([, t]) => words(t)));
const readable = book => { const mine = own(book), all = book.text.flatMap(([, t]) => words(t)); return all.length < 2000 ? null : Math.round(100 * all.filter(w => torah.has(w) || (homes.get(w) || 0) - (mine.has(w) ? 1 : 0) >= 2).length / all.length); };
const index = {
  schema: "royal-library-index.v1", basis: "machine-extracted page text; candidates for looking at the scan, not findings",
  subjects: LIBRARY_SUBJECTS.map(([id, label, , own]) => ({ id, label, own })),
  books: Object.fromEntries(books.map(book => {
    return [book.slug, {
      pages: book.pages, readable: readable(book),
      at: Object.fromEntries(LIBRARY_SUBJECTS.filter(([, , , own]) => !own.includes(book.slug)).map(([id, , source]) => {
        const find = new RegExp(`(?<![א-ת])(?:${source})(?![א-ת])`);
        return [id, book.text.filter(([, t]) => find.test(t)).map(([page]) => page)];
      }).filter(([, pages]) => pages.length)),
    }];
  })),
};
// The drawn signs: the order of the voices in Daat Tevunot, the kinds of the units in the Bahir, and the Torah as the floor of the hall.
const read = name => JSON.parse(readFileSync(new URL(name, dir), "utf8"));
const KIND = { "שאלה": "q", "משל": "p", "נמשל": "p", "מאמר": "s" };
index.signs = {
  voices: read("daat-tevunot.internal-map.json").units.filter(u => u.speaker !== "המהדורה").map(u => (u.speaker === "הנשמה" ? "n" : "s")).join(""),
  lights: read("sefer-habahir.internal-map.json").units.map(u => KIND[u.kind] || "m").join(""),
};
index.floor = read("ahavat-torah.census.json").parashot.map(p => [p.name, p.letters]);
const body = `${JSON.stringify(index)}\n`;
if (process.argv.includes("--check")) { if (readFileSync(out, "utf8") !== body) { console.error("royal-library.index.json is stale"); process.exit(1); } console.log("royal library index is current"); }
else { writeFileSync(out, body); for (const [slug, b] of Object.entries(index.books)) console.log(slug, b.pages, `${b.readable}%`, Object.entries(b.at).map(([k, v]) => `${k}:${v.length}`).join(" ")); console.log(body.length); }
