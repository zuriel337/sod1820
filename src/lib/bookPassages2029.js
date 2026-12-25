// The passages of the books as sources for a journey, a number or a search: a title, a credit and an exact address, never the text itself.
// One generated index (scripts/build-ahavat-parts-2029.mjs) is read once, only when someone asks. It holds the numbers that stand in the book and
// in its reviewed explanation; a number that is not there returns nothing. This reader calculates nothing and writes nothing.
//   readBookPassages2029({ value: 358 })            → what the book says about 358, the strongest first
//   readBookPassages2029({ query: "משה בהר" })       → passages by the words of their name
// Each item: { ref, title, href, credit, date, kind, why, locator? }. `href` is /book/<book>/<part>#<passage>. A finding of the museum has the clean
// address of the museum, and the lens travels in `locator` (the parameters of that address).
import { AHAVAT_MUSEUM_PATH, ahavatPartHref } from "../data/ahavatParts2029.js";
import { cellId, letterName } from "./ahavatTables2029.js";

const INDEX = "/book-data/ahavat-torah.passages.json", CREDIT = "אהבת תורה · ר׳ פנחס זלמן הורוויץ";
/** What each kind of place says about the number, in the order in which they are offered. */
export const PASSAGE_KINDS = Object.freeze({ f: ["finding", "ממצא שנבדק במוזיאון"], s: ["sum", "חשבון של המחבר שמגיע למספר"], c: ["claim", "מניין שהמחבר כותב"], t: ["mention", "המספר נזכר בקטע"], o: ["term", "חלק מחשבון של המחבר"], r: ["row", "שורה בטבלת האותיות"] });
let pending = null;
const load = fetchJson => (pending ??= fetchJson(INDEX).catch(error => { pending = null; throw error; }));
const fromSite = async url => { const response = await fetch(url, { credentials: "same-origin" }); if (!response.ok) throw new Error(`book_passages_${response.status}`); return response.json(); };
const plain = text => String(text || "").replace(/[״"׳'.,·]/g, "").replace(/ך/g, "כ").replace(/ם/g, "מ").replace(/ן/g, "נ").replace(/ף/g, "פ").replace(/ץ/g, "צ").replace(/\s+/g, " ").trim();

export function bookPassageItems(index, { value = null, query = null, limit = 8 } = {}) {
  const partOf = p => index.parts[p], pageOf = id => Number(/^p(\d+)/.exec(id)[1]);
  const passage = (at, kind) => { const [p, id, name, isPage] = index.passages[at], [part, partTitle] = partOf(p); return { ref: `${index.source_identity}#${part}/${id}`, title: `${isPage ? name : `״${name}״`} · ${partTitle}, עמ׳ ${pageOf(id)}`, href: `${ahavatPartHref(part)}#${id}`, kind, page: pageOf(id) }; };
  const row = (at, cell, number) => { const [p, id] = index.passages[at], [part] = partOf(p), page = pageOf(id), form = /^.[\u05c1\u05c2]?/u.exec(cell)[0], key = cell.slice(form.length), name = index.columns[part][key], anchor = cellId(page, form, key);
    return { ref: `${index.source_identity}#${part}/${anchor}`, title: `${number.toLocaleString("he-IL")} פעמים ${letterName(form)} ${part === "megillot" ? (name === "שיר השירים" || name === "קהלת" ? `ב${name}` : `במגילת ${name}`) : `בפרשת ${name}`}, מניין המחבר · עמ׳ ${page}`, href: `${ahavatPartHref(part)}#${anchor}`, kind: "r", page }; };
  const finding = at => { const item = index.findings[at]; return { ref: `${index.source_identity}#p${item.page}:${item.id}`, title: `${item.title} · חדרי המחקר, עמ׳ ${item.page}`, href: AHAVAT_MUSEUM_PATH, locator: item.locator, kind: "f", page: item.page }; };
  const number = Number(value), words = plain(query).split(" ").filter(Boolean);
  const found = Number.isSafeInteger(number) && number > 0 ? (index.numbers[number] || []).map(([kind, at, more]) => (kind === "f" ? finding(at) : kind === "r" ? row(at, more, number) : passage(at, kind)))
    : words.length ? index.passages.flatMap(([p, , name], at) => { const text = ` ${plain(name)} ${plain(partOf(p)[1])}`; return words.every(word => text.includes(` ${word}`) || (word.length > 2 && text.includes(word))) ? [passage(at, null)] : []; }) : [];
  // A row of a table is a count that happens to be this number. It never pushes out a place where the book speaks of the number.
  const items = found.slice(0, Math.max(0, limit)).map(({ kind, ...item }) => ({ ...item, date: null, credit: CREDIT, ...(kind ? { kind: PASSAGE_KINDS[kind][0], why: PASSAGE_KINDS[kind][1] } : {}) }));
  return { items, total: found.length };
}
/** The reader itself. It takes no client: everything it reads is a public file of the book. */
export async function readBookPassages2029({ value = null, query = null, limit = 8, fetchJson = fromSite } = {}) {
  return bookPassageItems(await load(fetchJson), { value, query, limit });
}
