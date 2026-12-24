// The author's ways of counting, opened so that they run on any word and any stretch of the Torah. A preview study, not a second engine:
// every count comes from the reading room of the book (torahRoom2029.js). In the product these five small functions would join that module.
import { countWord, number, reference } from "../../../src/components/books2029/royal/torahRoom2029.js";
import { runCheck, wordsOf } from "../../../src/components/books2029/royal/scribeModel2029.js";

export const VERSION = "1";
// A scope is a stretch of verses: the whole Torah, one of the five books, or one parasha.
export function scopeOf(room, id = "torah") {
  const all = { id: "torah", title: "כל התורה", from: 0, to: room.verses.length - 1 };
  const [kind, n] = [id[0], Number(id.slice(1))];
  if (kind === "b" && n >= 0 && n < 5) {
    const list = room.parashot.map((p, i) => [p, i]).filter(([p]) => p.book === n);
    const first = list[0][1], last = list.at(-1)[1];
    return { id, title: `חומש ${["בראשית", "שמות", "ויקרא", "במדבר", "דברים"][n]}`, from: room.parashot[first].from, to: endOf(room, last) };
  }
  if (kind === "p" && room.parashot[n]) return { id, title: `פרשת ${room.parashot[n].name}`, from: room.parashot[n].from, to: endOf(room, n) };
  return all;
}
const endOf = (room, p) => (p + 1 < room.parashot.length ? room.parashot[p + 1].from : room.verses.length) - 1;
export const lettersIn = (room, scope) => room.starts[scope.to + 1] - room.starts[scope.from];
export const wordsIn = (room, scope) => { let n = 0; for (let v = scope.from; v <= scope.to; v++) n += room.verses[v].length; return n; };
const startOf = (room, hit) => { let at = room.starts[hit.verse]; for (let i = 0; i < hit.index; i++) at += room.verses[hit.verse][i].length; return at; };
const keyOf = hit => `${hit.verse}.${hit.index}`;

// Sieve (pp.69–70): cast a wide net, then remove by name what is not counted. What was removed is part of the result.
export function sieve(room, word, rule, scope, removed = []) {
  const found = countWord(room, word, rule);
  if (!found) return null;
  const hits = found.hits.filter(h => h.verse >= scope.from && h.verse <= scope.to), out = new Set(removed);
  const kept = hits.filter(h => !out.has(keyOf(h)));
  const forms = new Map();
  for (const h of hits) { const w = room.verses[h.verse][h.index]; forms.set(w, (forms.get(w) || 0) + 1); }
  return { word: found.wanted, hits, kept, total: kept.length, net: hits.length, forms: [...forms].sort((a, b) => b[1] - a[1]), keyOf };
}

// Silence (p.6): the longest stretch of letters between two occurrences. The control places the same number of occurrences at random,
// `trials` times, with a fixed seed, so that the same question always gets the same answer.
export function silence(room, word, rule, scope, trials = 200) {
  const found = sieve(room, word, rule, scope);
  if (!found || found.total < 2) return null;
  const starts = found.kept.map(h => startOf(room, h)), length = found.word.length;
  let best = { letters: -1, i: 0 };
  for (let i = 1; i < starts.length; i++) { const gap = starts[i] - starts[i - 1] - length; if (gap > best.letters) best = { letters: gap, i }; }
  const size = lettersIn(room, scope), random = seeded(1820), longest = [];
  for (let t = 0; t < trials; t++) {
    const at = Array.from({ length: starts.length }, () => Math.floor(random() * size)).sort((a, b) => a - b);
    let top = 0; for (let i = 1; i < at.length; i++) top = Math.max(top, at[i] - at[i - 1]);
    longest.push(top);
  }
  longest.sort((a, b) => a - b);
  return { total: found.total, letters: best.letters, from: found.kept[best.i - 1].verse, to: found.kept[best.i].verse, usual: longest[trials >> 1], top: longest.at(-1), trials };
}
const seeded = seed => () => ((seed = (seed * 48271) % 2147483647) / 2147483647);

