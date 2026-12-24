// Projection of the ONE existing Torah corpus (tools/els/data, els_single_engine_law) for the Ahavat Torah royal reading room.
// It adds no text of its own: every letter written here is verified, in order, against tk-letters.txt before the files are saved.
// Why a projection exists: the verse display text carries editorial notes, doubled ketiv/qere and paragraph marks inside the verses, and
// tk-vlens.txt is wrong in 24 verses, so neither can be counted as is. The clean stream decides which printed words belong to the text.
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { AHAVAT_LETTER_FORMS, AHAVAT_LETTER_READINGS } from "../src/data/ahavatTorahLetters2029.js";
import { AHAVAT_PARASHA_COUNT_READINGS } from "../src/data/ahavatTorahParashaCounts2029.js";
import { AHAVAT_SECOND_LETTER_CELLS, AHAVAT_SECOND_LETTER_TOTALS, AHAVAT_SECOND_PARASHA_CELLS } from "../src/data/ahavatTorahSecondReading2029.js";
import { AHAVAT_DS01_BOOKS } from "../src/data/ahavatTorahDs01Source2029.js";

const data = name => readFileSync(new URL(`../tools/els/data/${name}`, import.meta.url), "utf8");
export const TORAH_LETTERS = 304805, TORAH_VERSES = 5846, ALPHABET = "אבגדהוזחטיךכלםמןנסעףפץצקרשת";
export const encodeWord = word => [...word].map(c => String.fromCharCode(97 + ALPHABET.indexOf(c))).join("");
const FINAL = { ך: "כ", ם: "מ", ן: "נ", ף: "פ", ץ: "צ" };
export const fold = text => text.replace(/[ךםןףץ]/g, c => FINAL[c]);
export const isName = word => /^[ובלכמשה]*יהוה$/.test(word);
const START = [[0,1,1],[0,6,9],[0,12,1],[0,18,1],[0,23,1],[0,25,19],[0,28,10],[0,32,4],[0,37,1],[0,41,1],[0,44,18],[0,47,28],[1,1,1],[1,6,2],[1,10,1],[1,13,17],[1,18,1],[1,21,1],[1,25,1],[1,27,20],[1,30,11],[1,35,1],[1,38,21],[2,1,1],[2,6,1],[2,9,1],[2,12,1],[2,14,1],[2,16,1],[2,19,1],[2,21,1],[2,25,1],[2,26,3],[3,1,1],[3,4,21],[3,8,1],[3,13,1],[3,16,1],[3,19,1],[3,22,2],[3,25,10],[3,30,2],[3,33,1],[4,1,1],[4,3,23],[4,7,12],[4,11,26],[4,16,18],[4,21,10],[4,26,1],[4,29,9],[4,31,1],[4,32,1],[4,33,1]];

// Thirteen words that the display text prints in two pieces (the double cantillation of the Decalogue and Genesis 35:22). Letters are untouched.
const DECALOGUE = [["עבד", "ים", 0], ["יהי", "ה", 1], ["פנ", "י", 1], ["מת", "חת", 2], ["תרצ", "ח", 11], ["תנא", "ף", 11]];
const JOINED = [[0, 35, 22, "ישרא", "ל"], ...DECALOGUE.map(([a, b, after]) => [1, 20, 2 + after, a, b]), ...DECALOGUE.map(([a, b, after]) => [4, 5, after === 11 ? 17 : 6 + after, a, b])];
function joinPieces(verses, refs) {
  for (const [book, chapter, verse, head, tail] of JOINED) {
    const words = verses[refs.findIndex(ref => ref[0] === book && ref[1] === chapter && ref[2] === verse)], at = words.findIndex((word, i) => word === head && words[i + 1] === tail);
    if (at < 0) throw new Error(`ahavat_census_joined ${book} ${chapter}:${verse} ${head}`);
    words.splice(at, 2, head + tail);
  }
  return verses;
}

