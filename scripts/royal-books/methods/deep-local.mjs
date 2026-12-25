#!/usr/bin/env node
// The local scans and the combinations of METHODS_PROTOCOL_PHASE2_20261224.md: single places in the whole Tanakh, each held against every place that
// was searched. Writes deep-local.json. Exact counts are facts; a p says how often a place like it comes where nobody looked.
//   node scripts/royal-books/methods/deep-local.mjs [L1 L2 …]
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { books, inSet } from "./corpus.mjs";
import { LETTERS, chronicles, correct, holm, numbersOf, parallels, seeded } from "./deep.mjs";
import { compare, fold, numeral } from "./model.js";
const sum = l => l.reduce((a, b) => a + b, 0), at = (book, chapter, verse) => `${book.title} ${numeral(chapter)}${verse ? `, ${numeral(verse)}` : ""}`;
const tanakh = () => inSet("AB");
const holesOf = (all, letter) => { const out = []; let last = -1; for (let i = all.indexOf(letter); ; i = all.indexOf(letter, i + 1)) { const end = i < 0 ? all.length : i; if (end - last > 1) out.push([last + 1, end - last - 1]); if (i < 0) return out; last = i; } };
const lacking = (holes, size) => holes.reduce((s, [, n]) => s + Math.max(0, n - size + 1), 0);

// L1. Every chapter and every letter that ought to come at least five times there. The larger of two chances is kept.
export function L1() {
  const list = tanakh(), texts = list.map(b => b.chapters.map(c => fold(c.flat().join("")))), whole = texts.map(t => t.join("")), total = sum(whole.map(w => w.length)), rows = []; let cells = 0;
  for (const letter of LETTERS) { const holes = whole.map(w => holesOf(w, letter)); list.forEach((b, k) => { const rate = (whole[k].split(letter).length - 1) / whole[k].length; texts[k].forEach((t, i) => { const usual = rate * t.length; if (usual < 5) return; cells++; if (t.includes(letter)) return; const share = sum(holes.map(h => lacking(h, t.length))) / total; rows.push({ where: at(b, i + 1), letter, letters: t.length, usual: +usual.toFixed(1), share, model: Math.exp(t.length * Math.log(1 - rate)), p: Math.max(share, Math.exp(t.length * Math.log(1 - rate))) }); }); }); }
  return { of: cells, found: rows.length, rows: correct(rows, cells).slice(0, 12) };
}

// D7. The longest stretch without each letter, in the Torah and in the rest, against the same verses in another order.
export function records(set, trials = 4000) {
  const list = set === "torah" ? inSet("A").slice(0, 5) : set === "prophets" ? inSet("A").slice(5) : inSet("B"), verses = list.flatMap(b => b.chapters.flatMap((c, i) => c.map((v, j) => ({ t: fold(v.join("")), at: at(b, i + 1, j + 1) })))), all = verses.map(v => v.t).join(""), starts = []; let n = 0; for (const v of verses) { starts.push(n); n += v.t.length; }
  const find = x => { let a = 0, b = starts.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (starts[m] <= x) a = m; else b = m - 1; } return verses[a].at; }, order = verses.map(v => v.t), random = seeded(707), best = LETTERS.map(l => holesOf(all, l).reduce((a, b) => (b[1] > a[1] ? b : a))), runs = LETTERS.map(() => []);
  for (let t = 0; t < trials; t++) { for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; } const s = order.join(""); LETTERS.forEach((l, k) => { let top = 0, last = -1; for (let i = s.indexOf(l); ; i = s.indexOf(l, i + 1)) { const e = i < 0 ? s.length : i; if (e - last - 1 > top) top = e - last - 1; if (i < 0) break; last = i; } runs[k].push(top); }); }
  return holm(LETTERS.map((letter, k) => { const r = [...runs[k]].sort((a, b) => a - b); return { letter, letters: best[k][1], from: find(best[k][0]), to: find(best[k][0] + best[k][1] - 1), usual: r[r.length >> 1], top: r.at(-1), p: (r.filter(x => x >= best[k][1]).length + 1) / (trials + 1) }; }));
}