// Centre (p.71): the middle of a stretch by a chosen unit. Doubled words are counted by the book's own claim (scribeModel2029.runCheck),
// with or without the author's two exclusions.
export const AUTHOR_LEAVE = Object.freeze([[0, 12, 1, "לך"], [1, 15, 25, "שם"]]);
export function centre(room, unit, scope, authorRule = true) {
  const { list, verseOf, first } = wordsOf(room), from = first[scope.from], to = first[scope.to + 1] - 1;
  let items = [];
  if (unit === "verses") for (let v = scope.from; v <= scope.to; v++) items.push({ verse: v, text: `${room.verses[v].slice(0, 4).join(" ")}…` });
  else if (unit === "words") for (let i = from; i <= to; i++) items.push({ verse: verseOf[i], text: list[i] });
  else if (unit === "letters") for (let i = from; i <= to; i++) for (const c of list[i]) items.push({ verse: verseOf[i], text: c, within: list[i] });
  else items = runCheck(room, { list: "doubles", leave: authorRule ? AUTHOR_LEAVE : [] }).marks.filter(i => i >= from && i <= to).map(i => ({ verse: verseOf[i], text: `${list[i]} ${list[i]}` }));
  if (!items.length) return null;
  const total = items.length, middles = total % 2 ? [(total - 1) / 2] : [total / 2 - 1, total / 2];
  return { total, middles: middles.map(i => ({ order: i + 1, ...items[i] })), first: items[0], last: items[total - 1] };
}

// Layers (p.22): occurrences standing in layers of a fixed size. Whole layers only when the count divides.
export function layers(room, word, rule, scope, size = 26) {
  const found = sieve(room, word, rule, scope);
  if (!found || !(size >= 2)) return null;
  return { total: found.total, size, full: Math.floor(found.total / size), rest: found.total % size };
}

// Building (pp.16–24): several stretches, one unit, one sum, held against a target.
export const BUILD_UNITS = Object.freeze({ letters: "אותיות", words: "תיבות", verses: "פסוקים", names: "שמות ה׳" });
export function building(room, ids, unit) {
  const parts = ids.map(id => {
    const scope = scopeOf(room, id);
    const value = unit === "letters" ? lettersIn(room, scope) : unit === "words" ? wordsIn(room, scope) : unit === "verses" ? scope.to - scope.from + 1
      : room.names.filter(n => n.verse >= scope.from && n.verse <= scope.to).length;
    return { id, title: scope.title, value };
  });
  const sum = parts.reduce((s, p) => s + p.value, 0);
  return { parts, sum, of26: sum && sum % 26 === 0 ? sum / 26 : null, is1820: sum === 1820, toward: 1820 - sum };
}

// Column of a letter or word across the 54 parashot (pp.35–41).
export function column(room, word, rule) {
  const bare = String(word || "").replace(/[^א-ת]/g, "");
  if (!bare) return null;
  const single = bare.length === 1;
  const values = single ? room.parashot.map((_, p) => { const s = scopeOf(room, `p${p}`); let n = 0; for (let i = room.starts[s.from]; i < room.starts[s.to + 1]; i++) if (room.letters[i] === bare) n++; return n; }) : countWord(room, bare, rule).perParasha;
  const total = values.reduce((a, b) => a + b, 0);
  const share = values.map((n, p) => n / (single ? lettersIn(room, scopeOf(room, `p${p}`)) : wordsIn(room, scopeOf(room, `p${p}`))));
  const dense = share.indexOf(Math.max(...share)), most = values.indexOf(Math.max(...values)), none = values.filter(n => !n).length;
  return { word: bare, single, total, values, most, dense, none };
}

// One line that says how to get the same result again.
export const trace = (method, scope, inputs, result) => `אהבת תורה (hebrewbooks:5635) · ${method} · גרסה ${VERSION} · טקסט התורה של האתר, מהדורה 1 · ${scope} · ${inputs} ← ${result}`;
export const where = reference, fmt = number;