// Smallest number of dropped display words that makes the verses spell the clean stream exactly.
export function alignedVerses() {
  const stream = data("tk-letters.txt").trim(), shown = data("tk-vtext.txt").split("\n").slice(0, TORAH_VERSES);
  let front = new Map([[0, { cost: 0, prev: null, words: [] }]]);
  const layers = [front];
  for (const verse of shown) {
    const words = verse.split(/\s+/).filter(Boolean), folded = words.map(fold), next = new Map();
    for (const [at, node] of front) {
      let states = new Map([[at, { cost: node.cost, link: null }]]);
      words.forEach((word, index) => {
        const after = new Map();
        for (const [position, state] of states) {
          const put = (to, cost, kept) => { const old = after.get(to); if (!old || old.cost > cost) after.set(to, { cost, link: { kept, back: state.link } }); };
          if (stream.startsWith(folded[index], position)) put(position + folded[index].length, state.cost, index);
          if (state.cost - node.cost < 16) put(position, state.cost + (/^[פס]$/.test(word) && index === words.length - 1 ? .1 : 1), -1);
        }
        states = after;
      });
      for (const [to, state] of states) {
        const old = next.get(to);
        if (old && old.cost <= state.cost) continue;
        const kept = [];
        for (let link = state.link; link; link = link.back) if (link.kept >= 0) kept.unshift(words[link.kept]);
        next.set(to, { cost: state.cost, prev: at, words: kept });
      }
    }
    if (!next.size) throw new Error("ahavat_census_alignment");
    const least = Math.min(...[...next.values()].map(node => node.cost));
    front = new Map([...next].filter(([, node]) => node.cost < least + 17));
    layers.push(front);
  }
  const verses = [];
  for (let at = TORAH_LETTERS, index = shown.length; index > 0; index--) {
    const node = layers[index].get(at);
    if (!node) throw new Error("ahavat_census_end");
    verses.unshift(node.words); at = node.prev;
  }
  if (fold(verses.flat().join("")) !== stream.slice(0, TORAH_LETTERS)) throw new Error("ahavat_census_stream");
  return verses;
}

export function buildCensus() {
  const verses = alignedVerses(), refs = [];
  data("tk-vchap.txt").trim().split("|").slice(0, 5).forEach((book, b) => book.split(",").forEach((n, c) => { for (let v = 1; v <= Number(n); v++) refs.push([b, c + 1, v]); }));
  if (refs.length !== TORAH_VERSES) throw new Error("ahavat_census_refs");
  joinPieces(verses, refs);
  const niqqud = data("niqqud-compact.txt").split("|"), forms = AHAVAT_LETTER_FORMS.map(form => form.form);
  const from = START.map(start => refs.findIndex(ref => ref.join() === start.join()));
  const rows = (source, index) => source.flatMap(book => book.rows)[index];
  const alef = AHAVAT_LETTER_READINGS["א"].flatMap(book => book.rows), names = AHAVAT_DS01_BOOKS.flatMap(book => book.rows);
  const again = new Map([...AHAVAT_SECOND_LETTER_CELLS, ...AHAVAT_SECOND_PARASHA_CELLS].map(([row, parasha, , value]) => [`${row}|${parasha}`, value]));
  const reading = (source, row, index) => again.get(`${row}|${alef[index].parasha}`) ?? rows(source, index).count;
  let at = 0;
  const sins = []; // one bit for every ש of the Torah, in order: 1 when it is read as שׂ
  const parashot = from.map((first, index) => {
    const last = (from[index + 1] ?? TORAH_VERSES) - 1, count = Object.fromEntries(forms.map(form => [form, 0]));
    let words = 0, letters = 0, name = 0;
    for (let verse = first; verse <= last; verse++) for (const word of verses[verse]) {
      words++; if (isName(word)) name++;
      for (const letter of word) { const form = letter === "ש" ? shin(word, niqqud[at] || "") : letter; if (letter === "ש") sins.push(form === "שׂ"); count[form]++; letters++; at++; }
    }
    return { name: alef[index].parasha, book: refs[first][0], from: first, names: name, words, letters, counts: forms.map(form => count[form]),
      author: { names: names[index][1], words: reading(AHAVAT_PARASHA_COUNT_READINGS.words, "words", index), letters: reading(AHAVAT_PARASHA_COUNT_READINGS.letters, "letters", index),
        counts: forms.map(form => reading(AHAVAT_LETTER_READINGS[form], form, index)) } };
  });
  const chapters = [];
  refs.forEach(([b, c]) => { (chapters[b] ??= [])[c - 1] = (chapters[b][c - 1] || 0) + 1; });
  const second = new Map(AHAVAT_SECOND_LETTER_TOTALS.map(([form, book, , value]) => [`${form}|${book}`, value]));
  const totals = forms.map(form => AHAVAT_LETTER_READINGS[form].map((book, b) => second.get(`${form}|${b}`) ?? book.cumulative));
  judge(parashot, forms, totals);
  const bytes = new Uint8Array(Math.ceil(sins.length / 8)); sins.forEach((sin, i) => { if (sin) bytes[i >> 3] |= 1 << (i & 7); });
  return { text: verses.map(words => words.map(encodeWord).join(" ")).join("\n"), census: { version: 1, source: "tools/els/data", forms, chapters, totals, sins: Buffer.from(bytes).toString("base64"), parashot } };
}

