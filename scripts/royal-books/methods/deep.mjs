#!/usr/bin/env node
// The second study: the general questions of METHODS_PROTOCOL_PHASE2_20261224.md, each with the control that was written there before the first
// run. Writes deep.json. Every question keeps its answer, also when the answer is "no more than chance".
//   node scripts/royal-books/methods/deep.mjs [G1 G5 …]
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { calcGem } from "../../../src/lib/gematriaCore.js";
import { books, inSet } from "./corpus.mjs";
import { compare, fold, numbersIn } from "./model.js";
export const LETTERS = [..."אבגדהוזחטיכלמנסעפצקרשת"];
export const seeded = seed => () => ((seed = (seed * 48271) % 2147483647) / 2147483647);
const shuffle = (list, random) => { for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; } return list; };
const sum = list => list.reduce((a, b) => a + b, 0);
// ln Γ, and from it the binomial tail and the normal tail that the corrections need.
const lnG = x => { const c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, .001208650973866179, -.000005395239384953]; let y = x, s = 1.000000000190015; const t = x + 5.5 - (x + .5) * Math.log(x + 5.5); for (const v of c) s += v / ++y; return -t + Math.log(2.5066282746310005 * s / x); };
const lnC = (n, k) => lnG(n + 1) - lnG(k + 1) - lnG(n - k + 1);
export const signTest = (k, n) => { let p = 0; const top = Math.max(k, n - k); for (let i = top; i <= n; i++) p += Math.exp(lnC(n, i) - n * Math.LN2); return Math.min(1, 2 * p); };
export const lowerTail = z => { const t = 1 / (1 + .2316419 * Math.abs(z)), d = .3989422804014327 * Math.exp(-z * z / 2), p = d * t * (.31938153 + t * (-.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429)))); return z > 0 ? 1 - p : p; };
/** Benjamini–Hochberg: the same rows with q, smallest p first. */
export function correct(rows, family = rows.length) { const list = [...rows].sort((a, b) => a.p - b.p); let least = 1; for (let i = list.length - 1; i >= 0; i--) { least = Math.min(least, list[i].p * family / (i + 1)); list[i] = { ...list[i], q: least }; } return list; }
export function holm(rows) { const list = [...rows].sort((a, b) => a.p - b.p); let most = 0; return list.map((r, i) => ({ ...r, corrected: most = Math.max(most, Math.min(1, r.p * (list.length - i))) })); }
const atLeast = (seen, trials) => (trials.filter(x => x >= seen).length + 1) / (trials.length + 1);
const spread = trials => { const s = [...trials].sort((a, b) => a - b); return { usual: s[s.length >> 1], low: s[Math.floor(s.length * .025)], high: s[Math.floor(s.length * .975)] }; };
const wordsOf = chapter => chapter.flat();

// G1. A whole chapter without a letter, against the same chapter lengths cut from a random place of the same book.
export function G1(set, trials = 2000) {
  const random = seeded(101), seen = { n: 0 }, runs = new Float64Array(trials); let cells = 0;
  for (const book of inSet(set)) {
    const parts = book.chapters.map(c => fold(wordsOf(c).join(""))), all = parts.join(""), N = all.length, from = []; let at = 0; for (const p of parts) { from.push(at); at += p.length; }
    const turns = Array.from({ length: trials }, () => Math.floor(random() * N));
    for (const letter of LETTERS) {
      const acc = new Int32Array(N + 1); for (let i = 0; i < N; i++) acc[i + 1] = acc[i] + (all[i] === letter ? 1 : 0);
      const rate = acc[N] / N, inside = (a, len) => (a + len <= N ? acc[a + len] - acc[a] : acc[N] - acc[a] + acc[a + len - N]);
      parts.forEach((p, i) => { if (rate * p.length < 5) return; cells++; if (!inside(from[i], p.length)) seen.n++; for (let t = 0; t < trials; t++) if (!inside((from[i] + turns[t]) % N, p.length)) runs[t]++; });
    }
  }
  const all = [...runs]; return { seen: seen.n, of: cells, ...spread(all), p: atLeast(seen.n, all) };
}

