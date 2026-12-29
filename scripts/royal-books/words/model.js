// One word in three views: its root, its mirrors and its languages. Pure functions over the dictionary of the review and the canonical words of the site;
// every value comes from the site's own engines (gematria.js, englishGematria.js). Nothing here corrects a letter, and nothing decides that a likeness is a finding.
import { METHODS, methodLetters, onlyHeb } from "../../../src/lib/gematria.js";
import { EN_METHODS } from "../../../src/lib/englishGematria.js";
import { fold } from "../../../src/lib/research/textMethods2029/model.js";

export const plain = s => String(s || "").normalize("NFD").replace(/[^\u05d0-\u05ea ]/g, "").replace(/\s+/g, " ").trim();
export const valueOf = (word, method = "רגיל") => METHODS.find(m => m.key === method).fn(word);
export const ENGLISH = [["ordinal", "סדר האותיות"], ["reverse", "סדר הפוך"], ["reduction", "ספרה אחת לאות"]];
export const englishValue = (word, key = "ordinal") => EN_METHODS.find(m => m.key === key).fn(word);
const FINAL = { כ: "ך", מ: "ם", נ: "ן", פ: "ף", צ: "ץ" }, NAME = "יהוה";
/** A word as it is written: the last letter takes its final shape. */
export const written = letters => letters.replace(/.$/, c => FINAL[c] || c);

/** The dictionary, opened once: the entries, the forms, and the ways back from them. */
export function openLexicon({ lex, forms }) {
  const entry = h => { const x = lex[h]; return x && { id: Number(h), lemma: x[0], word: plain(x[0]), head: x[1], sure: x[2], says: x[3], kind: x[4], times: x[5], answers: x[6], sound: x[7] }; };
  const families = new Map(), aramaic = new Map(), says = new Map(), folded = new Map(), sorted = new Map(), sizes = new Map(), push = (map, key, x) => { if (!map.has(key)) map.set(key, []); map.get(key).push(x); };
  for (const h of Object.keys(lex)) { const e = entry(h); push(families, e.head, e.id); if (e.answers) push(aramaic, e.answers, e.id); if (e.says && e.kind < 2 && /^[a-z]+$/i.test(e.says)) push(says, e.says.toLowerCase(), e.id); }
  for (const f of Object.keys(forms)) { const k = fold(f); if (f.length > 1) { push(folded, k, f); } }
  for (const k of folded.keys()) { push(sorted, [...k].sort().join(""), k); const n = Math.min(k.length, 5); push(sizes, n, k); }
  return { entry, forms, families, aramaic, says, folded, sorted, sizes };
}
/** The entries that a written word can belong to, the common one first. A word the Tanakh does not write that way is looked for among the entries themselves. */
export function entriesOf(L, word) {
  const pairs = L.forms[word]; if (pairs) return pairs.filter((_, i) => i % 2 === 0).map(L.entry).filter(Boolean);
  return [...L.families.values()].flat().map(L.entry).filter(e => e.word === word && e.times).sort((a, b) => b.times - a.times).slice(0, 4);
}

const WEAK = { ו: "י", י: "ו", ה: "יתו" };
/** The letters of a root inside a word: which letter stands in which pillar, what stands between them, and which letter fell away or changed. */
export function pillars(word, root) {
  const w = [...word], f = [...fold(word)], r = [...fold(root)]; let best = null;
  const walk = (i, from, at, score) => {
    if (i === r.length) { const used = at.filter(x => x >= 0), span = used.length ? used.at(-1) - used[0] - used.length + 1 : 9, all = score - span * .3 - (used[0] || 0) * .02; if (!best || all > best.score) best = { score: all, at: [...at] }; return; }
    for (let k = from; k < w.length; k++) { const s = f[k] === r[i] ? 3 : WEAK[r[i]]?.includes(f[k]) ? 1 : 0; if (s) walk(i + 1, k + 1, [...at, k], score + s); }
    walk(i + 1, from, [...at, -1], score);
  };
  walk(0, 0, [], 0);
  // A letter that fell belongs beside its neighbour, so what is written around it goes before the next pillar that stands.
  const cells = [], gaps = []; let from = 0; best.at.forEach((k, i) => { if (k < 0) { gaps.push(""); cells.push({ letter: r[i], state: "fell" }); return; } gaps.push(w.slice(from, k).join("")); cells.push({ letter: w[k], state: f[k] === r[i] ? "stands" : "changed" }); from = k + 1; });
  return { cells, gaps: [...gaps, w.slice(from).join("")] };
}
/** The family of an entry: every entry with the same head, the common ones first. Names and Aramaic stand after the words of the language. */
export function familyOf(L, e) {
  const list = (L.families.get(e.head) || []).map(L.entry).filter(x => x.times && x.word !== NAME), side = x => (x.kind === 2 ? 2 : x.kind === 3 ? 1 : 0), seen = new Map();
  for (const x of list.sort((a, b) => side(a) - side(b) || b.times - a.times)) { const key = `${side(x)}|${x.word}`; if (seen.has(key)) { const y = seen.get(key); y.times += x.times; y.ids.push(x.id); if (x.says && !y.says.includes(x.says)) y.says.push(x.says); } else seen.set(key, { ...x, side: side(x), ids: [x.id], says: x.says ? [x.says] : [] }); }
  return { head: L.entry(e.head), sure: e.sure, words: [...seen.values()].sort((a, b) => a.side - b.side || b.times - a.times) };
}
/** The written forms that belong first of all to these entries, as the canonical text writes them. */
export const formsFor = (L, ids) => { const want = new Set(ids); return new Set(Object.entries(L.forms).filter(([, p]) => want.has(p[0])).map(([f]) => f)); };
/** The verses of the canonical text in which one of the forms is written. */
export function versesWith(tanakh, forms) { const out = []; tanakh.verses.forEach((words, v) => { if (words.some(w => forms.has(w))) out.push(v); }); return out; }

