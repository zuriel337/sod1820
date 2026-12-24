#!/usr/bin/env node
// The combinations of METHODS_PROTOCOL_PHASE2_20261224.md: the answer of one method is the question of the next. Writes deep-join.json.
//   node scripts/royal-books/methods/deep-join.mjs [C1 C2 C4 C5 C6]
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { books, inSet } from "./corpus.mjs";
import { allLists, boundedOdd, closures, correct, numbersOf, oddOnes, seeded } from "./deep.mjs";
import { fold, numbersIn, numeral } from "./model.js";
const sum = l => l.reduce((a, b) => a + b, 0), lnF = (() => { const f = [0]; return n => { while (f.length <= n) f.push(f.at(-1) + Math.log(f.length)); return f[n]; }; })(), lnC = (n, k) => (k < 0 || k > n ? -Infinity : lnF(n) - lnF(k) - lnF(n - k));
/** The chance that a draw of `n` out of `N` holds `k` or more of the `K` marked ones. */
export const overlap = (N, K, n, k) => { let p = 0; for (let i = k; i <= Math.min(K, n); i++) p += Math.exp(lnC(K, i) + lnC(N - K, n - i) - lnC(N, n)); return Math.min(1, p); };
const find = (words, phrase, from = 0) => { for (let i = from; i + phrase.length <= words.length; i++) if (phrase.every((w, k) => words[i + k] === w)) return i; return -1; };

// C1. Equal spacing finds the lists by itself: the same word again and again at one distance. Then: which of them has an item unlike the rest.
export function C1(set, trials = 200, once = false) {
  const runsIn = words => { const at = new Map(); words.forEach((w, i) => { if (w.length > 1) at.has(w) ? at.get(w).push(i) : at.set(w, [i]); }); const out = []; for (const [w, l] of at) { let n = 1; for (let i = 1; i <= l.length; i++) { const same = i > 1 && i < l.length && l[i] - l[i - 1] === l[i - 1] - l[i - 2]; if (same) n++; else { if (n >= 3 && l[i - 1] - l[i - 2] >= 4) out.push({ word: w, step: l[i - 1] - l[i - 2], from: l[i - 1 - n], times: n + 1 }); n = 1; } } } return out; };
  // `once`: words that walk together at one distance in one chapter are one run, not one for each word (the reproduction pointed this out).
  const lone = list => (once ? [...new Map(list.map(r => [r.step, r])).values()] : list), chapters = inSet(set).flatMap(b => b.chapters.map((c, i) => ({ at: `${b.title} ${numeral(i + 1)}`, words: c.flat(), verses: c }))), found = chapters.flatMap(c => lone(runsIn(c.words)).map(r => ({ where: c.at, ...r }))), random = seeded(111), runs = [];
  // The verses of the chapter in another order: the sentences stay, their succession does not.
  for (let t = 0; t < trials; t++) { let n = 0; for (const c of chapters) { const v = [...c.verses]; for (let i = v.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [v[i], v[j]] = [v[j], v[i]]; } n += lone(runsIn(v.flat())).length; } runs.push(n); }
  runs.sort((a, b) => a - b); const lists = new Set(allLists(set).filter(l => oddOnes(l).length).map(l => `${l.book} ${numeral(l.chapter)}`));
  return { seen: found.length, usual: runs[trials >> 1], high: runs[Math.floor(trials * .975)], p: (runs.filter(x => x >= found.length).length + 1) / (trials + 1), longest: found.sort((a, b) => b.times - a.times || b.step - a.step).slice(0, 12), withOdd: found.filter(f => lists.has(f.where)).length };
}

