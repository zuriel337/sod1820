#!/usr/bin/env node
// A read-only audit: what the letter stream of the ciphers holds in the Prophets and Writings that is not text, and what would move without it.
// It changes nothing: neither the stream (tools/els/data/tk-letters.txt), nor a record, nor the search engine.
//   node scripts/royal-books/methods/cipher-audit.mjs [records.json]      records: [[term, skip, "L" shown | "h" hidden, "p" public, start?], …]
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { NAKH, skipsOf } from "./build-texts.mjs";
import { fold } from "./model.js";
const root = fileURLToPath(new URL("../../../tools/els/data/", import.meta.url)), data = n => readFileSync(root + n, "utf8"), meta = JSON.parse(data("tk-meta.json")), RAW = data("tk-letters.txt").trim(), SHOWN = data("tk-vtext.txt").trim().split("\n"), CHAPTERS = data("tk-vchap.txt").trim().split("|").map(b => b.split(",").map(Number));
export function extraLetters() {
  const extra = new Uint8Array(RAW.length), rows = []; let line = 0, at = 0; const skips = skipsOf().books;
  meta.books.forEach((title, b) => {
    const size = CHAPTERS[b].reduce((x, y) => x + y, 0), drop = new Map((skips[title] || "").split(" ").filter(Boolean).map(p => p.split(":")).map(([v, l]) => [Number(v), new Set(l.split(",").map(Number))])), row = { title, letters: 0, marks: 0, twice: 0 };
    // The Torah in the stream is already clean (304,805 letters); only its display text has the marks.
    if (b < 5) { line += size; at = meta.bookLetterStart[b + 1]; rows.push({ ...row, letters: at - meta.bookLetterStart[b] }); return; }
    if (at !== meta.bookLetterStart[b]) throw new Error(`stream_and_text_part_at_${title}`);
    for (let v = 0; v < size; v++) {
      const raw = SHOWN[line + v].replace(/[^א-ת ]/g, " ").trim().split(/\s+/), nakh = true; let order = -1, open = false;
      for (const w of raw) {
        const mark = nakh && /^[פס]$/.test(w); if (!mark) { if (!(nakh && w === "ם" && open)) order++; }
        open = /ירושל$/.test(w); const second = !mark && drop.get(v)?.has(order); row.letters += w.length; if (mark) row.marks++; if (second) row.twice += w.length;
        if (mark || second) extra.fill(1, at, at + w.length); at += w.length;
      }
    }
    line += size; rows.push(row);
  });
  if (at !== RAW.length) throw new Error("stream_and_text_part_at_the_end"); return { extra, rows };
}
const norm = t => fold(t.replace(/[^א-ת]/g, ""));
/** Every place where the term stands in the stream at this skip, forward or backward. */
export function places(stream, term, skip) { const t = norm(term), out = []; for (const w of [t, [...t].reverse().join("")]) { const span = (w.length - 1) * skip; for (let i = stream.indexOf(w[0]); i >= 0 && i + span < stream.length; i = stream.indexOf(w[0], i + 1)) { let k = 1; while (k < w.length && stream[i + k * skip] === w[k]) k++; if (k === w.length) out.push({ from: i, to: i + span, back: w !== t }); } if (t === [...t].reverse().join("")) break; } return out; }
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { extra, rows } = extraLetters(), before = new Int32Array(RAW.length + 1); for (let i = 0; i < RAW.length; i++) before[i + 1] = before[i] + extra[i];
  const clean = [...RAW].filter((_, i) => !extra[i]).join(""), n = before[RAW.length], T = meta.torahLetters; console.log(JSON.stringify({ letters: RAW.length, extra: n, marks: rows.reduce((s, r) => s + r.marks, 0), twice: rows.reduce((s, r) => s + r.twice, 0), inTorah: before[T], clean: clean.length, one_in: Math.round((RAW.length - T) / n) }));
  console.log(rows.slice(5).map(r => `${r.title} ${r.marks}+${r.twice}/${r.letters}`).join(" | "));
  // How far a cipher can reach before it meets a letter that is not text.
  for (const span of [50, 100, 200, 500, 1000, 2000, 5000]) { let ok = 0, all = 0; for (let i = T; i + span <= RAW.length; i += 7) { all++; if (before[i + span] === before[i]) ok++; } console.log(`span ${span}: untouched ${(100 * ok / all).toFixed(1)}%`); }
  const book = i => { let b = 0; while (b + 1 < meta.books.length && meta.bookLetterStart[b + 1] <= i) b++; return meta.books[b]; };
  if (process.argv[2]) for (const [term, skip, shown, pub, start] of JSON.parse(readFileSync(process.argv[2], "utf8"))) { let l = places(RAW, term, skip); if (start != null) { const m = l.filter(x => x.from === start || x.to === start); if (m.length) l = m; } const c = places(clean, term, skip); console.log([shown === "L" ? "shown" : "hidden", pub ? "public" : "private", pub || shown === "L" ? term : "–", skip, `${l.length} place(s)`, l.map(x => { const inside = before[x.to + 1] - before[x.from], own = Array.from({ length: norm(term).length }, (_, k) => extra[x.from + k * skip]).filter(Boolean).length; return `${book(x.from)}–${book(x.to)}${x.from < T ? " (starts in the Torah)" : ""}: ${inside} extra inside, ${own} of its letters is one`; }).join(" / "), `clean: ${c.length}`].join(" | ")); }
  for (const term of ["משיח", "תורה", "ישראל", "ירושלים"]) { let a = 0, b = 0, same = 0; for (let s = 2; s <= 60; s++) { const x = places(RAW, term, s).filter(p => p.from >= T), y = places(clean, term, s).filter(p => p.from >= T); a += x.length; b += y.length; same += x.filter(p => before[p.to + 1] === before[p.from]).length; } console.log(`${term} skips 2–60: now ${a}, clean ${b}, the same places ${same}`); }
}
