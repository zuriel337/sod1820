// Counting with the author: every claim in ahavatTorahNovellae2029.js is run here on the Torah text the museum already holds.
// The same functions serve the lens, the count that runs before the reader's eyes, and the test. Nothing is stored as a result.
import { isName } from "./torahRoom2029.js";

const VALUES = { א: 1, ב: 2, ג: 3, ד: 4, ה: 5, ו: 6, ז: 7, ח: 8, ט: 9, י: 10, כ: 20, ך: 20, ל: 30, מ: 40, ם: 40, נ: 50, ן: 50, ס: 60, ע: 70, פ: 80, ף: 80, צ: 90, ץ: 90, ק: 100, ר: 200, ש: 300, ת: 400 };
const BIG = { ך: 500, ם: 600, ן: 700, ף: 800, ץ: 900 };
export const gematria = (text, big = false) => [...text].reduce((sum, letter) => sum + ((big && BIG[letter]) || VALUES[letter] || 0), 0);

const known = new WeakMap();
export function wordsOf(room) {
  if (known.has(room)) return known.get(room);
  const list = [], first = new Int32Array(room.verses.length + 1), verseOf = [], index = new Map();
  room.verses.forEach((words, v) => { first[v] = list.length; index.set(room.refs[v].join(), v); for (const word of words) { list.push(word); verseOf.push(v); } });
  first[room.verses.length] = list.length;
  const out = { list, first, verseOf, index };
  known.set(room, out);
  return out;
}
// A place is [book, chapter, verse, word, which one]. Without a word it is the first word of the verse, or the last when it closes a passage.
export function spot(room, place, closing = false) {
  const { list, first, index } = wordsOf(room), [b, c, v, word, nth = 1] = place, verse = index.get([b, c, v].join());
  if (verse == null) throw new Error(`scribe_verse_${place}`);
  if (!word) return closing ? first[verse + 1] - 1 : first[verse];
  for (let i = first[verse], n = 0; i < first[verse + 1]; i++) if (list[i] === word && ++n === nth) return i;
  throw new Error(`scribe_word_${place}`);
}
const portionOf = (room, name) => {
  const p = room.parashot.findIndex(item => item.name === name), { first } = wordsOf(room);
  if (p < 0) throw new Error(`scribe_portion_${name}`);
  return [first[room.parashot[p].from], first[p + 1 < room.parashot.length ? room.parashot[p + 1].from : room.verses.length] - 1];
};
const rangeOf = (room, check) => {
  if (check.portion) return portionOf(room, check.portion);
  if (!check.from) return [0, wordsOf(room).list.length - 1];
  const from = spot(room, check.from) + (check.after || 0), to = check.to ? spot(room, check.to, !check.open) : wordsOf(room).list.length - 1;
  return [from, check.open ? to - 1 : to];
};
const every = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i);