// C2. Two copies of one list, and one written total: does any choice between the copies, row by row, close it?
export function C2() {
  const ezra = books().find(b => b.title === "עזרא").chapters[1], nehemiah = books().find(b => b.title === "נחמיה").chapters[6], rows = ch => ch.slice(0).map(v => ({ words: v, value: sum(numbersIn(v).filter(x => x.of !== "שנה").map(x => x.value)) }));
  const cut = list => list.slice(0, list.findIndex(r => find(r.words, ["כל", "הקהל", "כאחד"]) >= 0)), a = cut(rows(ezra)).slice(2), b = cut(rows(nehemiah)).slice(7), name = r => r.words.filter(w => !numbersIn([w]).length && !/^(ו?מאות|ו?מאתים|אלף|אלפים|ו?מאה)$/.test(w)).slice(0, 3).join(" "), total = 42360;
  const mapB = new Map(b.filter(r => r.value).map(r => [name(r), r.value])), pairs = a.filter(r => r.value).map(r => ({ name: name(r), a: r.value, b: mapB.get(name(r)) })), only = [...mapB].filter(([n]) => !pairs.some(p => p.name === n)), most = sum(pairs.map(p => Math.max(p.a, p.b || 0))) + sum(only.map(x => x[1]));
  return { total, ezra: sum(a.map(r => r.value)), nehemiah: sum(b.map(r => r.value)), rows: pairs.length, same: pairs.filter(p => p.a === p.b).length, differ: pairs.filter(p => p.b && p.a !== p.b), unmatched: [pairs.filter(p => !p.b).map(p => p.name), only.map(x => x[0])], most, closes: most >= total };
}

// C4. Where one word leaves a book and another comes in: words that are written only before a border, and words that are written only after it.
export function C4(trials = 300) {
  const out = []; const random = seeded(444);
  for (const b of inSet("AB")) {
    const n = b.chapters.length; if (n < 20) continue; const has = new Map(); b.chapters.forEach((c, i) => { for (const w of new Set(c.flat())) if (w.length > 1) has.has(w) ? has.get(w).push(i) : has.set(w, [i]); });
    const list = [...has].filter(([, l]) => l.length >= 6), at = (l, turn) => { const first = new Int32Array(n + 1), last = new Int32Array(n + 1); for (const [, places] of l) { let lo = n, hi = -1; for (const p of places) { const q = turn[p]; if (q < lo) lo = q; if (q > hi) hi = q; } first[lo]++; last[hi]++; } let best = [0, 0, 0, 0]; let out = 0, seen = 0; for (let c = 1; c < n; c++) { out += last[c - 1]; seen += first[c - 1]; const enter = list.length - seen, score = Math.min(out, enter); if (c >= 4 && c <= n - 4 && score > best[0]) best = [score, c, out, enter]; } return best; };
    const same = Int32Array.from({ length: n }, (_, i) => i), [score, cut, left, came] = at(list, same), runs = []; for (let t = 0; t < trials; t++) { const turn = Int32Array.from(same); for (let i = n - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [turn[i], turn[j]] = [turn[j], turn[i]]; } runs.push(at(list, turn)[0]); } runs.sort((x, y) => x - y);
    const gone = list.filter(([, p]) => p.at(-1) < cut).sort((x, y) => y[1].length - x[1].length), here = list.filter(([, p]) => p[0] >= cut).sort((x, y) => y[1].length - x[1].length);
    out.push({ book: b.title, before: numeral(cut), after: numeral(cut + 1), left, came, usual: runs[trials >> 1], top: runs.at(-1), p: (runs.filter(x => x >= score).length + 1) / (trials + 1), gone: gone.slice(0, 8).map(([w, p]) => `${w} ${p.length}`), here: here.slice(0, 8).map(([w, p]) => `${w} ${p.length}`) });
  }
  return correct(out);
}

