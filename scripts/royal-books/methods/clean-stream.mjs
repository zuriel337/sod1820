#!/usr/bin/env node
// A trial, never the stream that the ciphers use: the same letters without the ones that are not text (paragraph marks, and the second half of a
// written/read pair), each letter numbered in both. Nothing is written over: tools/els/data stays as it is, and so does every saved research.
// The trial is kept as the list of the removed places, so the two numberings can always be turned into each other and no second corpus is made.
//   node scripts/royal-books/methods/clean-stream.mjs                       the version, its map and the word trial
//   node scripts/royal-books/methods/clean-stream.mjs --records file.json    saved ciphers: [[term, skip, "L"|"h", "p"|"", start?], …]; only counts are printed
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { extraLetters, places } from "./cipher-audit.mjs";
import { seeded } from "./deep.mjs";
import { fold } from "./model.js";
const root = fileURLToPath(new URL("../../../tools/els/data/", import.meta.url)), meta = JSON.parse(readFileSync(`${root}tk-meta.json`, "utf8")), RAW = readFileSync(`${root}tk-letters.txt`, "utf8").trim(), T = meta.torahLetters;
export function cleanStream() {
  const { extra } = extraLetters(), ranges = []; let letters = ""; for (let i = 0; i < RAW.length;) { let j = i; while (j < RAW.length && extra[j] === extra[i]) j++; if (extra[i]) ranges.push([i, j - i]); else letters += RAW.slice(i, j); i = j; }
  return { letters, ranges, ...numbering(ranges) };
}
/** The two numberings, from the removed places alone. Letters are numbered from 1. */
export function numbering(ranges) {
  const ends = []; let gone = 0; const steps = ranges.map(([from, n]) => { const step = { from, n, gone }; gone += n; ends.push(from + n - gone); return step; });
  const find = (test) => { let a = 0, b = steps.length; while (a < b) { const m = (a + b) >> 1; if (test(steps[m])) a = m + 1; else b = m; } return a; };
  return { removed: gone, toClean: old => { const k = find(s => s.from < old); if (!k) return old; const s = steps[k - 1]; return old <= s.from + s.n ? null : old - s.gone - s.n; }, toOld: now => { const k = find(s => s.from - s.gone < now); if (!k) return now; const s = steps[k - 1]; return now + s.gone + s.n; } };
}
export const WORDS = ["משיח", "תורה", "ישראל", "ירושלים", "משה", "אהרן", "דוד", "שלמה", "יהודה", "אברהם", "גאולה", "אהבה"];
const CODE = new Map([..."אבגדהוזחטיכלמנסעפצקרשת"].map((c, i) => [c, i])), bytes = s => Uint8Array.from(s, c => CODE.get(c));
// How many times the words stand in the Prophets and Writings of a stream, skips 2–100, forward and backward; `mark` collects each place.
function count(stream, mark) {
  const at = Array.from({ length: 22 }, () => []); stream.forEach((c, i) => at[c].push(i)); const out = WORDS.map(() => 0);
  WORDS.forEach((word, k) => { const w = bytes(fold(word)), n = w.length; for (const q of [w, w.slice().reverse()]) for (let s = 2; s <= 100; s++) { const span = (n - 1) * s; for (const i of at[q[0]]) { if (i + span >= stream.length) break; let j = 1; while (j < n && stream[i + j * s] === q[j]) j++; if (j === n) { out[k]++; mark?.(k, i, s, q === w); } } if (n && q !== w) continue; } }); return out;
}
export function trial(times = 20) {
  const clean = cleanStream(), old = bytes(fold(RAW.slice(T))), now = bytes(fold(clean.letters.slice(T))), seen = new Set(), same = WORDS.map(() => 0), a = count(old, (k, i, s, f) => seen.add(`${k} ${i} ${s} ${f}`)), b = count(now, (k, i, s, f) => { const from = clean.toOld(i + T + 1) - T - 1; if (seen.has(`${k} ${from} ${s} ${f}`)) { const n = fold(WORDS[k]).length; let ok = true; for (let j = 1; j < n && ok; j++) ok = clean.toOld(i + j * s + T + 1) - T - 1 === from + j * s; if (ok) same[k]++; } });
  const random = seeded(33700), runs = Array.from({ length: times }, () => { const drop = new Uint8Array(old.length); for (const [, n] of clean.ranges) { let i; do i = Math.floor(random() * (old.length - n)); while (drop.subarray(i, i + n).some(Boolean)); drop.fill(1, i, i + n); } return count(old.filter((_, i) => !drop[i])); });
  const total = l => l.reduce((x, y) => x + y, 0), totals = runs.map(total).sort((x, y) => x - y);
  return { words: WORDS.map((word, k) => ({ word, now: a[k], clean: b[k], same: same[k] })), now: total(a), clean: total(b), same: total(same), random: { times, low: totals[0], middle: totals[times >> 1], high: totals.at(-1) } };
}
// Does the word stand anywhere in the clean letters at this skip? Starts from the places of its first letter only.
function finder(letters) { const stream = bytes(fold(letters)), at = Array.from({ length: 22 }, () => []); stream.forEach((c, i) => at[c].push(i)); return (term, s) => { const w = bytes(fold(term.replace(/[^א-ת]/g, ""))), span = (w.length - 1) * s; for (const q of [w, w.slice().reverse()]) for (const i of at[q[0]]) { if (i + span >= stream.length) break; let j = 1; while (j < q.length && stream[i + j * s] === q[j]) j++; if (j === q.length) return true; } return false; }; }
export function saved(file, part = 0, of = 1) {
  const clean = cleanStream(), out = { ciphers: 0, torah: 0, untouched: 0, gone: 0, elsewhere: 0, moved: [], skipChange: [] }, rows = [], has = finder(clean.letters);
  for (const [term, skip, shown, pub, start] of JSON.parse(readFileSync(file, "utf8")).filter((_, i) => i % of === part)) {
    let l = places(RAW, term, skip); if (start != null) { const m = l.filter(x => x.from === start || x.to === start); if (m.length) l = m; } if (!l.length) { out.gone++; rows.push({ shown, state: "not in the present stream" }); continue; } out.ciphers++;
    if (l.every(x => x.to < T)) { out.torah++; rows.push({ shown, state: "torah" }); continue; }
    const x = l[0], n = fold(term.replace(/[^א-ת]/g, "")).length, to = Array.from({ length: n }, (_, k) => clean.toClean(x.from + k * skip + 1)), steps = to.slice(1).map((p, k) => (p == null || to[k] == null ? null : p - to[k])), whole = steps.every(s => s === skip); if (whole) { out.untouched++; out.moved.push(x.from + 1 - to[0]); rows.push({ shown, state: "same letters, new number", by: x.from + 1 - to[0] }); continue; }
    const again = places(clean.letters, term, skip), lost = to.filter(p => p == null).length; if (again.length) out.elsewhere++;
    let near = null; if (!again.length) for (let d = 1; d <= skip && near == null && d <= 1000; d++) for (const s of [skip - d, skip + d]) if (s > 1 && has(term, s)) { near = s; break; }
    rows.push({ shown, skip, letters: n, state: again.length ? "same skip, other letters" : near ? "other skip" : "none near", lost, steps: steps.filter(s => s != null).map(s => s - skip), near });
  } return { ...out, rows };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv[2] === "--records") { const r = saved(process.argv[3], Number(process.argv[4] || 0), Number(process.argv[5] || 1)); console.log(JSON.stringify(r)); }
  else {
    const clean = cleanStream(), version = createHash("sha256").update(clean.letters).digest("hex"), present = createHash("sha256").update(RAW).digest("hex"); let bad = 0; for (let i = 1; i <= clean.letters.length; i += 1) if (RAW[clean.toOld(i) - 1] !== clean.letters[i - 1] || clean.toClean(clean.toOld(i)) !== i) bad++;
    const books = meta.books.map((title, b) => { const from = clean.toClean(meta.bookLetterStart[b] + 1) ?? clean.toClean(meta.bookLetterStart[b] + 2); return [title, meta.bookLetterStart[b] + 1, from]; });
    const out = { trial: "tk-clean-1", basedOn: present.slice(0, 16), version: version.slice(0, 16), letters: { now: RAW.length, clean: clean.letters.length, removed: clean.removed, places: clean.ranges.length }, roundTripErrors: bad, books, words: trial(), removed: clean.ranges.map(([a, n]) => (n === 1 ? a + 1 : [a + 1, n])) };
    writeFileSync(fileURLToPath(new URL("clean-stream.json", import.meta.url)), `${JSON.stringify(out)}\n`); const { removed, ...rest } = out; console.log(JSON.stringify(rest));
  }
}
