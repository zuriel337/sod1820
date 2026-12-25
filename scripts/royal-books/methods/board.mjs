#!/usr/bin/env node
// The board of the 929 chapters: where each of the six deep methods has something to say, in one line, with the address that opens the same run in the
// laboratory. Everything is taken from the scans (deep.mjs, deep-join.mjs); nothing is judged again here. Writes board.json.
//   node scripts/royal-books/methods/board.mjs                           the board of the canonical text
//   METHODS_READING=clean node scripts/royal-books/methods/board.mjs     only `clean`: the chapters each method lights when the marks are read aside
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { READING, TORAH, WRITINGS, inSet } from "./corpus.mjs";
import { LETTERS, chronicles, closures, listsIn, numbersOf, oddOnes, boundedOdd, parallels, placedSwaps } from "./deep.mjs";
import { breaks } from "./deep-join.mjs";
import { compare, fmt, fold, numeral } from "./model.js";
const list = inSet("AB"), number = b => list.findIndex(x => x.title === b), hide = t => t.replace(/יהוה/g, "ידו״ד"), torah = b => TORAH.includes(b);
// The passage as the laboratory reads it: "במדבר לג" in the Torah, "ישעיהו ל" in its own book.
const run = (m, b, c, more = {}) => new URLSearchParams({ m, t: torah(b) ? "torah" : b, s: `v:${b} ${numeral(c)}`, ...more }).toString();
// A repeated opening can run over the end of a verse, and the laboratory reads it inside one: the longest part of it that stands whole in three verses.
const inside = (chapter, opener) => { const w = opener.split(" "), parts = []; for (let n = w.length; n; n--) for (let i = 0; i + n <= w.length; i++) parts.push(w.slice(i, i + n)); return (parts.find(p => chapter.filter(v => v.some((_, k) => p.every((x, j) => v[k + j] === x))).length >= 3) || []).join(" "); };
const layers = { absence: [], odd: [], breaks: [], sum: [], steps: [], versions: [] }, put = (id, b, c, say, go) => { const row = layers[id].find(r => r[0] === number(b) && r[1] === c); if (row) { if (row[2].length < 3) row[2].push(say); } else layers[id].push([number(b), c, [say], go]); };