// L3 over a whole book, once for each place: a formula that comes twelve times or more, the word that belongs to it, and the few places without it.
export function breaks(set, least = 12, few = .15) {
  const out = [];
  for (const b of inSet(set)) {
    const flat = b.chapters.flatMap((c, i) => c.flatMap((v, j) => v.map((w, k) => ({ w, c: i + 1, v: j + 1, end: v.length - k })))), words = flat.map(x => x.w), at = new Map();
    for (const n of [2, 3, 4]) for (let i = 0; i + n <= words.length; i++) { if (flat[i].end < n) continue; const key = words.slice(i, i + n).join(" "), l = at.get(key); if (l) l.push(i); else at.set(key, [i]); }
    for (const [opener, places] of at) { if (places.length < least) continue; const n = opener.split(" ").length, next = new Map(), follow = p => (flat[p + n - 1].end > 1 ? words[p + n] : ""); places.forEach(p => next.set(follow(p), (next.get(follow(p)) || 0) + 1)); const [word, times] = [...next].sort((x, y) => y[1] - x[1])[0], odd = places.filter(p => follow(p) !== word); if (word && odd.length && odd.length <= Math.max(1, places.length * few)) out.push({ book: b.title, opener, word, times: places.length, odd: odd.map(p => ({ where: `${b.title} ${numeral(flat[p].c)}, ${numeral(flat[p].v)}`, c: flat[p].c, v: flat[p].v, reads: words.slice(p, p + Math.min(n + 4, flat[p].end)).join(" ") })), places: places.map(p => [flat[p].c, flat[p].v]) }); }
  }
  // One place, one row: the most frequent formula speaks for the longer and shorter ones that break at the same places.
  const seen = new Set(); return out.sort((x, y) => y.times - x.times || x.opener.length - y.opener.length).filter(r => { const key = r.odd.map(o => o.where).join("|") + r.book; if (seen.has(key)) return false; seen.add(key); return true; });
}
// C6 (added after the first run). What the breaks of one formula have in common: every string of a word in their verses, against the other verses of it.
export function C6(set) {
  const rows = []; for (const r of breaks(set)) { if (r.odd.length < 3) continue; const book = books().find(b => b.title === r.book), verse = ([c, v]) => book.chapters[c - 1][v - 1], odd = new Set(r.odd.map(o => `${o.c} ${o.v}`)), all = [...new Map(r.places.map(p => [p.join(" "), p])).values()], own = new Set([...r.opener.split(" "), r.word]), K = all.filter(p => odd.has(p.join(" "))).length;
    const candidates = new Set(all.filter(p => odd.has(p.join(" "))).flatMap(p => verse(p)).filter(w => w.length >= 3 && !own.has(w)));
    for (const w of candidates) { const holds = p => verse(p).some(x => x.includes(w)), n = all.filter(holds).length, k = all.filter(p => odd.has(p.join(" ")) && holds(p)).length; if (k >= 2) rows.push({ book: r.book, opener: r.opener, usual: r.word, of: all.length, breaks: K, word: w, inBreaks: k, inAll: n, p: overlap(all.length, n, K, k) }); } }
  return { of: rows.length, rows: correct(rows).slice(0, 25) };
}