const LISTS = {
  // Words that stand twice in a row. Two pairs are two different words written alike, and the author leaves them out.
  doubles(room, { leave = [] }) {
    const { list } = wordsOf(room), out = new Set(leave.map(place => spot(room, place))), marks = [];
    for (let i = 0; i + 1 < list.length; i++) if (list[i] === list[i + 1] && !out.has(i)) marks.push(i);
    return marks;
  },
  sameEnds: room => { const { first, list } = wordsOf(room); return room.verses.flatMap((words, v) => (words.length > 1 && list[first[v]] === list[first[v + 1] - 1] ? [first[v]] : [])); },
  nameEnds: room => room.parashot.flatMap(p => { const [, last] = portionOf(room, p.name); return isName(wordsOf(room).list[last]) ? [last] : []; }),
  // First places of every different word in the passage.
  different(room, check) { const [from, to] = rangeOf(room, check), { list } = wordsOf(room), seen = new Set(); return every(from, to).filter(i => !seen.has(list[i]) && seen.add(list[i])); },
  // Verses with exactly this many Names, or this many of one word.
  verses(room, { word, times }) { const { first } = wordsOf(room); return room.verses.flatMap((words, v) => (words.filter(item => (word ? item === word : isName(item))).length >= times ? [first[v]] : [])); },
  // Runs of Names set apart by one equal number of words.
  even(room, { times }) {
    const { list } = wordsOf(room), at = list.flatMap((word, i) => (isName(word) ? [i] : [])), marks = [];
    for (let i = 0; i + times <= at.length; i++) { const step = at[i + 1] - at[i]; let n = 1; while (i + n < at.length && at[i + n] - at[i + n - 1] === step) n++; if (n >= times) { marks.push(...at.slice(i, i + n)); i += n - 2; } }
    return marks;
  },
  // The twenty birds: every word of the list that is neither "and", nor "after its kind", nor the opening of the verse.
  birds(room) { const { list } = wordsOf(room), from = spot(room, [2, 11, 13, "הנשר"]), to = spot(room, [2, 11, 19], true); return every(from, to).filter(i => !/^(ו?את|כל|למינה|למינו|למינהו|בת)$/.test(list[i])); },
  // "Your valuation" written beside the woman, in the four ages of Leviticus 27:3–7.
  women(room) { const { list } = wordsOf(room); return [[4, "ואם"], [5, "ולנקבה"], [6, "ולנקבה"], [7, "ולנקבה"]].flatMap(([v, word]) => every(spot(room, [2, 27, v, word]), spot(room, [2, 27, v], true)).filter(i => list[i] === "ערכך")); },
  altered(room, { pairs }) { const { first, list } = wordsOf(room); return pairs.flatMap(([a, b]) => { const x = spot(room, a), y = spot(room, b), n = first[wordsOf(room).verseOf[x] + 1] - x; return every(0, n - 1).flatMap(i => (list[x + i] !== list[y + i] ? [y + i] : [])); }); },
};

export function runCheck(room, check) {
  const { list } = wordsOf(room);
  if ("sum" in check) return { value: check.sum.reduce((total, item) => total + (typeof item === "number" ? item : item.reduce((a, b) => a * b, 1)), 0) };
  if (check.gem) return { value: check.gem.reduce((total, word) => total + gematria(word, check.big), 0), letters: check.gem };
  if (check.speech) { const parts = check.speech.map(([from, to]) => { const a = spot(room, from), b = spot(room, to || from.slice(0, 3), true); return [a, b]; }), marks = parts.flatMap(([a, b]) => every(a, b)); return { value: marks.length, from: parts[0][0], to: parts.at(-1)[1], marks, parts }; }
  if (check.list) { const marks = LISTS[check.list](room, check), [from, to] = rangeOf(room, check); return { value: check.place ? marks.indexOf(spot(room, check.place)) + 1 : marks.length, of: marks.length, from, to, marks, pick: check.place ? spot(room, check.place) : null }; }
  const [from, to] = rangeOf(room, check);
  if (check.verse) { const { verseOf } = wordsOf(room), at = spot(room, check.verse); return { value: verseOf[at] - verseOf[from] + 1, of: verseOf[to] - verseOf[from] + 1, from, to: spot(room, check.verse, true), marks: [], pick: at }; }
  if (check.place) { const at = spot(room, check.place); return { value: at - from + 1, of: to - from + 1, from, to, marks: [], pick: at }; }
  if (check.names) { const marks = every(from, to).filter(i => isName(list[i])); return { value: marks.length, from, to, marks }; }
  if (check.match) { const test = new RegExp(check.match), marks = every(from, to).filter(i => test.test(list[i])); return { value: marks.length, from, to, marks }; }
  if (check.phrase) { const words = check.phrase.split(" "), marks = every(from, to - words.length + 1).filter(i => words.every((word, k) => list[i + k] === word)); return { value: marks.length, from, to, marks }; }
  if (check.letters) return { value: every(from, to).reduce((sum, i) => sum + list[i].length, 0), from, to, marks: [] };
  return { value: to - from + 1, from, to, marks: [] };
}

// What a claim comes to: every number the author prints beside the number the text gives.
export function runClaim(room, claim) {
  const steps = claim.steps.map(step => { const found = runCheck(room, step.check); return { ...step, found, agrees: found.value === step.printed }; });
  return { ...claim, steps, verdict: steps.every(step => step.agrees) ? "exact" : steps.every(step => step.agrees || Math.abs(step.found.value - step.printed) <= Math.max(1, step.printed * .02)) ? "near" : "differs" };
}