// Lists that repeat a formula: 2–5 words that open five items or more inside one chapter, no more than sixty words apart.
export function listsIn(chapter) {
  const words = wordsOf(chapter), found = [];
  for (let n = 5; n >= 2; n--) {
    const at = new Map(); for (let i = 0; i + n <= words.length; i++) { const key = words.slice(i, i + n).join(" "); if (at.has(key)) { if (i - at.get(key).at(-1) >= n) at.get(key).push(i); } else at.set(key, [i]); }
    for (const [opener, places] of at) { let run = [places[0]]; const close = () => { if (run.length >= 5) found.push({ opener, n, places: run }); }; for (let i = 1; i < places.length; i++) { if (places[i] - places[i - 1] > 60) { close(); run = []; } run.push(places[i]); } close(); }
  }
  found.sort((a, b) => b.places.length - a.places.length || b.n - a.n); const taken = [], out = [];
  for (const l of found) { const from = l.places[0], to = l.places.at(-1) + l.n; if (taken.some(([a, b]) => from < b && a < to)) continue; taken.push([from, to]); const gaps = l.places.slice(1).map((p, i) => p - l.places[i]), size = Math.min(...gaps, words.length - l.places.at(-1)); out.push({ ...l, size, items: l.places.map(p => words.slice(p, p + size)), full: l.places.map((p, i) => words.slice(p, i + 1 < l.places.length ? l.places[i + 1] : p + Math.max(...gaps))) }); }
  return out;
}
export const allLists = set => inSet(set).flatMap(book => book.chapters.flatMap((c, i) => listsIn(c).map(l => ({ book: book.title, chapter: i + 1, ...l }))));
/** The words that every item has but one, inside the shared length. */
export function oddOnes(list, items = list.items) { const has = new Map(); items.forEach((it, i) => { for (const w of new Set(it)) has.has(w) ? has.get(w).push(i) : has.set(w, [i]); }); return [...has].filter(([, at]) => at.length === items.length - 1).map(([word, at]) => ({ word, odd: items.findIndex((_, i) => !at.includes(i)) })); }
/** The same, but only where a later word of the formula stands in every item: so the last item is known to be whole up to that place. */
export function boundedOdd(list) {
  const place = w => { const at = list.items.map(it => it.indexOf(w)).filter(i => i >= 0).sort((a, b) => a - b); return at[at.length >> 1]; }, every = [...new Set(list.items[0])].filter(w => list.items.every(it => it.includes(w))), last = every.length ? Math.max(...every.map(place)) : -1;
  return oddOnes(list).filter(o => place(o.word) < last && place(o.word) >= list.n);
}
function oddPlace(set, where, bounded = false, trials = 20000) {
  const rows = allLists(set).map(l => ({ k: l.places.length, odd: (bounded ? boundedOdd : oddOnes)(l).map(o => o.odd) })).filter(r => r.odd.length), at = r => (where === "last" ? r.k - 1 : 0), seen = sum(rows.map(r => r.odd.filter(o => o === at(r)).length / r.odd.length)), random = seeded(202), runs = [];
  for (let t = 0; t < trials; t++) runs.push(sum(rows.map(r => { const place = Math.floor(random() * r.k); return r.odd.filter(o => o === place).length / r.odd.length; })));
  return { seen: +(seen / rows.length).toFixed(3), of: rows.length, usual: +(sum(rows.map(r => 1 / r.k)) / rows.length).toFixed(3), p: atLeast(seen - 1e-9, runs) };
}
export const G2 = set => oddPlace(set, "last"), G3 = set => oddPlace(set, "first"), G2b = set => oddPlace(set, "last", true), G3b = set => oddPlace(set, "first", true);