// C8 (added after the first run). Do the longest stretches of different letters stand in one place? The most letters whose record covers one verse.
export function meeting(trials = 1000) {
  const list = inSet("A").slice(0, 5), verses = list.flatMap(b => b.chapters.flatMap((c, i) => c.map((v, j) => ({ t: fold(v.join("")), at: at(b, i + 1, j + 1) })))), random = seeded(808);
  const most = order => { const all = order.map(v => v.t).join(""), marks = []; for (const l of LETTERS) { const [from, size] = holesOf(all, l).reduce((a, b) => (b[1] > a[1] ? b : a)); marks.push([from, 1, l], [from + size, -1, l]); } marks.sort((a, b) => a[0] - b[0] || a[1] - b[1]); let n = 0, best = 0, where = 0, who = []; const on = new Set(); for (const [x, d, l] of marks) { n += d; if (d > 0) on.add(l); else on.delete(l); if (n > best) { best = n; where = x; who = [...on]; } } return { best, where, who, all }; };
  const seen = most(verses), runs = []; let n = 0, place = ""; for (const v of verses) { if (n <= seen.where && seen.where < n + v.t.length) place = v.at; n += v.t.length; }
  const order = [...verses]; for (let t = 0; t < trials; t++) { for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; } runs.push(most(order).best); } runs.sort((a, b) => a - b);
  return { letters: seen.who, place, seen: seen.best, usual: runs[trials >> 1], top: runs.at(-1), p: (runs.filter(x => x >= seen.best).length + 1) / (trials + 1) };
}

// L2. Words of twenty books and more that one book does without, though it is long enough for five of them.
export function L2() {
  const list = tanakh(), words = list.map(b => b.chapters.flat(2)), count = words.map(l => { const m = new Map(); for (const w of l) m.set(w, (m.get(w) || 0) + 1); return m; }), all = new Map(); for (const m of count) for (const [w, c] of m) { const r = all.get(w) || [0, 0]; r[0] += c; r[1]++; all.set(w, r); }
  const size = sum(words.map(l => l.length)), rows = []; let cells = 0;
  for (const [w, [n, has]] of all) if (has >= 20) list.forEach((b, k) => {
    const usual = (n - (count[k].get(w) || 0)) * words[k].length / (size - words[k].length); if (usual < 5) return; cells++; if (count[k].get(w)) return;
    const rest = words.flatMap((l, i) => (i === k ? [] : l)); let last = -1, free = 0; const L = words[k].length; for (let i = 0; i <= rest.length; i++) if (i === rest.length || rest[i] === w) { free += Math.max(0, i - last - 1 - L + 1); last = i; }
    rows.push({ book: b.title, word: w, usual: +usual.toFixed(1), p: Math.max(free / (rest.length - L + 1), 1 / (rest.length / L)) });
  });
  return { of: cells, found: rows.length, rows: correct(rows, cells).slice(0, 60) };
}

// C3. What Chronicles leaves out and what it adds: every word of the passages it shares with Samuel and Kings, kept or dropped, against all words there.
export function dropped(part) {
  const pairs = chronicles(part), best = new Map(), added = new Map(); for (const p of pairs) for (const side of ["a", "b"]) { const key = side === "a" ? `${p.a.title} ${p.i}` : `${p.b.title} ${p.j}`, m = side === "a" ? best : added; if (!m.has(key) || m.get(key).shared < p.shared) m.set(key, p); }
  const tally = (m, side) => { const words = new Map(); let kept = 0, lost = 0; for (const p of m.values()) { const { parts } = compare({ verses: p.a.chapters[p.i] }, { from: 0, to: p.a.chapters[p.i].length - 1 }, { verses: p.b.chapters[p.j] }, { from: 0, to: p.b.chapters[p.j].length - 1 }); parts.forEach((x, k) => { const near = parts[k - 1]?.kind !== "differ" && parts[k + 1]?.kind !== "differ" && parts[k - 1] && parts[k + 1] && x[side].length <= 6; if (x.kind === "differ" && !near) return; for (const w of x[side]) { if (!w) continue; const r = words.get(w) || [0, 0]; if (x.kind === "differ") { r[1]++; lost++; } else { r[0]++; kept++; } words.set(w, r); } }); }
    const rate = lost / (kept + lost), rows = [...words].filter(([, [k, l]]) => k + l >= 8).map(([word, [k, l]]) => { const n = k + l; let up = 0, down = 0, c = Math.pow(1 - rate, n); for (let i = 0; i <= n; i++) { if (i >= l) up += c; if (i <= l) down += c; c *= (n - i) / (i + 1) * rate / (1 - rate); } return { word, n, changed: l, rate: +(l / n).toFixed(2), p: Math.min(1, 2 * Math.min(up, down)) }; }); return { rate: +rate.toFixed(3), words: kept + lost, rows: correct(rows) }; };
  return { left: tally(best, "a"), put: tally(added, "b") };
}