for (const b of list) {
  const parts = b.chapters.map(c => fold(c.flat().join(""))), all = parts.join("");
  for (const l of LETTERS) { const rate = (all.split(l).length - 1) / all.length; parts.forEach((p, i) => { if (rate * p.length >= 5 && !p.includes(l)) put("absence", b.title, i + 1, `אין בפרק ${l}׳. לפי שכיחותה בספר היו צפויות ${Math.round(rate * p.length)}.`, run("absence", b.title, i + 1)); }); }
  // An item at the end of a list has no closing border, so it is taken only where the formula is known to be whole (correction K1).
  b.chapters.forEach((c, i) => { for (const l of listsIn(c)) { const sure = new Set(boundedOdd(l).map(o => o.word)), ones = oddOnes(l).filter(o => o.odd < l.places.length - 1 || sure.has(o.word)); if (ones.length) put("odd", b.title, i + 1, hide(`${l.places.length} פריטים נפתחים ב״${l.opener}״. רק בפריט ${ones[0].odd + 1} אין ״${ones[0].word}״.`), run("formula", b.title, i + 1, { o: inside(c, l.opener) })); } });
  for (const x of closures(numbersOf(b))) put("sum", b.title, x.chapter, `${x.parts} המספרים שלפניו עולים בדיוק ל־${fmt(x.total)} (פסוק ${numeral(x.verse)}).`, run("census", b.title, x.chapter));
  b.chapters.forEach((c, i) => { const at = new Map(); c.flat().forEach((w, k) => { if (w.length > 1) at.has(w) ? at.get(w).push(k) : at.set(w, [k]); }); const best = new Map(); for (const [w, l] of at) for (let k = 0; k < l.length;) { let j = k + 1; const step = l[j] - l[k]; while (l[j + 1] - l[j] === step) j++; const times = j - k + 1; if (step >= 4 && times >= 4 && (!best.has(step) || best.get(step).times < times)) best.set(step, { w, times }); k = Math.max(j, k + 1); } for (const [step, { w, times }] of best) put("steps", b.title, i + 1, hide(`״${w}״ חוזרת ${times} פעמים, תמיד במרחק ${step} מילים.`), run("steps", b.title, i + 1, { w, r: "exact" })); });
}
for (const r of breaks("AB")) for (const o of r.odd) put("breaks", r.book, o.c, hide(`״${r.opener}״ בא בספר ${r.times} פעמים, ואחריו ״${r.word}״. כאן: ״${o.reads}״ (פסוק ${numeral(o.v)}).`), run("formula", r.book, o.c, { s: torah(r.book) ? `b${TORAH.indexOf(r.book)}` : "torah", o: r.opener, i: 2 }));
const pairs = new Map(); for (const p of parallels(list, list, 12)) { if (number(p.a.title) > number(p.b.title) || (p.a === p.b && p.i >= p.j)) continue; const whole = c => ({ from: 0, to: c.length - 1 }), a = p.a.chapters[p.i], b = p.b.chapters[p.j], r = compare({ verses: a }, whole(a), { verses: b }, whole(b)); if (r.share >= .5) pairs.set(`${p.a.title} ${p.i} ${p.b.title} ${p.j}`, { p, r }); }
for (const { p, r } of pairs.values()) { const say = (b, c) => `מקביל ל${b.title} ${numeral(c + 1)}: ${Math.round(r.share * 100)}% מן המילים שוות, וב־${r.spelling + r.differ} מקומות יש הבדל.`, go = (x, i, y, j) => run("compare", x.title, i + 1, { t2: torah(y.title) ? "torah" : y.title, s2: `v:${y.title} ${numeral(j + 1)}` }); put("versions", p.a.title, p.i + 1, say(p.b, p.j), go(p.a, p.i, p.b, p.j)); put("versions", p.b.title, p.j + 1, say(p.a, p.i), go(p.b, p.j, p.a, p.i)); }
// Every word that Samuel and Kings write in one way and Chronicles in another, at a place where the sentences around it are the same.
const swaps = new Map(); for (const s of [...placedSwaps(chronicles("דברי הימים א")), ...placedSwaps(chronicles("דברי הימים ב"))]) { const key = `${s.from} ${s.to}`; swaps.set(key, (swaps.get(key) || 0) + 1); }
const book = b => [b.title, b.chapters.length, torah(b.title) ? 0 : WRITINGS.includes(b.title) ? 2 : 1], out = { books: list.map(book), layers, swaps: [...swaps].sort((a, b) => b[1] - a[1]).map(([k, n]) => [...k.split(" "), n]) };
const file = fileURLToPath(new URL("../../../src/lib/research/textMethods2029/board.json", import.meta.url)), old = JSON.parse(readFileSync(file, "utf8")), begins = out.books.map((_, i) => out.books.slice(0, i).reduce((n, b) => n + b[1], 0));
const sorted = Object.fromEntries(Object.entries(layers).map(([k, v]) => [k, v.sort((a, b) => a[0] - b[0] || a[1] - b[1])])), save = READING === "clean" ? { ...old, clean: Object.fromEntries(Object.entries(sorted).map(([k, v]) => [k, v.map(r => begins[r[0]] + r[1] - 1)])) } : { ...out, layers: sorted, clean: old.clean };
writeFileSync(file, `{"books":${JSON.stringify(save.books)},\n"layers":{\n${Object.entries(save.layers).map(([k, v]) => `"${k}":${JSON.stringify(v)}`).join(",\n")}},\n"swaps":${JSON.stringify(save.swaps)},\n"clean":${JSON.stringify(save.clean)}}\n`);
console.log(Object.fromEntries(Object.entries(layers).map(([k, v]) => [k, v.length])), "swaps", out.swaps.length, "chapters", out.books.reduce((n, b) => n + b[1], 0));
