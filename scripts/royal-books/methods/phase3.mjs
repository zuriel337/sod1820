#!/usr/bin/env node
// The third study: the questions of METHODS_PROTOCOL_PHASE3_20261224.md, each with the control that was written there before the first run.
// Every question keeps its answer, also when the answer is "no more than chance". Targum Onkelos (H4) is read from a folder outside the repository:
// the text is not kept here, only what came out.
//   node scripts/royal-books/methods/phase3.mjs H1 H2 …            one question or more, printed as JSON
//   node scripts/royal-books/methods/phase3.mjs --join a.json b.json [--first c.json …]   the parts into phase3.json, with the correction over the five main questions; what the first run gave, where a measurement was repaired after it, is kept beside
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { TORAH, inSet } from "./corpus.mjs";
import { LETTERS, closures, correct, holm, seeded } from "./deep.mjs";
import { breaks } from "./deep-join.mjs";
import { fold, numeral } from "./model.js";
import { LEXICON, oneLetter, readNumbers } from "./numbers.js";
import { skipsOf } from "./build-texts.mjs";
import { chain } from "./tools.js";
const sum = l => l.reduce((a, b) => a + b, 0), mix = (l, random) => { for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
const at = (title, c, v) => `${title} ${numeral(c)}${v ? `, ${numeral(v)}` : ""}`, more = (seen, runs) => (runs.filter(x => x >= seen).length + 1) / (runs.length + 1), less = (seen, runs) => (runs.filter(x => x <= seen).length + 1) / (runs.length + 1);
const spread = runs => { const s = [...runs].sort((a, b) => a - b); return { usual: s[s.length >> 1], low: s[Math.floor(s.length * .025)], high: s[Math.floor(s.length * .975)] }; };
export const PARTS = { torah: () => inSet("A").slice(0, 5), prophets: () => inSet("A").slice(5), writings: () => inSet("B") };

// H1. The longest stretch without each letter, against the same blocks of verses in another order. A block keeps a subject together.
const EDGE = LETTERS.length;
function pieces(book, size) { const verses = book.chapters.flatMap(c => c.map(v => fold(v.join("")))), out = []; for (let i = 0; i < verses.length; i += size) { const s = verses.slice(i, i + size).join(""), p = { n: s.length, first: new Int32Array(EDGE).fill(-1), last: new Int32Array(EDGE).fill(-1), hole: new Int32Array(EDGE) }; for (let k = 0; k < s.length; k++) { const l = LETTERS.indexOf(s[k]); if (p.first[l] < 0) p.first[l] = k; else p.hole[l] = Math.max(p.hole[l], k - p.last[l] - 1); p.last[l] = k; } out.push(p); } return out; }
function longest(order) { const top = new Int32Array(EDGE), open = new Int32Array(EDGE); for (const p of order) for (let l = 0; l < EDGE; l++) { if (p.first[l] < 0) { open[l] += p.n; continue; } top[l] = Math.max(top[l], open[l] + p.first[l], p.hole[l]); open[l] = p.n - p.last[l] - 1; } for (let l = 0; l < EDGE; l++) top[l] = Math.max(top[l], open[l]); return top; }
export function H1(part, size = 10, trials = 2000) {
  const list = PARTS[part]().map(b => pieces(b, size)), random = seeded(1000 + size), seen = longest(list.flat()), runs = Array.from({ length: trials }, () => longest(list.flatMap(b => mix([...b], random)))), bar = LETTERS.map((_, l) => runs.map(r => r[l]).sort((a, b) => a - b)[Math.floor(trials * .95)]), over = r => LETTERS.reduce((n, _, l) => n + (r[l] > bar[l] ? 1 : 0), 0), counts = runs.map(over);
  return { part, size, trials, seen: over(seen), ...spread(counts), p: more(over(seen), counts), letters: holm(LETTERS.map((letter, l) => { const r = runs.map(x => x[l]); return { letter, letters: seen[l], usual: spread(r).usual, bar: bar[l], p: more(seen[l], r) }; })).slice(0, 8) };
}

// H2. Verses that hold all 22 letters, and the ones that lack a single letter, against verses of the same lengths filled with the words of the book.
export function H2(set, trials = 2000) {
  const mask = w => [...fold(w)].reduce((m, c) => m | (1 << LETTERS.indexOf(c)), 0), FULL = (1 << 22) - 1, list = inSet(set).map(b => { const verses = b.chapters.flatMap((c, i) => c.map((v, j) => ({ at: at(b.title, i + 1, j + 1), n: v.length, words: v }))); return { verses, masks: Int32Array.from(verses.flatMap(v => v.words.map(mask))) }; }), random = seeded(2202);
  const lone = m => { const x = FULL & ~m; return x && !(x & (x - 1)) ? 31 - Math.clz32(x) : -1; }, count = masks => { let all = 0; const miss = new Int32Array(22), where = []; list.forEach((b, k) => { let i = 0; const m = masks[k]; b.verses.forEach(v => { let x = 0; for (const e = i + v.n; i < e; i++) x |= m[i]; if (x === FULL) { all++; if (masks === own) where.push(v.at); } else { const l = lone(x); if (l >= 0) { miss[l]++; } } }); }); return { all, miss, where }; };
  const own = list.map(b => b.masks), seen = count(own), runs = [], lacks = []; const pool = list.map(b => Int32Array.from(b.masks)); for (let t = 0; t < trials; t++) { pool.forEach(m => mix(m, random)); const r = count(pool); runs.push(r.all); lacks.push(r.miss); }
  return { set, verses: sum(list.map(b => b.verses.length)), seen: seen.all, ...spread(runs), p: Math.min(1, 2 * Math.min(more(seen.all, runs), less(seen.all, runs))), where: seen.where, one: sum([...seen.miss]), oneUsual: spread(lacks.map(l => sum([...l]))), missing: correct(LETTERS.map((letter, l) => { const r = lacks.map(x => x[l]); return { letter, seen: seen.miss[l], usual: spread(r).usual, p: Math.min(1, 2 * Math.min(more(seen.miss[l], r), less(seen.miss[l], r))) }; })) };
}

// L6. Absence inside a structure: the letters that open the verses, read as an alphabet. Verses in a row with one opening letter count once.
export function L6(set, trials = 5000) {
  const random = seeded(606), rows = []; for (const b of inSet(set)) b.chapters.forEach((c, i) => {
    const open = c.map(v => LETTERS.indexOf(fold(v[0][0]))), { top, path } = chain(open); if (top < 4) { rows.push({ p: 1 }); return; } const bag = [...open]; let n = 0; for (let t = 0; t < trials; t++) if (chain(mix(bag, random)).top >= top) n++;
    const held = new Set(path.map(x => x.l)); rows.push({ where: at(b.title, i + 1), verses: c.length, score: top, p: (n + 1) / (trials + 1), from: LETTERS[path[0].l], to: LETTERS[path.at(-1).l], lacks: LETTERS.filter((_, l) => !held.has(l)).map(letter => ({ letter, opens: open.map((o, v) => (LETTERS[o] === letter ? v + 1 : 0)).filter(Boolean) })) });
  });
  const all = correct(rows); return { of: rows.length, found: all.filter(r => r.q <= .05), next: all.filter(r => r.where && r.q > .05).slice(0, 6) };
}

// H4. A second witness. For a formula of the Torah, the Aramaic word that stands in Onkelos where the usual word stands: is it lacking at the odd place too?
export function H4(file, trials = 5000) {
  const targum = JSON.parse(readFileSync(file, "utf8")), random = seeded(4404), list = [], none = [];
  for (const r of breaks("A").filter(x => TORAH.includes(x.book))) {
    const book = inSet("A").find(b => b.title === r.book), key = (c, v) => `${c} ${v}`, odd = new Set(r.odd.map(o => key(o.c, o.v))), usual = [...new Set(r.places.map(([c, v]) => key(c, v)))].filter(k => !odd.has(k)), aram = k => { const [c, v] = k.split(" ").map(Number); return targum[r.book][c - 1][v - 1]; }, heb = k => { const [c, v] = k.split(" ").map(Number); return book.chapters[c - 1][v - 1]; };
    // The echo is the Aramaic word that goes with the usual word through the whole book (Dice), the odd places
    // left out, and goes with no other word of the formula better. The first run looked for it
    // among the verses of the opener and took a wrong word for most formulas (see the protocol, "changes").
    const rest = []; book.chapters.forEach((ch, i) => ch.forEach((v, j) => { const k = key(i + 1, j + 1); if (!odd.has(k)) rest.push(k); }));
    const tie = (h, w) => { let x = 0, y = 0, both = 0; for (const k of rest) { const p = heb(k).includes(h), q = aram(k).includes(w); if (p) x++; if (q) y++; if (p && q) both++; } return 2 * both / Math.max(1, x + y); }, common = [...new Set(usual.flatMap(heb))].filter(h => h !== r.word && usual.filter(k => heb(k).includes(h)).length >= .8 * usual.length);
    const words = [...new Set(usual.flatMap(aram))].filter(w => usual.filter(k => aram(k).includes(w)).length >= .8 * usual.length).map(w => ({ w, tie: tie(r.word, w) })).filter(x => x.tie >= .5 && common.every(h => tie(h, x.w) < x.tie)).sort((a, b) => b.tie - a.tie);
    if (!words.length) { none.push(`${r.book}: ${r.opener} [${r.word}]`); continue; }
    list.push({ book: r.book, opener: r.opener, word: r.word, echo: words[0].w, tie: +words[0].tie.toFixed(2), usual: usual.length, holds: usual.map(k => aram(k).includes(words[0].w)), odd: [...odd].map(k => { const [c, v] = k.split(" ").map(Number); return { where: at(r.book, c, v), reads: r.odd.find(o => o.c === c && o.v === v).reads, elsewhere: heb(k).includes(r.word), says: aram(k).includes(words[0].w), aramaic: aram(k).slice(0, 14).join(" ") }; }) });
  }
  const real = list.map(l => ({ ...l, odd: l.odd.filter(o => !o.elsewhere) })).filter(l => l.odd.length), n = sum(real.map(l => l.odd.length)), seen = sum(real.map(l => l.odd.filter(o => !o.says).length)), runs = []; for (let t = 0; t < trials; t++) runs.push(sum(real.map(l => { let k = 0; for (let i = 0; i < l.odd.length; i++) if (!l.holds[Math.floor(random() * l.holds.length)]) k++; return k; })));
  return { formulas: list.length, noEcho: none, echoes: list.map(l => `${l.word} = ${l.echo} ${l.tie}`), tested: n, lacking: seen, ...spread(runs), p: more(seen, runs), kept: real.flatMap(l => l.odd.filter(o => o.says).map(o => ({ opener: l.opener, word: l.word, echo: l.echo, times: l.usual, ...o }))), elsewhere: sum(list.map(l => l.odd.filter(o => o.elsewhere).length)) };
}

// H5. Do the breaks of a formula in the Prophets and Writings fall in verses with a written and a read form more than its other places do?
export function H5(trials = 5000) {
  const skips = skipsOf().books, random = seeded(5505), rows = breaks("AB").filter(r => !TORAH.includes(r.book)).map(r => {
    const book = inSet("AB").find(b => b.title === r.book), start = []; let n = 0; for (const c of book.chapters) { start.push(n); n += c.length; } const twice = new Set((skips[r.book] || "").split(" ").filter(Boolean).map(p => Number(p.split(":")[0]))), id = (c, v) => start[c - 1] + v - 1, odd = [...new Set(r.odd.map(o => id(o.c, o.v)))], all = [...new Set(r.places.map(([c, v]) => id(c, v)))];
    return { book: r.book, opener: r.opener, word: r.word, odd: odd.length, all: all.map(x => twice.has(x)), hit: odd.filter(x => twice.has(x)).length, where: r.odd.filter(o => twice.has(id(o.c, o.v))).map(o => `${o.where}: ${o.reads}`) };
  });
  const seen = sum(rows.map(r => r.hit)), runs = []; for (let t = 0; t < trials; t++) runs.push(sum(rows.map(r => { const bag = r.all.slice(); let k = 0; for (let i = 0; i < r.odd; i++) { const j = i + Math.floor(random() * (bag.length - i)); [bag[i], bag[j]] = [bag[j], bag[i]]; if (bag[i]) k++; } return k; })));
  return { formulas: rows.length, odd: sum(rows.map(r => r.odd)), seen, ...spread(runs), p: more(seen, runs), where: rows.filter(r => r.hit).map(r => ({ book: r.book, opener: r.opener, word: r.word, where: r.where })) };
}

// H6. Three numbers or more in a row that make exactly the number after them, with the new reader of numbers.
const YEAR = /^שנ(ה|ים)$/, numbersOf = b => b.chapters.map(c => c.flatMap((words, v) => readNumbers(words).filter(x => !YEAR.test(x.of)).map(x => ({ value: x.value, verse: v + 1, of: x.of }))));
export function H6(set, trials = 2000) {
  const all = inSet(set).map(b => ({ title: b.title, rows: numbersOf(b) })), where = all.flatMap(b => closures(b.rows).map(c => ({ where: at(b.title, c.chapter, c.verse), total: c.total, parts: c.parts }))), random = seeded(6606), runs = [];
  for (let t = 0; t < trials; t++) runs.push(sum(all.map(({ rows }) => { const pool = mix(rows.flat().map(x => x.value), random); let i = 0; return closures(rows.map(l => l.map(x => ({ ...x, value: pool[i++] })))).length; })));
  return { set, seen: where.length, of: sum(all.flatMap(b => b.rows).map(l => l.filter(x => x.value >= 100).length)), ...spread(runs), p: more(where.length, runs), where };
}

// L7. Every total that says it is one: a number with "all" up to six words before it (four in the first run). "Nine hundred years and thirty years" is
// one number; a total of years is made of years and any other total of anything but years; the number of a king's year is not a part of a sum.
const ALL = new Set(["כל", "וכל", "הכל", "כלם", "כלה"]);
export function ages(words) { const out = []; for (const x of readNumbers(words)) { const l = out.at(-1); if (l && YEAR.test(l.of) && YEAR.test(x.of) && x.from === l.to + 1 && /^ו/.test(words[x.from])) { l.value += x.value; l.pieces.push(x); l.to = x.to; l.of = x.of; } else out.push({ ...x, pieces: [x] }); } return out; }
export function totals(set) {
  const out = []; for (const b of inSet(set)) b.chapters.forEach((c, i) => { const list = c.flatMap((words, v) => ages(words).map(x => ({ ...x, verse: v + 1, line: words }))); list.forEach((x, t) => {
    if (x.value < 10 || !x.line.slice(Math.max(0, x.from - 6), x.from).some(w => ALL.has(w))) return; let best = null, s = 0, parts = 0; const same = y => YEAR.test(y.of) === YEAR.test(x.of) && !/^ו?ב?שנת$/.test(y.line[y.from - 1] || ""); for (let k = t - 1; k >= 0; k--) { if (!same(list[k])) continue; parts++; s += list[k].value; const gap = x.value - s; if (parts >= 2 && (!best || Math.abs(gap) < Math.abs(best.gap))) best = { gap, parts, sum: s, from: list[k].verse, first: k, last: t }; if (s > x.value * 1.2) break; }
    out.push({ book: b.title, c: i + 1, v: x.verse, where: at(b.title, i + 1, x.verse), total: x.value, reads: x.line.slice(Math.max(0, x.from - 6), Math.min(x.line.length, x.to + 1)).join(" "), ...(best && Math.abs(best.gap) <= x.value * .1 ? { state: best.gap ? "gap" : "closes", ...best } : { state: "none" }) });
  }); }); return out;
}
export const L7 = set => { const l = totals(set); return { set, of: l.length, closes: l.filter(x => x.state === "closes"), gaps: l.filter(x => x.state === "gap"), none: l.filter(x => x.state === "none").length }; };

// L8. The smallest repair: one number word written with one letter more, less or other. How many of the gaps that could have been would it close?
export function L8(set) {
  const out = []; for (const t of totals(set).filter(x => x.state === "gap")) {
    const c = inSet(set).find(b => b.title === t.book).chapters[t.c - 1], list = c.flatMap((words, v) => ages(words).map(x => ({ ...x, verse: v + 1, line: words }))), end = list[t.last], run = list.slice(t.first, t.last + 1).filter(x => YEAR.test(x.of) === YEAR.test(end.of) && !/^ו?ב?שנת$/.test(x.line[x.from - 1] || "")), reach = new Map();
    run.forEach((x, k) => { for (let i = x.from; i < x.to; i++) { const w = x.line[i], and = /^ו/.test(w) && !LEXICON.includes(w) ? "ו" : "", core = and ? w.slice(1) : w; for (const other of LEXICON) { if (!oneLetter(core, other)) continue; const line = [...x.line]; line[i] = and + other; const now = ages(line).find(y => y.from === x.from); if (!now || now.to !== x.to) continue; const d = (now.value - x.value) * (k === run.length - 1 ? -1 : 1); if (d) reach.set(d, [...(reach.get(d) || []), `${at(t.book, t.c, x.verse)}: ${w} ← ${and + other}`]); } } });
    let unit = 1; while (t.gap % (unit * 10) === 0) unit *= 10; let hits = 0, all = 0; for (let g = unit; g <= t.total * .1; g += unit) for (const s of [g, -g]) { all++; if (reach.has(s)) hits++; }
    out.push({ where: t.where, total: t.total, sum: t.sum, gap: t.gap, parts: t.parts, repair: reach.get(t.gap) || null, reachable: +(hits / all).toFixed(3) });
  } return out;
}

// L9. A total that counts names. A name opens at the head of the list, at the head of a verse or with "and"; the most there can be is when every word
// that does not hang on the one before it is a name too. The stated number is held against both.
const HANG = new Set(["בית", "עין", "באר", "חצר", "קרית", "קריות", "גת", "בעל", "עיר", "תל", "רמת", "אבל", "שער", "בני", "מגדל", "כפר", "היא"]);
export const CITIES = [[15, 21, "קבצאל", 32], [15, 33, "אשתאול", 36], [15, 37, "צנן", 41], [15, 42, "לבנה", 44], [15, 48, "שמיר", 51], [15, 52, "ארב", 54], [15, 55, "מעון", 57], [15, 58, "חלחול", 59], [15, 60, "קרית", 60], [15, 61, "בית", 62], [18, 21, "יריחו", 24], [18, 25, "גבעון", 28], [19, 2, "באר", 6], [19, 7, "עין", 7], [19, 35, "הצדים", 38]];
export function L9() {
  const joshua = inSet("A").find(b => b.title === "יהושע"), cities = CITIES.map(([c, from, head, to]) => {
    const verses = joshua.chapters[c - 1].slice(from - 1, to), last = verses.at(-1), cut = last.findIndex((w, i) => w === "ערים" && readNumbers(last.slice(i + 1))[0]?.from === 0), stated = readNumbers(last.slice(cut + 1))[0].value; let least = 0, most = 0;
    verses.forEach((v, i) => { const words = v.slice(i ? 0 : v.indexOf(head), v === last ? cut : undefined).filter(w => w !== "כל"); words.forEach((w, k) => { const opens = !k || /^ו/.test(w), hangs = k && (w === "היא" || HANG.has(words[k - 1].replace(/^ו/, ""))); if (opens) { least++; most++; } else if (!hangs) most++; }); });
    return { where: `יהושע ${numeral(c)}, ${numeral(from)}–${numeral(to)}`, stated, least, most, state: stated >= least && stated <= most ? "fits" : stated < least ? "more names" : "fewer names" };
  });
  const kings = joshua.chapters[11].slice(8, 24).flat().filter(w => w === "אחד").length, levites = joshua.chapters[20].map((v, i) => [i + 1, readNumbers(v).map(x => x.value)]).filter(([i]) => [19, 26, 33, 38, 39].includes(i));
  return { cities, kings: { stated: 31, counted: kings }, levites };
}

// L10 (added after the first run). The same list written twice, Ezra 2 and Nehemiah 7: how do numbers part from each other when a list is copied?
export function L10() {
  const list = (title, c, from, to) => inSet("B").find(b => b.title === title).chapters[c - 1].slice(from - 1, to).map(v => ({ words: v, x: readNumbers(v).at(-1) })).filter(r => r.x && r.x.to === r.words.length).map(r => ({ name: r.words.slice(0, r.x.from).join(" "), value: r.x.value, number: r.words.slice(r.x.from).map(w => w.replace(/^ו(?=.{2})/, "")) }));
  const a = list("עזרא", 2, 3, 60), b = list("נחמיה", 7, 8, 62), key = n => n.replace(/^(בני|אנשי) (בית (?=עזמות))?/, "").replace(/ל?ה?[ויא]/g, "").split(" ").slice(0, 2).join(" "), used = new Set(), pairs = [], alone = [];
  for (const r of a) { const m = b.find(x => !used.has(x) && key(x.name) === key(r.name)); if (!m) { alone.push(["עזרא", r.name, r.value]); continue; } used.add(m); const left = [...r.number], extra = []; for (const w of m.number) { const i = left.indexOf(w); if (i >= 0) left.splice(i, 1); else extra.push(w); } pairs.push({ name: r.name, ezra: r.value, nehemiah: m.value, ...(r.value === m.value ? {} : { from: left, to: extra, one: Math.max(left.length, extra.length) === 1, letter: left.length === 1 && extra.length === 1 && oneLetter(left[0], extra[0]) }) }); }
  b.filter(x => !used.has(x)).forEach(x => alone.push(["נחמיה", x.name, x.value]));
  return { pairs: pairs.length, same: pairs.filter(p => p.ezra === p.nehemiah).length, differ: pairs.filter(p => p.ezra !== p.nehemiah), alone, sums: [sum(a.map(x => x.value)), sum(b.map(x => x.value))], stated: 42360 };
}

const RUN = { "H1-torah": () => H1("torah"), "H1-prophets": () => H1("prophets"), "H1-writings": () => H1("writings"), H1scale: () => ["torah", "prophets", "writings"].flatMap(p => [1, 3, 30].map(s => { const { letters, ...r } = H1(p, s, 1000); return r; })), "H2-A": () => H2("A"), "H2-B": () => H2("B"), "L6-AB": () => L6("AB"), "L6-C": () => L6("C"), H4: () => H4(process.env.ONKELOS), H5: () => H5(), "H6-A": () => H6("A"), "H6-BC": () => H6("BC"), "L7-AB": () => L7("AB"), "L7-C": () => L7("C"), "L8-AB": () => L8("AB"), L9: () => L9(), L10: () => L10() };
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv[2] === "--join") { const files = process.argv.slice(3), cut = files.indexOf("--first"), all = l => Object.assign({}, ...l.map(f => JSON.parse(readFileSync(f, "utf8")))), out = all(cut < 0 ? files : files.slice(0, cut)); if (cut >= 0) out.first = all(files.slice(cut + 1)); out.main = holm(["H1-torah", "H2-A", "H4", "H5", "H6-A"].map(id => ({ id, p: out[id].p }))); writeFileSync(fileURLToPath(new URL("phase3.json", import.meta.url)), `${JSON.stringify(out)}\n`); console.log(JSON.stringify(out.main)); }
  else { const out = {}; for (const id of process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(RUN)) { const t = Date.now(); out[id] = RUN[id](); console.error(id, `${((Date.now() - t) / 1000).toFixed(1)}s`); } console.log(JSON.stringify(out)); }
}
