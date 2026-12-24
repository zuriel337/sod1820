// What a number is, from the registered engines only: ragil (calcGem) over the Torah words of the books' room, and the site's number-math profile.
import { calcGem, GEM } from "../../src/lib/gematriaCore.js";
import { runNumberMathProfile } from "../../src/lib/research/numberMathProfileFinding.js";
import { BOOKS } from "../../src/components/books2029/royal/torahRoom2029.js";

export { calcGem, GEM };
export const he = n => Number(n).toLocaleString("he-IL");
// The verse's letters alone. The stored text may end with a paragraph mark (ס / פ), which is not a letter of the verse.
export const lettersOf = text => [...String(text).replace(/\s[ספ]$/, "")].filter(c => GEM[c]);

export const sumOf = list => list.reduce((s, c) => s + GEM[c], 0);
// The site's verse values count the paragraph mark as a letter, so a listed verse is kept only when its letters alone give the number.
export const trueVerses = (n, verses = []) => verses.filter(v => sumOf(lettersOf(v.text)) === n);

const profiles = new Map();
export function profile(n) {
  if (!profiles.has(n)) profiles.set(n, runNumberMathProfile(n).profile);
  return profiles.get(n);
}
export const factorText = n => {
  const p = profile(n), f = p.arithmetic.factorization;
  if (p.arithmetic.prime) return `${he(n)} ראשוני`;
  // Isolated left to right, so the equation reads the same way inside Hebrew text.
  return `\u2066${he(n)} = ${f.factors.map(x => (x.exponent > 1 ? `${x.prime}${[...String(x.exponent)].map(d => "⁰¹²³⁴⁵⁶⁷⁸⁹"[d]).join("")}` : x.prime)).join(" × ")}\u2069`;
};

// Every word of the Torah whose ragil is n, as it is written (no prefixes added or removed).
const found = new Map();
export function wordsWithValue(room, n) {
  const key = n;
  if (found.has(key)) return found.get(key);
  const hits = [];
  room.verses.forEach((words, verse) => { let at = room.starts[verse]; for (const word of words) { if (calcGem(word) === n) hits.push({ verse, at, len: word.length, word }); at += word.length; } });
  found.set(key, hits);
  return hits;
}

// "שמות 34:21" → verse index in the room; null when the verse is not in the Torah.
export function torahVerse(room, ref) {
  const m = /^(.+) (\d+):(\d+)$/.exec(ref), book = m ? BOOKS.indexOf(m[1]) : -1;
  if (book < 0) return null;
  const i = room.refs.findIndex(r => r[0] === book && r[1] === Number(m[2]) && r[2] === Number(m[3]));
  return i < 0 ? null : i;
}

// The shape the books' scenes read: places in the Torah and how many letters each covers.
export function marksOf(room, places, subject) {
  const at = places.map(p => p.at), perParasha = room.parashot.map(() => 0), parasha = new Uint8Array(at.length);
  let p = 0;
  at.forEach((letter, i) => { while (p + 1 < room.parashot.length && room.starts[room.parashot[p + 1].from] <= letter) p++; parasha[i] = p; perParasha[p]++; });
  return { subject, kind: "word", at, parasha, placed: perParasha, per: 1, perParasha, total: at.length, wide: i => places[i].len };
}

// Places in the Torah that carry the number: its words, and whole verses of the snapshot that are in the Torah.
export function torahPlaces(room, n, verses = []) {
  const words = wordsWithValue(room, n);
  const whole = verses.map(v => torahVerse(room, v.ref)).filter(i => i != null)
    .map(i => ({ verse: i, at: room.starts[i], len: room.verses[i].reduce((a, w) => a + w.length, 0), word: null }));
  return [...words, ...whole].sort((a, b) => a.at - b.at);
}

// The number as stones: one stone per unit, split into rings. The split comes from the profile's prime factors.
export function ringOptions(n) {
  const p = profile(n), primes = p.arithmetic.factorization.factors?.map(f => f.prime) || [];
  const counts = [...new Set([...(n % 26 === 0 && n > 26 ? [26] : []), ...primes])].filter(r => r > 1 && r < n && r <= 70 && n / r <= 2600);
  if (!counts.length && !p.arithmetic.prime && primes.length) { const r = n / primes.at(-1); if (r > 1 && r <= 70) counts.push(r); }
  return counts.slice(0, 3);
}
export function stoneModel(n, rings = 0) {
  const groups = rings || 1, each = Math.round(n / groups);
  const parasha = Uint8Array.from({ length: n }, (_, i) => Math.min(groups - 1, Math.floor(i / each)));
  const placed = Array.from({ length: groups }, (_, g) => Math.min(each, n - g * each));
  return { room: { parashot: Array.from({ length: groups }, (_, g) => ({ book: rings ? g % 5 : 0 })) }, marks: { at: Array.from({ length: n }, (_, i) => i), parasha, placed } };
}
