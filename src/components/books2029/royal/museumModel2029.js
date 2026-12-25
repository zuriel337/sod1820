// One research, many lenses. The museum has a single selection: what is being counted (subject) and where we stand in the Torah (at).
// Everything here is pure and runs on the verified projection in torahRoom2029.js.
import { ALPHABET, countWord, isName, verseAt } from "./torahRoom2029.js";
import { AUTHOR_SIEVES, LETTER_PAGES } from "../../../data/ahavatTorahMethods2029.js";

export const THE_NAME = "השם";
export const LENSES = Object.freeze([
  { id: "tower", title: "המגדל", act: "לראות", line: "אבן לכל מופע, כ״ו בנדבך" },
  { id: "hall", title: "בתוך המגדל", act: "לראות", line: "אותן אבנים בחלל שנכנסים אליו" },
  { id: "sapphire", title: "לבנת הספיר", act: "לראות", line: "כל אותיות התורה על לוח אחד" },
  { id: "case", title: "תיבת הסדר", act: "למנות", line: "כמה מכל אות, ולאורך 54 הפרשיות" },
  { id: "sieve", title: "הנפה", act: "למנות", line: "איך המחבר מחליט מה נספר" },
  { id: "proof", title: "שולחן המגיה", act: "למנות", line: "הסכומים שלו מגלים את טעויות הדפוס" },
  { id: "scribe", title: "הסופר", act: "למנות", line: "לספור איתו בתוך הפרשה" },
  { id: "builds", title: "הבניינים", act: "למנות", line: "צירופים שהמחבר מעמיד על 1,820" },
  { id: "molad", title: "המולד", act: "למנות", line: "באיזה חודש המולד חל ברגע הזה" },
  { id: "silence", title: "השתיקות", act: "לשמוע", line: "כמה זמן התורה אינה אומרת את השם" },
  { id: "voices", title: "הקולות", act: "לשמוע", line: "מי מדבר בתורה, וכמה" },
  { id: "seals", title: "החותמות", act: "להשוות", line: "האות שמייחדת כל פרשה" },
]);

const bare = value => String(value).replace(/[\u05c1\u05c2]/g, "");
export const kindOf = subject => (subject === THE_NAME ? "name" : bare(subject).length === 1 ? "letter" : "word");
export const label = subject => (subject === THE_NAME ? "שם ה׳" : kindOf(subject) === "letter" ? `האות ${subject}` : `״${subject}״`);
export function normalizeSubject(value) {
  if (!value || value === THE_NAME) return THE_NAME;
  const clean = String(value).normalize("NFC").replace(/[^א-ת\u05c1\u05c2]/g, "").slice(0, 14);
  if (!clean) return THE_NAME;
  if (bare(clean).length === 1) return clean === "ש" ? "שׁ" : clean;
  return isName(bare(clean)) ? THE_NAME : bare(clean);
}

// The author leaves out two words that are written משה and read otherwise.
const NOT_MOSES = [[1, 12, 4], [4, 15, 2]];
export const verseIndex = (room, ref) => room.refs.findIndex(item => item[0] === ref[0] && item[1] === ref[1] && item[2] === ref[2]);
const wordStart = (room, { verse, index }) => { let at = room.starts[verse]; for (let i = 0; i < index; i++) at += room.verses[verse][i].length; return at; };

// שׁ and שׂ share one written letter; every other form is its own glyph.
const isForm = (room, at, form) => bare(form) !== "ש" || form === "ש" || (room.sin[at] === 1) === (form === "שׂ");
const cache = new WeakMap();
export function occurrences(room, subject) {
  let known = cache.get(room);
  if (!known) cache.set(room, known = new Map());
  if (known.has(subject)) return known.get(subject);
  const kind = kindOf(subject);
  let at, wide = null; // wide: how many letters each occurrence covers, when it is not a single letter
  if (kind === "name") { at = room.names.map(name => name.at); wide = () => 4; }
  else if (kind === "letter") {
    at = [];
    for (let i = room.letters.indexOf(bare(subject)); i >= 0; i = room.letters.indexOf(bare(subject), i + 1)) if (isForm(room, i, subject)) at.push(i);
  } else {
    let hits = countWord(room, subject)?.hits || [];
    if (subject === "משה") { const skip = new Set(NOT_MOSES.map(ref => verseIndex(room, ref))); hits = hits.filter(hit => !skip.has(hit.verse)); }
    at = hits.map(hit => wordStart(room, hit)); wide = i => room.verses[hits[i].verse][hits[i].index].length;
  }
  const perParasha = room.parashot.map(() => 0), parasha = new Uint8Array(at.length);
  let p = 0;
  at.forEach((letter, i) => { while (p + 1 < room.parashot.length && room.starts[room.parashot[p + 1].from] <= letter) p++; parasha[i] = p; perParasha[p]++; });
  const out = { subject, kind, at, parasha, placed: perParasha, per: 1, perParasha, total: at.length, wide: wide || (() => 1) };
  known.set(subject, out);
  return out;
}

