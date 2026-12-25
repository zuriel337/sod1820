// The author's ways of research, opened so that they run on any word and any text. One library for the laboratory of the Hall, Raziel, the journeys, the number
// page and the world; private until the owner approves (no entry of the product imports it). Not a second engine: counting is the
// reading room's own (torahRoom2029.js), doubled words are the book's own check (scribeModel2029.js) and word values are the site's (lib/gematria).
// Every method returns its result together with its control: what the same question gives where nobody was looking for anything.
import { ALPHABET, countWord, number, reference } from "../../../components/books2029/royal/torahRoom2029.js";
import { runCheck, wordsOf } from "../../../components/books2029/royal/scribeModel2029.js";
import { calcGem } from "../../gematriaCore.js";

export const VERSION = "2";
export const fmt = number;
const FINAL = { ך: "כ", ם: "מ", ן: "נ", ף: "פ", ץ: "צ" }, LETTERS = [..."אבגדהוזחטיכלמנסעפצקרשת"];
export const fold = text => text.replace(/[ךםןףץ]/g, c => FINAL[c]);
const NUM = ["", "א", "ב", "ג", "ד", "ה", "ו", "ז", "ח", "ט"], TEN = ["", "י", "כ", "ל", "מ", "נ", "ס", "ע", "פ", "צ"];
export const numeral = n => (n >= 100 ? "ק" : "") + (n % 100 === 15 ? "טו" : n % 100 === 16 ? "טז" : TEN[Math.floor(n % 100 / 10)] + NUM[n % 10]);