// Parallel chapters: pairs that share enough three-word strings, aligned word against word.
export function parallels(left, right, least = 8) {
  const grams = c => { const w = wordsOf(c), s = new Set(); for (let i = 0; i + 3 <= w.length; i++) s.add(w.slice(i, i + 3).join(" ")); return s; }, index = new Map(), out = [];
  left.forEach(b => b.chapters.forEach((c, i) => { for (const g of grams(c)) { if (!index.has(g)) index.set(g, []); index.get(g).push([b, i]); } }));
  right.forEach(b => b.chapters.forEach((c, i) => { const n = new Map(); for (const g of grams(c)) for (const [x, j] of index.get(g) || []) { const key = `${x.title} ${j}`; if (x === b && j === i) continue; if (!n.has(key)) n.set(key, { a: x, i: j, n: 0 }); n.get(key).n++; } for (const v of n.values()) if (v.n >= least) out.push({ a: v.a, i: v.i, b, j: i, shared: v.n }); }));
  return out;
}
const asText = chapter => ({ verses: chapter }), whole = chapter => ({ from: 0, to: chapter.length - 1 });
export function swaps(pair) { const r = compare(asText(pair.a.chapters[pair.i]), whole(pair.a.chapters[pair.i]), asText(pair.b.chapters[pair.j]), whole(pair.b.chapters[pair.j])); return r.parts.flatMap((p, k) => (p.kind === "spelling" || (p.kind === "differ" && p.a.length === 1 && p.b.length === 1) ? [[p.a[0], p.b[0], k]] : [])); }
const EARLY = ["שמואל א", "שמואל ב", "מלכים א", "מלכים ב"];
export function chronicles(part) { const early = books().filter(b => EARLY.includes(b.title)), late = books().filter(b => (part ? b.title === part : /^דברי הימים/.test(b.title))); return parallels(early, late); }
// A place of the later text is counted once, in the parallel that holds it best: two words or more alike on each side of it.
export function placedSwaps(pairs) {
  const best = new Map();
  for (const pair of pairs) {
    const { parts } = compare(asText(pair.a.chapters[pair.i]), whole(pair.a.chapters[pair.i]), asText(pair.b.chapters[pair.j]), whole(pair.b.chapters[pair.j])); let at = 0;
    const alike = (k, by) => { let n = 0; for (let i = k + by; parts[i] && parts[i].kind !== "differ"; i += by) n += parts[i].b.length; return n; };
    parts.forEach((p, k) => { if (p.kind === "spelling" || (p.kind === "differ" && p.a.length === 1 && p.b.length === 1)) { const l = alike(k, -1), r = alike(k, 1), key = `${pair.b.title} ${pair.j} ${at}`; if (l >= 2 && r >= 2 && (!best.has(key) || best.get(key).hold < l + r)) best.set(key, { hold: l + r, from: p.a[0], to: p.b[0], where: `${pair.a.title} ${pair.i + 1} ~ ${pair.b.title} ${pair.j + 1}` }); } at += p.b.length; });
  }
  return [...best.values()];
}
function directed(pairs, least = 5) {
  const n = new Map(); for (const [x, y] of pairs) { const key = [x, y].sort().join(" "); if (!n.has(key)) n.set(key, { x: [x, y].sort()[0], y: [x, y].sort()[1], xy: 0, yx: 0 }); const r = n.get(key); if (r.x === x) r.xy++; else r.yx++; }
  return correct([...n.values()].filter(r => r.xy + r.yx >= least).map(r => ({ ...r, p: signTest(r.xy, r.xy + r.yx) })));
}
export function G4(part = "דברי הימים א", placed = false, trials = 1000) {
  const pairs = placed ? placedSwaps(chronicles(part)).map(s => [s.from, s.to]) : chronicles(part).flatMap(swaps), rows = directed(pairs), seen = rows.filter(r => r.q <= .05).length, random = seeded(404), runs = [];
  for (let t = 0; t < trials; t++) runs.push(directed(pairs.map(([x, y]) => (random() < .5 ? [x, y] : [y, x]))).filter(r => r.q <= .05).length);
  return { seen, of: rows.length, ...spread(runs), p: atLeast(seen, runs), rows: rows.filter(r => r.q <= .05).map(r => ({ from: r.xy >= r.yx ? r.x : r.y, to: r.xy >= r.yx ? r.y : r.x, times: Math.max(r.xy, r.yx), back: Math.min(r.xy, r.yx), q: +r.q.toPrecision(2) })) };
}