// Stones for the tower and the hall. A very common letter would need tens of thousands, so one stone then stands for several occurrences.
const cut = new WeakMap();
export function stonesOf(marks, most = 2600) {
  if (marks.at.length <= most) return marks;
  if (cut.has(marks)) return cut.get(marks);
  const per = Math.ceil(marks.at.length / most), at = marks.at.filter((_, i) => i % per === 0), parasha = marks.parasha.filter((_, i) => i % per === 0), placed = marks.placed.map(() => 0);
  parasha.forEach(p => { placed[p]++; });
  const out = { ...marks, at, parasha, placed, per };
  cut.set(marks, out);
  return out;
}

export function nearest(marks, letter) {
  if (!marks.at.length) return -1;
  let low = 0, high = marks.at.length - 1;
  while (low < high) { const middle = (low + high) >> 1; if (marks.at[middle] < letter) low = middle + 1; else high = middle; }
  return low && letter - marks.at[low - 1] < marks.at[low] - letter ? low - 1 : low;
}
export function parashaAt(room, letter) { let p = 0; while (p + 1 < room.parashot.length && room.starts[room.parashot[p + 1].from] <= letter) p++; return p; }
export const bookOf = (room, letter) => room.parashot[parashaAt(room, letter)].book;

// What the book itself says about this subject, when it says something.
export function authorSays(room, subject) {
  const kind = kindOf(subject);
  if (kind === "name") return { total: 1820, printed: "אלף תת״כ", page: 6, rows: room.parashot.map(p => p.author.names) };
  if (kind === "letter") { const f = room.forms.indexOf(subject); return f < 0 ? null : { total: room.census.totals[f][4], page: LETTER_PAGES[subject], rows: room.parashot.map(p => p.author.counts[f]) }; }
  const sieve = AUTHOR_SIEVES.find(item => item.subject === subject);
  return sieve ? { total: sieve.total, printed: sieve.printed, page: sieve.page, rows: null } : null;
}

// Runs a sieve on the text. Each word carries the step at which it is removed (0 = kept to the end).
export function runSieve(room, sieve) {
  const from = verseIndex(room, sieve.from), to = verseIndex(room, sieve.to), words = [];
  if (sieve.id === "words") {
    const total = room.verses.reduce((sum, verse) => sum + verse.length, 0), joined = [[4, 32, 6, "ה"], [4, 33, 2, "אש"]].map(([b, c, v, word]) => { const verse = verseIndex(room, [b, c, v]), index = room.verses[verse].findIndex((item, i) => item === word && (word !== "אש" || room.verses[verse][i + 1] === "דת")); return { verse, index, word: word + room.verses[verse][index + 1], out: 1 }; });
    return { words: joined, counts: [total, total - joined.length] };
  }
  const calf = [verseIndex(room, [1, 32, 1]), verseIndex(room, [1, 33, 5])], skip = new Set(NOT_MOSES.map(ref => verseIndex(room, ref)));
  const divine = new Map([[verseIndex(room, [1, 31, 17]), ["עשה"]], [verseIndex(room, [1, 33, 17]), ["אעשה"]], [verseIndex(room, [1, 34, 10]), ["אעשה", "מעשה", "עשה"]], [verseIndex(room, [1, 34, 17]), ["תעשה"]]]);
  for (let verse = from; verse <= to; verse++) room.verses[verse].forEach((word, index) => {
    if (sieve.id === "asah") { if (/עש/.test(word) && !/עשר|עשתי|עשיר/.test(word)) words.push({ verse, index, word, out: verse >= calf[0] && verse <= calf[1] ? 1 : divine.get(verse)?.includes(word) ? 2 : 0 }); }
    else if (word.includes("משה")) words.push({ verse, index, word, out: !/^[ובלכמשה]*משה$/.test(word) || /חמשה/.test(word) ? 1 : skip.has(verse) ? 2 : 0 });
  });
  const counts = sieve.steps.map((_, step) => words.filter(word => !word.out || word.out > step).length);
  return { words, counts };
}
export const wordAt = wordStart;