// C5. Do the chapters that one method marks stand where another method marks too? The chapters are turned round, so runs of neighbours stay runs.
export function C5(trials = 5000) {
  const chapters = inSet("AB").flatMap(b => b.chapters.map((_, i) => `${b.title} ${i + 1}`)), index = new Map(chapters.map((c, i) => [c, i])), N = chapters.length, mark = list => { const m = new Uint8Array(N); for (const x of list) m[index.get(x)] = 1; return m; }, text = inSet("AB").flatMap(b => { const all = fold(b.chapters.flat(2).join("")); return b.chapters.map((c, i) => ({ id: `${b.title} ${i + 1}`, t: fold(c.flat().join("")), rate: l => (all.split(l).length - 1) / all.length })); });
  const marks = {
    "ההיעדר": mark(text.filter(x => [..."אבגדהוזחטיכלמנסעפצקרשת"].some(l => !x.t.includes(l) && x.rate(l) * x.t.length >= 5)).map(x => x.id)),
    "יוצא הדופן": mark(allLists("AB").filter(l => oddOnes(l).length).map(l => `${l.book} ${l.chapter}`)),
    "שבירת נוסח": mark(breaks("AB").flatMap(r => r.odd.map(o => `${r.book} ${o.c}`))),
    "הסכום": mark(inSet("AB").flatMap(b => closures(numbersOf(b)).map(c => `${b.title} ${c.chapter}`))),
    "מרווח שווה": mark(inSet("AB").flatMap(b => b.chapters.flatMap((c, i) => { const at = new Map(); c.flat().forEach((w, k) => { if (w.length > 1) at.has(w) ? at.get(w).push(k) : at.set(w, [k]); }); return [...at.values()].some(l => l.some((_, k) => k >= 3 && l[k] - l[k - 1] >= 4 && l[k] - l[k - 1] === l[k - 1] - l[k - 2] && l[k - 1] - l[k - 2] === l[k - 2] - l[k - 3])) ? [`${b.title} ${i + 1}`] : []; }))),
  };
  const names = Object.keys(marks), rows = [], random = seeded(555); for (let i = 0; i < names.length; i++) for (let j = i + 1; j < names.length; j++) { const a = marks[names[i]], b = marks[names[j]], meet = turn => { let n = 0; for (let k = 0; k < N; k++) if (a[k] && b[(k + turn) % N]) n++; return n; }, seen = meet(0), runs = Array.from({ length: trials }, () => meet(1 + Math.floor(random() * (N - 1)))).sort((x, y) => x - y); rows.push({ a: names[i], b: names[j], seen, usual: runs[trials >> 1], p: (runs.filter(x => x >= seen).length + 1) / (trials + 1), where: chapters.filter((_, k) => a[k] && b[k]).slice(0, 12) }); }
  return { size: Object.fromEntries(names.map(n => [n, sum([...marks[n]])])), rows: correct(rows) };
}
// C7 (added after the first run). Do different formulas break in the same chapter? For each formula the breaks are drawn again from its own places.
export function C7(trials = 5000) {
  const rows = breaks("AB"), random = seeded(777), alike = (x, y) => { const a = x.opener.split(" "), b = y.opener.split(" "); return a.some(w => b.includes(w)); }, pairs = []; for (let i = 0; i < rows.length; i++) for (let j = i + 1; j < rows.length; j++) if (rows[i].book === rows[j].book && !alike(rows[i], rows[j])) pairs.push([i, j]);
  const seenSets = rows.map(r => new Set(r.odd.map(o => o.c))), meet = sets => pairs.filter(([i, j]) => [...sets[i]].some(c => sets[j].has(c))).length, seen = meet(seenSets), runs = [];
  for (let t = 0; t < trials; t++) runs.push(meet(rows.map(r => { const s = new Set(); for (let k = 0; k < r.odd.length; k++) s.add(r.places[Math.floor(random() * r.places.length)][0]); return s; }))); runs.sort((a, b) => a - b);
  return { formulas: rows.length, pairs: pairs.length, seen, usual: runs[trials >> 1], high: runs[Math.floor(trials * .975)], p: (runs.filter(x => x >= seen).length + 1) / (trials + 1), where: pairs.filter(([i, j]) => [...seenSets[i]].some(c => seenSets[j].has(c))).map(([i, j]) => `${rows[i].book} ${[...seenSets[i]].filter(c => seenSets[j].has(c)).map(numeral).join(", ")}: ${rows[i].opener} × ${rows[j].opener}`) };
}
const RUN = { C7, C1: () => ({ A: C1("A"), B: C1("B"), C: C1("C") }), C1b: () => ({ A: C1("A", 1000, true), B: C1("B", 1000, true), C: C1("C", 1000, true) }), C2, C4, C5, C6: () => ({ A: C6("A"), B: C6("B") }), breaks: () => breaks("AB").map(({ places, ...r }) => ({ ...r, first: places[0] })) };
if (process.argv[1] === fileURLToPath(import.meta.url)) { const file = fileURLToPath(new URL("deep-join.json", import.meta.url)); let out = {}; try { out = JSON.parse(readFileSync(file, "utf8")); } catch { /* the first run */ } for (const id of process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(RUN)) { const t = Date.now(); out[id] = RUN[id](); console.log(id, `${((Date.now() - t) / 1000).toFixed(1)}s`); writeFileSync(file, `${JSON.stringify(out)}\n`); } }