// G5. Three numbers or more in a row that make exactly the number written right after them.
export const numbersOf = book => book.chapters.map(c => c.flatMap((words, v) => numbersIn(words).filter(x => x.of !== "שנה").map(x => ({ value: x.value, verse: v + 1, of: x.of }))));
export function closures(rows, least = 100) { const out = []; rows.forEach((list, c) => { for (let t = 3; t < list.length; t++) { if (list[t].value < least) continue; let s = 0; for (let i = t - 1; i >= 0; i--) { s += list[i].value; if (s > list[t].value) break; if (s === list[t].value && t - i >= 3) { out.push({ chapter: c + 1, verse: list[t].verse, total: s, parts: t - i }); break; } } } }); return out; }
export function G5(set, trials = 2000) {
  const all = inSet(set).map(numbersOf), seen = sum(all.map(r => closures(r).length)), random = seeded(505), runs = [];
  for (let t = 0; t < trials; t++) runs.push(sum(all.map(rows => { const pool = shuffle(rows.flat().map(x => x.value), random); let i = 0; return closures(rows.map(l => l.map(x => ({ ...x, value: pool[i++] })))).length; })));
  return { seen, of: sum(all.flat().map(l => l.filter(x => x.value >= 100).length)), ...spread(runs), p: atLeast(seen, runs) };
}

// G6, G7. A form that comes exactly k times in a chapter, against k−1 and k+1.
export function timesInChapter(set, k, trials = 2000) {
  const per = inSet(set).flatMap(b => b.chapters.map(c => { const n = new Map(); for (const w of wordsOf(c)) if (w.length >= 3) n.set(w, (n.get(w) || 0) + 1); const r = [0, 0, 0]; for (const v of n.values()) if (Math.abs(v - k) <= 1) r[v - k + 1]++; return r; })), random = seeded(600 + k), total = per.reduce((a, r) => a.map((x, i) => x + r[i]), [0, 0, 0]), ratio = t => t[1] / Math.max(.5, Math.sqrt(t[0] * t[2]));
  const runs = []; for (let t = 0; t < trials; t++) { const s = [0, 0, 0]; for (let i = 0; i < per.length; i++) { const r = per[Math.floor(random() * per.length)]; s[0] += r[0]; s[1] += r[1]; s[2] += r[2]; } runs.push(ratio(s)); }
  runs.sort((a, b) => a - b); return { seen: total[1], usual: +Math.sqrt(total[0] * total[2]).toFixed(1), beside: [total[0], total[2]], ratio: +ratio(total).toFixed(3), low: +runs[Math.floor(trials * .025)].toFixed(3), high: +runs[Math.floor(trials * .975)].toFixed(3), p: (runs.filter(x => x <= 1).length + 1) / (trials + 1) };
}
export const G6 = set => timesInChapter(set, 7), G7 = set => timesInChapter(set, 10);

// G8. A word that is written as many times as its own value.
export function G8(set, trials = 2000) {
  const n = new Map(); for (const b of inSet(set)) for (const w of b.chapters.flat(2)) n.set(w, (n.get(w) || 0) + 1);
  const by = new Map(); for (const [w, c] of n) { if (w.length < 2) continue; if (!by.has(w.length)) by.set(w.length, []); by.get(w.length).push([w, c, calcGem(w)]); }
  const hits = [...by.values()].flat().filter(([, c, v]) => c === v), random = seeded(808), runs = [];
  for (let t = 0; t < trials; t++) { let k = 0; for (const list of by.values()) for (const [, c] of list) if (c === list[Math.floor(random() * list.length)][2]) k++; runs.push(k); }
  return { seen: hits.length, of: sum([...by.values()].map(l => l.length)), ...spread(runs), p: atLeast(hits.length, runs), words: hits.map(([w, c]) => `${w} ${c}`) };
}