// A text has the same shape as the reading room of the Torah: verses of words, and the units (portions, chapters, pages) they stand in.
export function openText({ id, title, unit, units, verses, label, note = "" }) {
  const starts = new Int32Array(verses.length + 1), parashaOf = new Uint16Array(verses.length), parts = [], refs = [];
  let u = 0;
  verses.forEach((words, v) => { while (u + 1 < units.length && units[u + 1].from <= v) u++; parashaOf[v] = u; refs.push([0, u + 1, v - units[u].from + 1]); const line = words.join(""); parts.push(line); starts[v + 1] = starts[v] + line.length; });
  return { id, title, unit, note, verses, refs, starts, parashaOf, letters: parts.join(""), parashot: units.map(x => ({ ...x, book: 0 })), at: label };
}
export const torahText = room => ({ ...room, id: "torah", title: "התורה", unit: "פרשה", note: "טקסט התורה של האתר", at: verse => reference(room, verse) });
export const decode = line => line.split(" ").map(word => [...word].map(c => ALPHABET[c.charCodeAt(0) - 97]).join(""));
export function packText(pack) {
  const verses = pack.text.split("\n").map(decode);
  if (pack.units) { const units = pack.units.map(([name, from]) => ({ name, from })); const t = openText({ id: pack.title, title: pack.title, unit: "עמוד", units, verses, note: "קריאת מכונה, לא הוגהה", label: v => t.parashot[t.parashaOf[v]].name }); return t; }
  let from = 0; const units = pack.chapters.map((n, c) => { const x = { name: `פרק ${numeral(c + 1)}`, from }; from += n; return x; });
  const t = openText({ id: pack.title, title: pack.title, unit: "פרק", units, verses, note: pack.note || "הנוסח הקנוני של האתר", label: v => `${pack.title} ${numeral(t.parashaOf[v] + 1)}, ${numeral(v - units[t.parashaOf[v]].from + 1)}` });
  return t;
}
// The reader's own text: every line is a verse; there is one unit.
export function ownText(value) {
  const units = [], verses = []; for (const part of String(value || "").split(/\n\s*\n/)) { const from = verses.length; verses.push(...lines(part)); if (verses.length > from) units.push({ name: `קטע ${units.length + 1}`, from }); }
  return !verses.length ? null : openText({ id: "own", title: "הטקסט שלך", unit: "קטע", units, verses, note: "הוקלד במעבדה", label: v => `שורה ${v + 1}` });
}
const lines = value => value.split(/[\n.:]/).map(l => l.replace(/[֑-ׇ]/g, "").replace(/־/g, " ").replace(/["״'׳]/g, "").replace(/[^א-ת]+/g, " ").trim().split(" ").filter(Boolean)).filter(l => l.length);

// A scope is a stretch of verses: the whole text, one book of the Torah (b0–b4), or one unit (p0…).
const BOOK = ["בראשית", "שמות", "ויקרא", "במדבר", "דברים"];
const endOf = (text, p) => (p + 1 < text.parashot.length ? text.parashot[p + 1].from : text.verses.length) - 1;
export function scopeOf(text, id = "torah") {
  const [kind, n] = [String(id)[0], Number(String(id).slice(1))], range = /^v(\d+)-(\d+)$/.exec(id);
  if (range && Number(range[1]) <= Number(range[2]) && Number(range[2]) < text.verses.length) return verses(text, Number(range[1]), Number(range[2]));
  if (kind === "b" && text.id !== undefined ? text.id === "torah" && n >= 0 && n < 5 : kind === "b" && n >= 0 && n < 5) {
    const list = text.parashot.map((p, i) => [p, i]).filter(([p]) => p.book === n), first = list[0][1], last = list.at(-1)[1];
    return { id, title: `חומש ${BOOK[n]}`, from: text.parashot[first].from, to: endOf(text, last) };
  }
  if (kind === "p" && text.parashot[n]) return { id, title: text.unit === undefined || text.unit === "פרשה" ? `פרשת ${text.parashot[n].name}` : `${text.title}, ${text.parashot[n].name}`, from: text.parashot[n].from, to: endOf(text, n) };
  return { id: "torah", title: text.id === undefined || text.id === "torah" ? "כל התורה" : text.title, from: 0, to: text.verses.length - 1 };
}
export const verses = (text, from, to) => ({ id: `v${from}-${to}`, title: from === to ? text.at(from) : `${text.at(from)} עד ${text.at(to)}`, from, to });
// "במדבר לג, א–מט", "כג", "א ג – ב טז": a passage as people write it, in the text that is open.
const valueOf = s => { const v = calcGem(s); return v > 0 && v < 200 ? v : 0; };
export function passage(text, written) {
  if (text.books) return inBooks(text, written);
  const [left, right] = String(written || "").replace(/["״'׳]/g, "").split(/\s*(?:[-–—־]|\sעד\s)\s*/), torah = !text.unit || text.unit === "פרשה", words = s => (s || "").split(/[\s,:]+/).filter(Boolean);
  let a = words(left), b = words(right), book = 0;
  if (torah) { book = BOOK.indexOf(a[0]); if (book < 0) return null; a = a.slice(1); if (BOOK.includes(b[0])) b = b.slice(1); } else { const own = text.title.split(" "); if (own.every((w, i) => a[i] === w)) a = a.slice(own.length); if (a[0] === "פרק") a = a.slice(1); }
  const [c, v] = a.map(valueOf), end = b.map(valueOf); if (!c) return null;
  const c2 = end.length > 1 ? end[0] : c, v2 = end.length > 1 ? end[1] : end[0], find = (ch, vs) => text.refs.findIndex(r => r[0] === book && r[1] === ch && r[2] === vs), last = ch => text.refs.findLastIndex(r => r[0] === book && r[1] === ch);
  const from = find(c, v || 1), to = v2 ? find(c2, v2) : v ? from : last(c); return from >= 0 && to >= from ? verses(text, from, to) : null;
}
// The same in the joined Tanakh: the book is named first, and a passage without a book, or of a book that is not there, is no passage.
function inBooks(text, written) {
  const [left, right] = String(written || "").replace(/["״'׳]/g, "").trim().split(/\s*(?:[-–—־]|\sעד\s)\s*/), book = [...text.books].sort((x, y) => y.title.length - x.title.length).find(b => left === b.title || left.startsWith(`${b.title} `)); if (!book) return null;
  const nums = part => (part || "").replace(new RegExp(`^${book.title}(?= |$)`), "").split(/[\s,:]+/).filter(x => x && x !== "פרק").map(valueOf), a = nums(left), b = nums(right), start = text.books.indexOf(book), limit = text.books[start + 1]?.from ?? text.verses.length, first = text.parashot.findIndex(u => u.from === book.from), chapters = text.parashot.slice(first).filter(u => u.from < limit);
  if (!a.length) return right ? null : verses(text, book.from, limit - 1);
  const [c, v] = a, c2 = b.length > 1 ? b[0] : v || !b.length ? c : b[0], v2 = b.length > 1 ? b[1] : v ? b[0] : undefined, edge = k => (chapters[k]?.from ?? limit) - 1, spot = (ch, vs) => (chapters[ch - 1] && vs >= 1 && chapters[ch - 1].from + vs - 1 <= edge(ch) ? chapters[ch - 1].from + vs - 1 : -1);
  const from = c ? spot(c, v || 1) : -1, to = v2 ? spot(c2, v2) : v && !b.length ? from : c2 && chapters[c2 - 1] ? edge(c2) : -1; return from >= 0 && to >= from ? verses(text, from, to) : null;
}
/** The piece an address names: a piece of the text by its id, or "v:" and a passage as it is written. */
export const scopeFrom = (text, s = "torah") => (String(s).startsWith("v:") ? passage(text, s.slice(2)) || scopeOf(text) : scopeOf(text, s));
export const lettersIn = (text, scope) => text.starts[scope.to + 1] - text.starts[scope.from];
export const wordsIn = (text, scope) => { let n = 0; for (let v = scope.from; v <= scope.to; v++) n += text.verses[v].length; return n; };
const startOf = (text, hit) => { let at = text.starts[hit.verse]; for (let i = 0; i < hit.index; i++) at += text.verses[hit.verse][i].length; return at; };
const keyOf = hit => `${hit.verse}.${hit.index}`;
const seeded = seed => () => ((seed = (seed * 48271) % 2147483647) / 2147483647);
const middle = list => list[list.length >> 1];
const kept = new WeakMap(), once = (text, key, make) => { if (!kept.has(text)) kept.set(text, new Map()); const m = kept.get(text); if (!m.has(key)) m.set(key, make()); return m.get(key); };
// Every written form of a scope with the letters it starts at.
const formsOf = (text, scope) => once(text, `forms ${scope.from} ${scope.to}`, () => { const map = new Map(); for (let v = scope.from; v <= scope.to; v++) { let at = text.starts[v]; for (const w of text.verses[v]) { const list = map.get(w); if (list) list.push(at); else map.set(w, [at]); at += w.length; } } return map; });

// 1. Sieve (pp.69–70): cast a wide net, then remove by name what is not counted. What was removed is part of the result.
// Control: how many different totals can be reached only by choosing which written forms to leave out.
export function sieve(text, word, rule, scope, removed = []) {
  const found = countWord(text, word, rule);
  if (!found) return null;
  const hits = found.hits.filter(h => h.verse >= scope.from && h.verse <= scope.to), out = new Set(removed), forms = new Map();
  for (const h of hits) { const w = text.verses[h.verse][h.index]; forms.set(w, (forms.get(w) || 0) + 1); }
  const left = hits.filter(h => !out.has(keyOf(h)) && !out.has(`~${text.verses[h.verse][h.index]}`));
  return { word: found.wanted, hits, kept: left, total: left.length, net: hits.length, forms: [...forms].sort((a, b) => b[1] - a[1]), keyOf };
}
export function freedom(forms) {
  const net = forms.reduce((s, [, n]) => s + n, 0), can = new Uint8Array(net + 1); can[0] = 1;
  for (const [, n] of forms) for (let t = net; t >= n; t--) if (can[t - n]) can[t] = 1;
  return { totals: can.reduce((a, b) => a + b, 0) - 1, of: net };
}

// 2. Silence (p.6): the longest stretch of letters between two occurrences.
// Control one: as many occurrences thrown at random. Control two: the other words of this text that are about as common.
export function silence(text, word, rule, scope, removed = [], trials = 200) {
  const found = sieve(text, word, rule, scope, removed);
  if (!found || found.total < 2) return null;
  // The stretch begins where the word that was found ends, with its own prefixes: "המאור" is five letters and not three.
  const starts = found.kept.map(h => startOf(text, h)), lengths = found.kept.map(h => text.verses[h.verse][h.index].length);
  let best = { letters: -1, i: 0 };
  for (let i = 1; i < starts.length; i++) { const gap = starts[i] - starts[i - 1] - lengths[i - 1]; if (gap > best.letters) best = { letters: gap, i }; }
  const size = lettersIn(text, scope), random = seeded(1820), longest = [];
  for (let t = 0; t < trials; t++) {
    const at = Array.from({ length: starts.length }, () => Math.floor(random() * size)).sort((a, b) => a - b);
    let top = 0; for (let i = 1; i < at.length; i++) top = Math.max(top, at[i] - at[i - 1]);
    longest.push(top);
  }
  longest.sort((a, b) => a - b);
  return { total: found.total, letters: best.letters, from: found.kept[best.i - 1].verse, to: found.kept[best.i].verse, usual: middle(longest), top: longest.at(-1), trials, starts, size };
}
export function peers(text, scope, total, letters, skip) {
  const share = letters * total / lettersIn(text, scope), like = [];
  for (const [w, at] of formsOf(text, scope)) {
    if (w === skip || w.length < 2 || at.length < total * .6 || at.length > total * 1.7) continue;
    let top = 0; for (let i = 1; i < at.length; i++) top = Math.max(top, at[i] - at[i - 1] - w.length);
    like.push([w, top * at.length / lettersIn(text, scope)]);
  }
  return { words: like.length, longer: like.filter(([, s]) => s >= share).length };
}

// Words gather by subject, so most common words are silent for longer than a random spread. This is that share, over every common word of a text.
export function silenceBase(text, least = 30, trials = 60) {
  return once(text, `silences ${least}`, () => {
    const all = scopeOf(text), size = text.letters.length, rows = [], random = seeded(1820), tops = new Map();
    const usual = n => { const key = n < 60 ? n : Math.round(n / 10) * 10; if (!tops.has(key)) { const longest = []; for (let t = 0; t < trials; t++) { const at = Array.from({ length: key }, () => random() * size).sort((a, b) => a - b); let top = 0; for (let i = 1; i < key; i++) top = Math.max(top, at[i] - at[i - 1]); longest.push(top); } longest.sort((a, b) => a - b); tops.set(key, { usual: middle(longest), top: longest.at(-1) }); } return tops.get(key); };
    for (const [word, at] of formsOf(text, all)) { if (word.length < 2 || at.length < least) continue; let top = 0; for (let i = 1; i < at.length; i++) top = Math.max(top, at[i] - at[i - 1] - word.length); const u = usual(at.length); rows.push({ word, n: at.length, letters: top, times: top / u.usual, beyond: top > u.top }); }
    rows.sort((a, b) => b.times - a.times); return { words: rows.length, beyond: rows.filter(r => r.beyond).length, rows };
  });
}

// 3. Centre (p.71): the middle of a stretch by a chosen unit. Doubled words are the book's own check, with or without its two exclusions.
export const AUTHOR_LEAVE = Object.freeze([[0, 12, 1, "לך"], [1, 15, 25, "שם"]]);
export function centre(text, unit, scope, authorRule = true) {
  const { list, verseOf, first } = wordsOf(text), from = first[scope.from], to = first[scope.to + 1] - 1;
  let items = [];
  if (unit === "verses") for (let v = scope.from; v <= scope.to; v++) items.push({ verse: v, text: `${text.verses[v].slice(0, 4).join(" ")}…` });
  else if (unit === "words") for (let i = from; i <= to; i++) items.push({ verse: verseOf[i], text: list[i] });
  else if (unit === "letters") for (let i = from; i <= to; i++) for (const c of list[i]) items.push({ verse: verseOf[i], text: c, within: list[i] });
  else if (text.id === undefined || text.id === "torah") items = runCheck(text, { list: "doubles", leave: authorRule ? AUTHOR_LEAVE : [] }).marks.filter(i => i >= from && i <= to).map(i => ({ verse: verseOf[i], text: `${list[i]} ${list[i]}` }));
  else for (let i = from; i < to; i++) if (list[i] === list[i + 1]) items.push({ verse: verseOf[i], text: `${list[i]} ${list[i]}` });
  if (!items.length) return null;
  const total = items.length, middles = total % 2 ? [(total - 1) / 2] : [total / 2 - 1, total / 2];
  return { total, middles: middles.map(i => ({ order: i + 1, ...items[i] })), first: items[0], last: items[total - 1] };
}

// 4. The n-th (pp.16, 49, 71, 87): a number is an address. Which verse, which word, which occurrence stands there.
// Control: how often a verse whose number is the value of a word holds that very word, against the same verses in another order.
export function nth(text, what, n, scope = scopeOf(text), word = "יהוה", rule = "prefixed") {
  if (!(n >= 1)) return null;
  const { list, verseOf, first } = wordsOf(text), from = first[scope.from];
  if (what === "verses") return { total: scope.to - scope.from + 1, ...(scope.from + n - 1 <= scope.to && { verse: scope.from + n - 1, index: -1 }) };
  if (what === "words") { const i = from + n - 1, total = wordsIn(text, scope); return { total, ...(n <= total && { verse: verseOf[i], index: i - first[verseOf[i]], text: list[i] }) }; }
  const found = sieve(text, word, rule, scope), hit = found?.kept[n - 1];
  return found && { total: found.total, ...(hit && { verse: hit.verse, index: hit.index, text: text.verses[hit.verse][hit.index] }) };
}
export function numberInVerse(text, trials = 200) {
  return once(text, `numbers ${trials}`, () => {
    const n = text.verses.length, sets = text.verses.map(w => new Set(w.map(calcGem))), hits = []; let expected = 0;
    sets.forEach((s, v) => { if (s.has(v + 1)) hits.push(v); });
    const order = Array.from({ length: n }, (_, i) => i), random = seeded(913), totals = [];
    for (let t = 0; t < trials; t++) { for (let i = n - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; } let k = 0; for (let v = 0; v < n; v++) if (sets[order[v]].has(v + 1)) k++; totals.push(k); expected += k; }
    return { hits, expected: expected / trials, atLeast: totals.filter(k => k >= hits.length).length / trials, trials };
  });
}

// 5. End to end (pp.49–63, 81, 87): the count between two places, and a word of the passage that has the same value.
// Control: the same question asked of every stretch of the same number of verses in the text.
export function span(text, scope) {
  const words = wordsIn(text, scope), letters = lettersIn(text, scope), same = new Map(), sum = { verses: scope.to - scope.from + 1, words, letters };
  let names = 0;
  for (let v = scope.from; v <= scope.to; v++) for (const w of text.verses[v]) { if (/^[ובלכמשה]*יהוה$/.test(w)) names++; const value = calcGem(w); for (const [k, n] of Object.entries(sum)) if (value === n && n > 1) same.set(`${k} ${w}`, [k, w, n]); }
  return { ...sum, names, same: [...same.values()] };
}
export function spanControl(text, size) {
  return once(text, `span ${size}`, () => {
    const values = text.verses.map(w => w.map(calcGem)), n = text.verses.length - size + 1, in_ = new Map(); let words = 0, hits = 0;
    const add = (v, by) => { words += by * values[v].length; for (const x of values[v]) in_.set(x, (in_.get(x) || 0) + by); };
    for (let v = 0; v < size && v < text.verses.length; v++) add(v, 1);
    for (let v = 0; v < n; v++) { if (in_.get(words) > 0) hits++; if (v + size < text.verses.length) { add(v, -1); add(v + size, 1); } }
    return { stretches: Math.max(0, n), hits };
  });
}

// 6. Absence (p.82): what a stretch does not hold. Control: every other stretch of the same length in the text.
export function absence(text, scope) {
  const all = fold(text.letters), part = all.slice(text.starts[scope.from], text.starts[scope.to + 1]), total = part.length;
  const rows = LETTERS.map(letter => { let n = 0, whole = 0; for (const c of part) if (c === letter) n++; for (const c of all) if (c === letter) whole++; return { letter, n, usual: whole * total / all.length }; });
  return { letters: total, rows, missing: rows.filter(r => !r.n).map(r => ({ ...r, ...without(text, r.letter, total) })) };
}
export function without(text, letter, size) {
  const all = fold(text.letters), holes = []; let last = -1;
  for (let i = all.indexOf(letter); ; i = all.indexOf(letter, i + 1)) { const end = i < 0 ? all.length : i; if (end - last > 1) holes.push([last + 1, end - last - 1]); if (i < 0) break; last = i; }
  const longest = holes.reduce((a, b) => (b[1] > a[1] ? b : a), [0, 0]);
  return { share: holes.reduce((s, [, n]) => s + Math.max(0, n - size + 1), 0) / Math.max(1, all.length - size + 1), longest: longest[1], longestAt: verseOfLetter(text, longest[0]) };
}
export function verseOfLetter(text, at) { let low = 0, high = text.verses.length - 1; while (low < high) { const mid = (low + high + 1) >> 1; if (text.starts[mid] <= at) low = mid; else high = mid - 1; } return low; }

// 7. The odd one out (pp.69, 72, 74, 82): in a list that repeats a formula, which item says it differently.
// The items are verses, or the pieces that open with given words. Control: how many items must share a word before its absence says anything.
/** How far an item goes, as the address writes it. */
export const REACH = { 1: "verse", 2: "next" };
export function formula(text, scope, opener = "", share = .6, reach = "") {
  const open = String(opener || "").replace(/[^א-ת ]/g, " ").trim().split(/\s+/).filter(Boolean), items = [];
  // A fixed expression, and where it breaks: an item is one occurrence of the opening words, to the end of its verse ("verse") or with the one word after it ("next").
  if (reach && open.length) for (let v = scope.from; v <= scope.to; v++) text.verses[v].forEach((_, i, words) => { if (open.every((o, k) => words[i + k] === o)) items.push({ from: v, to: v, words: words.slice(i, reach === "next" ? i + open.length + 1 : undefined), rest: words.slice(i + open.length, i + open.length + 4) }); });
  else for (let v = scope.from; v <= scope.to; v++) {
    const words = text.verses[v], starts = !open.length || words.some((_, i) => open.every((o, k) => words[i + k] === o));
    if (starts) items.push({ from: v, to: v, words: [...words] }); else if (items.length) { items.at(-1).to = v; items.at(-1).words.push(...words); }
  }
  if (items.length < 3) return { items, words: [] };
  const count = new Map();
  items.forEach((it, i) => { const seen = new Set(), n = new Map(); for (const w of it.words) { const k = (n.get(w) || 0) + 1; n.set(w, k); if (k === 1 && !seen.has(w)) { seen.add(w); if (!count.has(w)) count.set(w, []); count.get(w).push(i); } } });
  const words = [...count].filter(([, at]) => at.length >= Math.max(3, share * items.length)).map(([word, at]) => ({ word, in: at.length, not: items.map((_, i) => i).filter(i => !at.includes(i)) })).sort((a, b) => b.in - a.in);
  return { items, words };
}

// Control: as many pieces of the same sizes, taken anywhere else in the text. A list with a formula shares far more words than they do.
export function formulaControl(text, items, scope, trials = 60, share = .6) {
  const { list, first } = wordsOf(text), random = seeded(82), from = first[scope.from], to = first[scope.to + 1], totals = [];
  if (list.length - (to - from) < 400) return null;
  for (let t = 0; t < trials; t++) { const count = new Map(); for (const it of items) { let at = 0; for (let k = 0; k < 20; k++) { at = Math.floor(random() * (list.length - it.words.length)); if (at + it.words.length <= from || at >= to) break; } for (const w of new Set(list.slice(at, at + it.words.length))) count.set(w, (count.get(w) || 0) + 1); } totals.push([...count.values()].filter(n => n >= Math.max(3, share * items.length)).length); }
  totals.sort((a, b) => a - b); return { usual: middle(totals), top: totals.at(-1), trials };
}

// 8. Two versions (p.66): the same passage in two places, word against word.
export function compare(textA, scopeA, textB, scopeB) {
  const flat = (t, s) => { const list = []; for (let v = s.from; v <= s.to; v++) for (const w of t.verses[v]) list.push(w); return list; }, a = flat(textA, scopeA), b = flat(textB, scopeB);
  const bare = w => fold(w).replace(/[וי]/g, ""), like = (x, y) => (x === y ? 3 : bare(x) === bare(y) && bare(x) ? 2 : 0), L = Array.from({ length: a.length + 1 }, () => new Uint32Array(b.length + 1));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) { const s = like(a[i], b[j]); L[i][j] = Math.max(L[i + 1][j], L[i][j + 1], s && L[i + 1][j + 1] + s); }
  const parts = []; let i = 0, j = 0;
  const put = (kind, x, y) => { const last = parts.at(-1); if (last?.kind === kind && kind !== "spelling") { if (x) last.a.push(x); if (y) last.b.push(y); } else parts.push({ kind, a: x ? [x] : [], b: y ? [y] : [] }); };
  while (i < a.length || j < b.length) {
    const s = i < a.length && j < b.length ? like(a[i], b[j]) : 0;
    if (s && L[i][j] === L[i + 1][j + 1] + s) { put(s === 3 ? "same" : "spelling", a[i], b[j]); i++; j++; } else if (j >= b.length || (i < a.length && L[i][j] === L[i + 1][j])) put("differ", a[i++], ""); else put("differ", "", b[j++]);
  }
  const same = parts.filter(p => p.kind === "same").reduce((n, p) => n + p.a.length, 0), spelling = parts.filter(p => p.kind === "spelling").length;
  return { a: a.length, b: b.length, same, spelling, differ: parts.filter(p => p.kind === "differ").length, parts, share: 2 * (same + spelling) / (a.length + b.length) };
}
export function compareControl(text, words, trials = 40) {
  const random = seeded(66), shares = [], long = text.verses.length;
  const grab = () => { const from = Math.floor(random() * long * .9); let to = from, n = 0; while (to < long - 1 && (n += text.verses[to].length) < words) to++; return { from, to }; };
  for (let t = 0; t < trials; t++) { const a = grab(); let b = grab(); for (let k = 0; k < 9 && b.from <= a.to && a.from <= b.to; k++) b = grab(); if (b.from > a.to || a.from > b.to) shares.push(compare(text, a, text, b).share); }
  shares.sort((a, b) => a - b); return { usual: middle(shares), top: shares.at(-1), trials: shares.length };
}

// 9. Equal steps (p.75): the same number of words between one occurrence and the next, again and again.
// Control: the same distances in a shuffled order.
export function steps(text, word, rule, scope, trials = 300, removed = []) {
  const found = sieve(text, word, rule, scope, removed), { first } = wordsOf(text);
  if (!found || found.total < 3) return null;
  const at = found.kept.map(h => first[h.verse] + h.index), gaps = at.slice(1).map((x, i) => x - at[i] - 1);
  const runs = list => { let best = { n: 0 }, from = 0; for (let i = 1; i <= list.length; i++) if (list[i] !== list[from]) { if (i - from > best.n) best = { n: i - from, from, gap: list[from] }; from = i; } return best; };
  const best = runs(gaps), random = seeded(75), order = [...gaps]; let as = 0;
  for (let t = 0; t < trials; t++) { for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; } if (runs(order).n >= best.n) as++; }
  return { total: found.total, places: best.n + 1, gap: best.gap, from: found.kept[best.from].verse, to: found.kept[best.from + best.n].verse, hits: found.kept.slice(best.from, best.from + best.n + 1), chance: as / trials, trials };
}

// 10. First and last (pp.47, 90, 99): verses, or whole units, that end with the word they opened with.
// Control: the same openings against shuffled endings.
export function edges(text, unit, scope, trials = 200) {
  const items = [];
  if (unit === "units") text.parashot.forEach((p, i) => { const to = endOf(text, i); if (p.from >= scope.from && to <= scope.to) items.push({ from: p.from, to, name: p.name }); });
  else for (let v = scope.from; v <= scope.to; v++) if (text.verses[v].length > 1) items.push({ from: v, to: v });
  const open = items.map(x => text.verses[x.from][0]), close = items.map(x => text.verses[x.to].at(-1)), hits = items.filter((_, i) => open[i] === close[i]).map(x => ({ ...x, word: text.verses[x.from][0] }));
  const random = seeded(47), order = [...close]; let sum = 0;
  for (let t = 0; t < trials; t++) { for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; } sum += open.filter((w, i) => w === order[i]).length; }
  return { of: items.length, hits, usual: sum / trials, trials };
}

// 11. Column (pp.35–41): where a letter or a word gathers, unit after unit, beside what the length of the unit would give.
export function column(text, word, rule, removed = []) {
  const bare = String(word || "").replace(/[^א-ת]/g, "");
  if (!bare) return null;
  const single = bare.length === 1, scopes = text.parashot.map((_, p) => scopeOf(text, `p${p}`));
  const values = single ? scopes.map(s => { let n = 0; for (let i = text.starts[s.from]; i < text.starts[s.to + 1]; i++) if (text.letters[i] === bare) n++; return n; }) : (() => { const per = scopes.map(() => 0); for (const h of sieve(text, bare, rule, scopeOf(text), removed)?.kept || []) per[text.parashaOf[h.verse]]++; return per; })();
  const total = values.reduce((a, b) => a + b, 0), size = scopes.map(s => (single ? lettersIn(text, s) : wordsIn(text, s))), all = size.reduce((a, b) => a + b, 0), usual = size.map(s => s * total / all);
  const over = values.map((n, p) => (n - usual[p]) / Math.sqrt(Math.max(usual[p], 1e-9)));
  return { word: bare, single, total, values, usual, most: values.indexOf(Math.max(...values)), dense: over.indexOf(Math.max(...over)), over: Math.max(...over), none: values.filter(n => !n).length };
}

// 12. Sum against its parts (pp.8, 13, 18, 35–43): the numbers a passage writes in words, beside the total it states.
const ONE = { אחד: 1, אחת: 1, שנים: 2, שני: 2, שתים: 2, שתי: 2, שלשה: 3, שלש: 3, שלשת: 3, שלושה: 3, שלוש: 3, ארבעה: 4, ארבע: 4, ארבעת: 4, חמשה: 5, חמש: 5, חמשת: 5, חמישה: 5, ששה: 6, שש: 6, ששת: 6, שבעה: 7, שבע: 7, שבעת: 7, שמנה: 8, שמונה: 8, שמנת: 8, תשעה: 9, תשע: 9, תשעת: 9, עשר: 10, עשרה: 10, עשרת: 10, עשרים: 20, שלשים: 30, שלושים: 30, ארבעים: 40, חמשים: 50, חמישים: 50, ששים: 60, שישים: 60, שבעים: 70, שמנים: 80, שמונים: 80, תשעים: 90 };
export function numbersIn(words) {
  const out = []; let thousands = 0, hundreds = 0, small = 0, on = false;
  const close = next => { if (on) out.push({ value: thousands + hundreds + small, of: next }); thousands = hundreds = small = 0; on = false; };
  for (const raw of words) {
    const w = raw in ONE || /^(מאה|מאת|מאתים|מאות|אלף|אלפים|רבוא|רבא|רבבה)$/.test(raw) ? raw : raw.replace(/^ו/, "");
    if (w in ONE) { small += ONE[w]; on = true; } else if (w === "מאה" || w === "מאת") { hundreds += (small || 1) * 100; small = 0; on = true; } else if (w === "מאתים") { hundreds += 200; on = true; } else if (w === "מאות") { hundreds += small * 100; small = 0; on = true; }
    else if (w === "אלף" || (w === "אלפים" && small)) { thousands += (hundreds + small || 1) * 1000; hundreds = small = 0; on = true; } else if (w === "אלפים") { thousands += 2000; on = true; } else if (w === "רבוא" || w === "רבא") { thousands += (small || 1) * 10000; small = 0; on = true; } else close(raw);
  }
  close(""); return out;
}
// An age ("twenty years old and upward") is a number of the passage and not a part of its sum, so it is left out unless it is put back by hand.
export function census(text, scope, total, removed = null) {
  const parts = []; for (let v = scope.from; v <= scope.to; v++) numbersIn(text.verses[v]).forEach((p, i) => parts.push({ key: `${v}.${i}`, verse: v, ...p }));
  const out = new Set(removed || parts.filter(p => p.of === "שנה").map(p => p.key)), sum = parts.reduce((s, p) => s + (out.has(p.key) ? 0 : p.value), 0);
  return { parts, out, sum, total, gap: total - sum };
}

// 13. Voices (pp.25–31): who speaks, by the headings the text itself writes ("ויען איוב ויאמר"); everything else stays with the narrator.
export function voices(text, scope, names) {
  const out = new Map([["הכתוב", { words: 0, turns: 0 }]]), turns = []; let now = "הכתוב";
  const add = (who, n) => { if (!out.has(who)) out.set(who, { words: 0, turns: 0 }); out.get(who).words += n; };
  for (let v = scope.from; v <= scope.to; v++) {
    const w = text.verses[v], i = w.findIndex((x, k) => /^ו?(יען|יסף)$/.test(x) && names[w[k + 1]]);
    if (i >= 0) { const said = w.findIndex((x, k) => k > i && /^ו?יאמר$/.test(x)), who = names[w[i + 1]], end = said < 0 ? w.length : said + 1; add("הכתוב", end); now = who; add(now, w.length - end); out.get(now).turns++; turns.push({ who, verse: v }); }
    else add(now, w.length);
  }
  return { rows: [...out].map(([who, r]) => ({ who, ...r })).sort((a, b) => b.words - a.words), turns, total: wordsIn(text, scope) };
}

// 14. Building (pp.16–24): several stretches, one unit, one sum, held against a target.
// Control: how many selections of units reach the target, beside the twenty numbers on each side of it.
export const BUILD_UNITS = Object.freeze({ letters: "אותיות", words: "תיבות", verses: "פסוקים", names: "שמות ה׳" });
const measure = (text, scope, unit) => (unit === "letters" ? lettersIn(text, scope) : unit === "words" ? wordsIn(text, scope) : unit === "verses" ? scope.to - scope.from + 1 : sieve(text, "יהוה", "prefixed", scope).total);
export function building(text, ids, unit, target = 1820) {
  const parts = ids.map(id => { const scope = scopeOf(text, id); return { id, title: scope.title, value: measure(text, scope, unit) }; }), sum = parts.reduce((s, p) => s + p.value, 0);
  return { parts, sum, of26: sum && sum % 26 === 0 ? sum / 26 : null, is1820: sum === 1820, hit: sum === target, toward: target - sum };
}
export function ways(text, unit, target, beside = 20) {
  const sizes = once(text, `sizes ${unit}`, () => text.parashot.map((_, p) => measure(text, scopeOf(text, `p${p}`), unit))), high = target + beside, can = new Float64Array(high + 1); can[0] = 1;
  for (const size of sizes) if (size > 0) for (let t = high; t >= size; t--) can[t] += can[t - size];
  const near = []; for (let t = Math.max(1, target - beside); t <= high; t++) if (t !== target) near.push(can[t]);
  return { ways: can[target] || 0, usual: near.reduce((x, y) => x + y, 0) / near.length, reached: near.filter(Boolean).length, of: near.length, units: sizes.length };
}

// 15. Layers (p.22): a count divided by a fixed number. An operation on a number, not a method of research; one in `size` divides by chance.
export function layers(text, word, rule, scope, size = 26, removed = []) {
  const found = sieve(text, word, rule, scope, removed);
  if (!found || !(size >= 2)) return null;
  return { total: found.total, size, full: Math.floor(found.total / size), rest: found.total % size };
}

// 16. Vocabulary (p.47): how many different words, and how many are said once. Control: other stretches with as many words.
export function vocabulary(text, scope, trials = 200) {
  const { list, first } = wordsOf(text), from = first[scope.from], n = first[scope.to + 1] - from, kinds = at => { const m = new Map(); for (let i = at; i < at + n; i++) m.set(list[i], (m.get(list[i]) || 0) + 1); return m; };
  const mine = kinds(from), random = seeded(732), others = [];
  if (n < list.length / 2) for (let t = 0; t < trials; t++) others.push(kinds(Math.floor(random() * (list.length - n))).size);
  others.sort((a, b) => a - b); return { words: n, different: mine.size, once: [...mine.values()].filter(x => x === 1).length, usual: others.length ? middle(others) : null, richer: others.length ? others.filter(x => x >= mine.size).length / others.length : null };
}

// The words that occur exactly n times: a number read backwards into the text.
export function wordsOfCount(text, n) { const out = []; for (const [w, at] of formsOf(text, scopeOf(text))) if (at.length === n) out.push(w); return out; }

// One line that says how to get the same result again.
export const trace = (method, text, scope, inputs, result) => `אהבת תורה (hebrewbooks:5635) · ${method} · גרסה ${VERSION} · ${text.title}: ${text.note} · ${scope} · ${inputs} ← ${result}`;