export const MIRRORS = [
  { id: "turn", title: "היפוך", say: "קוראים את האותיות מהסוף להתחלה." },
  { id: "atbash", title: "אתב״ש", say: "האות הראשונה באלף־בית מתחלפת באחרונה, השנייה בזו שלפניה, וכן הלאה.", method: "אתבש" },
  { id: "albam", title: "אלב״ם", say: "האלף־בית נחצה לשניים, וכל אות מתחלפת בבת זוגה שממול.", method: "אלבם" },
];
/** What a mirror shows: the letters on both sides, the two values, and whether the reflection is a word that is written in the Tanakh. */
export function reflect(L, word, id) {
  const letters = onlyHeb(word), m = MIRRORS.find(x => x.id === id), seen = id === "turn" ? [...letters].reverse().map(c => fold(c)) : methodLetters(m.method, word).segs.map(s => s.to), back = written(seen.join(""));
  return { letters, seen: [...back], back, value: valueOf(word), other: valueOf(back), same: back === word, found: L.folded.get(fold(back)) || [] };
}
/** The other orders of the same letters that are written in the Tanakh. The value is always the same, so an order is a door and not a result. */
export const ordersOf = (L, word) => { const k = fold(word); return (L.sorted.get([...k].sort().join("")) || []).filter(x => x !== k).map(x => { const f = L.folded.get(x)[0], p = L.forms[f]; return { word: f, times: p.filter((_, i) => i % 2).reduce((a, b) => a + b, 0) }; }).sort((a, b) => b.times - a.times); };
/** Out of a hundred words of this length, how many have such a reflection. This is what a reflection has to be measured against. */
export function usual(L, word, id) {
  const all = L.sizes.get(Math.min(word.length, 5)) || []; if (!all.length) return null;
  const has = k => { if (id === "orders") return L.sorted.get([...k].sort().join("")).length > 1; const back = id === "turn" ? [...k].reverse().join("") : methodLetters(MIRRORS.find(x => x.id === id).method, k).segs.map(s => s.to).join(""); return back !== k && L.folded.has(back); };
  return { of: all.length, share: Math.round(all.filter(has).length / all.length * 1000) / 10 };
}

/** The rays of a word: Aramaic, English, the sound in Latin letters, and a bridge that was already checked on the site. Each says what kind of link it is. */
export function raysOf(L, word, entry, bridges) {
  const out = []; if (!entry) return out;
  const aram = (L.aramaic.get(entry.id) || []).map(L.entry).filter(x => x.times)[0];
  if (aram) out.push({ id: "aramaic", tongue: "ארמית", word: aram.word, dir: "rtl", kind: "מקבילה במילון", values: [["רגיל", valueOf(aram.word)]], entry: aram });
  if (/[a-z]/i.test(entry.says)) out.push({ id: "english", tongue: "אנגלית", word: entry.says, dir: "ltr", kind: "תרגום מן המילון", values: ENGLISH.map(([k, t]) => [t, englishValue(entry.says, k)]) });
  if (entry.sound) out.push({ id: "sound", tongue: "איך זה נשמע", word: entry.sound, dir: "ltr", kind: "תעתיק, לא תרגום", values: [] });
  for (const b of bridges.filter(b => b.hebrew === word)) out.push({ id: `bridge-${b.foreign}`, tongue: b.lang === "ru" ? "רוסית" : "אנגלית", word: b.foreign, dir: "ltr", kind: b.kind, checked: true, values: b.value ? [[b.method, b.value]] : [] });
  return out;
}
/** The other Hebrew words that the dictionary turns into the same English word: the way back from a language. */
const once = list => { const seen = new Set(); return list.filter(x => x.times).sort((a, b) => b.times - a.times).filter(x => !seen.has(x.word) && seen.add(x.word)); };
export const backFrom = (L, entry) => (entry?.says ? once((L.says.get(entry.says.toLowerCase()) || []).map(L.entry).filter(x => x.word !== entry.word)) : []);
/** An English word that was typed: the Hebrew words it can come from. */
export const fromEnglish = (L, word) => once((L.says.get(String(word).trim().toLowerCase()) || []).map(L.entry));