// G9. Common words that keep away from each other, chapter by chapter, inside the same book.
export function together(set, least = 60, only = null) {
  const list = inSet(set), has = new Map(), size = list.map(b => b.chapters.length), offset = []; let N = 0; for (const s of size) { offset.push(N); N += s; }
  list.forEach((b, k) => b.chapters.forEach((c, i) => { for (const w of new Set(wordsOf(c))) { if (w.length < 2) continue; if (!has.has(w)) has.set(w, new Uint8Array(N)); has.get(w)[offset[k] + i] = 1; } }));
  const words = [...has].filter(([w, h]) => (only ? only.has(w) : sum([...h]) >= least)); return { words, size, offset, N };
}
function avoid({ words, size, offset }, pairs = null) {
  const rows = [], per = words.map(([, h]) => size.map((n, k) => { let c = 0; for (let i = offset[k]; i < offset[k] + n; i++) c += h[i]; return c; })), at = words.map(([, h]) => { const l = []; h.forEach((x, i) => { if (x) l.push(i); }); return l; }), place = new Map(words.map(([w], i) => [w, i]));
  const test = (i, j) => { let mean = 0, v = 0; for (let k = 0; k < size.length; k++) { const n = size[k], r = per[i][k], c = per[j][k]; if (n < 2 || !r || !c) continue; mean += r * c / n; v += r * c * (n - r) * (n - c) / (n * n * (n - 1)); } if (v < 1) return; const h = words[j][1]; let o = 0; for (const x of at[i]) o += h[x]; rows.push({ a: words[i][0], b: words[j][0], seen: o, usual: mean, p: lowerTail((o + .5 - mean) / Math.sqrt(v)) }); };
  if (pairs) for (const [a, b] of pairs) { if (place.has(a) && place.has(b)) test(place.get(a), place.get(b)); } else for (let i = 0; i < words.length; i++) for (let j = i + 1; j < words.length; j++) test(i, j);
  return correct(rows);
}
export function G9(set, trials = 200, least = 60) {
  const t = together(set, least), rows = avoid(t), kept = rows.filter(r => r.q <= .05), random = seeded(909), runs = [];
  for (let k = 0; k < trials; k++) runs.push(avoid({ ...t, words: t.words.map(([w, h]) => { const c = new Uint8Array(h); t.size.forEach((n, b) => { const o = t.offset[b]; for (let i = n - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)), x = c[o + i]; c[o + i] = c[o + j]; c[o + j] = x; } }); return [w, c]; }) }).filter(r => r.q <= .05).length);
  return { seen: kept.length, of: rows.length, words: t.words.length, ...spread(runs), p: atLeast(kept.length, runs), rows: kept };
}
export function G9again(set, rows) { const only = new Set(rows.flatMap(r => [r.a, r.b])); return avoid(together(set, 0, only), rows.map(r => [r.a, r.b])); }

export const QUESTIONS = { G1, G2, G3, G4: set => (set === "A" ? G4("דברי הימים א") : set === "B" ? G4("דברי הימים ב") : null), G5, G6, G7, G8, G9,
  // The two corrections that were made after the first run (see the protocol): the first answers stay beside them.
  G2b, G3b, G4b: set => (set === "A" ? G4("דברי הימים א", true) : set === "B" ? G4("דברי הימים ב", true) : null) };
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const ask = process.argv.slice(2), file = fileURLToPath(new URL("deep.json", import.meta.url)); let out = {}; try { out = JSON.parse(readFileSync(file, "utf8")); } catch { /* the first run */ }
  for (const id of ask.length ? ask : Object.keys(QUESTIONS)) for (const set of "ABC") { const at = Date.now(), r = id === "G9" && set !== "A" ? null : QUESTIONS[id](set); if (!r) continue; (out[id] ??= {})[set] = r; const { rows, ...head } = r; console.log(id, set, JSON.stringify(head), `${((Date.now() - at) / 1000).toFixed(1)}s`); writeFileSync(file, `${JSON.stringify(out)}\n`); }
}