// The proof desk. For one cell: what the printed total of the book demands, once every other cell of that letter is settled.
export function demanded(room, form, parasha) {
  const f = typeof form === "number" ? form : room.forms.indexOf(form), book = room.parashot[parasha].book;
  const settled = p => (p.author.verdict[f] === "d" ? p.counts[f] : p.author.counts[f]);
  const others = room.parashot.reduce((sum, p, i) => sum + (p.book <= book && i !== parasha ? settled(p) : 0), 0);
  return { byLetter: room.census.totals[f][book] - others, printedTotal: room.census.totals[f][book], others,
    byParasha: room.parashot[parasha].author.letters - room.forms.reduce((sum, _, i) => sum + (i === f ? 0 : settledCell(room.parashot[parasha], i)), 0) };
}
const settledCell = (p, f) => (p.author.verdict[f] === "d" ? p.counts[f] : p.author.counts[f]);

export function proofSummary(room, yissachar) {
  const out = { same: 0, print: 0, open: 0, yissachar: 0, spelling: 0, count: 0, cells: [] };
  room.parashot.forEach((p, parasha) => room.forms.forEach((form, f) => {
    const verdict = p.author.verdict[f], off = p.author.counts[f] - p.counts[f];
    if (verdict === "=") { out.same++; return; }
    const side = form === "שׁ" ? -1 : form === "שׂ" ? 1 : 0;
    const why = verdict === "d" ? "print" : verdict === "?" ? "open" : side && yissachar[parasha] && off === side * yissachar[parasha] ? "yissachar" : !side && Math.abs(off) === 1 && off === p.author.letters - p.letters ? "spelling" : "count";
    out[why]++; out.cells.push({ parasha, form, f, printed: p.author.counts[f], text: p.counts[f], why });
  }));
  return out;
}

// Which words make a letter rise in one portion: the words that carry it, by how much of the count they supply.
export function carriers(room, parasha, form, limit = 6) {
  const glyph = bare(form), from = room.parashot[parasha].from, to = room.parashot[parasha + 1]?.from ?? room.verses.length, found = new Map();
  for (let v = from, at = room.starts[from]; v < to; v++) for (const word of room.verses[v]) { for (let i = 0; i < word.length; i++) if (word[i] === glyph && isForm(room, at + i, form)) found.set(word, (found.get(word) || 0) + 1); at += word.length; }
  return [...found].sort((a, b) => b[1] - a[1]).slice(0, limit);
}
// Where a curated step stands: [book, chapter, verse, which occurrence inside the verse]. Without an occurrence there, the verse itself.
export function placeOf(room, subject, ref) {
  const verse = verseIndex(room, ref), marks = occurrences(room, subject), inside = marks.at.filter(at => at >= room.starts[verse] && at < room.starts[verse + 1]);
  return inside[(ref[3] || 1) - 1] ?? room.starts[verse];
}
// The words around a place, with the word that stands there.
export function passage(room, letter, marks, reach = 9) {
  const verse = verseAt(room, letter), words = room.verses[verse], index = nearest(marks, letter), start = marks.at[index], covered = index >= 0 && letter >= start && letter < start + marks.wide(index);
  let at = room.starts[verse], here = 0; words.forEach((word, i) => { if (letter >= at) here = i; at += word.length; });
  const from = Math.max(0, here - reach), to = Math.min(words.length, here + reach + 1);
  return { verse, index, covered, before: words.slice(from, here), word: words[here], after: words.slice(here + 1, to), cutStart: from > 0, cutEnd: to < words.length };
}
export const isTorahLetter = char => ALPHABET.includes(char);