// The author's own running totals decide what a differing cell means. They were summed from his counts, so inside each letter and book
// they accept either the printed cell ("m", his count really differs from this text) or the count of the text ("d", the compositor set a
// wrong numeral). A cell that no single choice settles stays "?". "=" is an equal cell. Nothing is corrected; both numbers stay side by side.
function judge(parashot, forms, totals) {
  for (const p of parashot) p.author.verdict = forms.map((_, f) => (p.author.counts[f] === p.counts[f] ? "=" : "?"));
  forms.forEach((_, f) => {
    let known = 0;
    for (let book = 0; book < 5; book++) {
      const open = parashot.filter(p => p.book === book && p.author.verdict[f] === "?"), text = parashot.reduce((sum, p) => sum + (p.book <= book ? p.counts[f] : 0), 0);
      const wanted = totals[f][book] - text - known, fits = [];
      for (let mask = 0; mask < 1 << open.length; mask++) if (open.reduce((sum, p, i) => sum + (mask >> i & 1 ? p.author.counts[f] - p.counts[f] : 0), 0) === wanted) fits.push(mask);
      if (fits.length === 1) open.forEach((p, i) => { p.author.verdict[f] = fits[0] >> i & 1 ? "m" : "d"; });
      if (fits.length) known += wanted;
    }
  });
  // What the letter totals leave open, the separate per-parasha totals of pp.41–42 may still settle.
  for (const p of parashot) {
    const off = f => p.author.counts[f] - p.counts[f], open = forms.map((_, f) => f).filter(f => p.author.verdict[f] === "?"), fits = [];
    const wanted = p.author.letters - p.letters - forms.reduce((sum, _, f) => sum + (p.author.verdict[f] === "m" ? off(f) : 0), 0);
    for (let mask = 0; open.length && mask < 1 << open.length; mask++) if (open.reduce((sum, f, i) => sum + (mask >> i & 1 ? off(f) : 0), 0) === wanted) fits.push(mask);
    if (fits.length === 1) open.forEach((f, i) => { p.author.verdict[f] = fits[0] >> i & 1 ? "m" : "d"; });
    p.author.verdict = p.author.verdict.join("");
  }
}

// The niqqud layer leaves 144 of the shins of the Torah without a dot. Ordinary words take their known reading; the silent second shin of
// יששכר is kept as שׁ here, and the author's own rule (he counts it as שׂ) is applied by the reader's explicit choice, never silently.
const SIN_WORDS = /^(עשרים|ועשרים|עשירי|ישראל|בשרו|נשיא|שכר|ויישם)$/;
function shin(word, marks) {
  if (marks.includes("\u05c2")) return "שׂ";
  if (marks.includes("\u05c1")) return "שׁ";
  return SIN_WORDS.test(word) ? "שׂ" : "שׁ";
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { text, census } = buildCensus();
  writeFileSync(new URL("../public/book-data/ahavat-torah.torah-words.txt", import.meta.url), text);
  writeFileSync(new URL("../public/book-data/ahavat-torah.census.json", import.meta.url), `${JSON.stringify(census)}\n`);
  console.log(text.length, census.parashot.reduce((sum, p) => sum + p.names, 0), census.parashot.reduce((sum, p) => sum + p.letters, 0));
}