// L3, over a whole book. An opening of 2–4 words that comes eight times or more: which word follows it (within `span` words) every time but once.
export function bookLists(set, least = 8, span = 12) {
  const out = [];
  for (const b of inSet(set)) {
    const flat = b.chapters.flatMap((c, i) => c.flatMap((v, j) => v.map(w => [w, i + 1, j + 1]))), at_ = new Map();
    for (let n = 4; n >= 2; n--) for (let i = 0; i + n <= flat.length; i++) { const key = flat.slice(i, i + n).map(x => x[0]).join(" "); const l = at_.get(key); if (l) l.push(i); else at_.set(key, [i]); }
    for (const [opener, places] of at_) { if (places.length < least) continue; const n = opener.split(" ").length, items = places.map(p => flat.slice(p + n, p + n + span).map(x => x[0])), has = new Map(); items.forEach((it, i) => new Set(it).forEach(w => (has.has(w) ? has.get(w).push(i) : has.set(w, [i]))));
      for (const [word, l] of has) if (l.length === items.length - 1) { const odd = items.findIndex((_, i) => !l.includes(i)), [, c, v] = flat[places[odd]]; out.push({ book: b.title, opener, times: places.length, word, where: at(b, c, v), text: `${opener} ${items[odd].join(" ")}`, common: [...has].filter(([, x]) => x.length === items.length).map(([w]) => w) }); } }
  }
  return out.sort((a, b) => b.times - a.times);
}

// L4. A stated total that its parts miss by the size of one written number.
export function nearSums(set) {
  const out = []; for (const b of inSet(set)) numbersOf(b).forEach((list, c) => { for (let t = 3; t < list.length; t++) { if (list[t].value < 100) continue; let s = 0; for (let i = t - 1; i >= 0; i--) { s += list[i].value; const gap = list[t].value - s; if (t - i >= 3 && gap && Math.abs(gap) <= list[t].value * .05 && /^[1-9]0*$/.test(String(Math.abs(gap)))) { out.push({ where: at(b, c + 1, list[t].verse), total: list[t].value, parts: t - i, sum: s, gap }); break; } if (s > list[t].value * 1.05) break; } } });
  return out;
}

const RUN = { L1, C8: meeting, "D7-torah": () => records("torah"), "D7-prophets": () => records("prophets", 1000), "D7-writings": () => records("writings", 2000), L2, "C3-1": () => dropped("דברי הימים א"), "C3-2": () => dropped("דברי הימים ב"), L3: () => bookLists("AB"), L4: () => nearSums("AB") };
if (process.argv[1] === fileURLToPath(import.meta.url)) { const file = fileURLToPath(new URL("deep-local.json", import.meta.url)); let out = {}; try { out = JSON.parse(readFileSync(file, "utf8")); } catch { /* the first run */ } for (const id of process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(RUN)) { const t = Date.now(); out[id] = RUN[id](); console.log(id, `${((Date.now() - t) / 1000).toFixed(1)}s`); writeFileSync(file, `${JSON.stringify(out)}\n`); } }
