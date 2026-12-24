#!/usr/bin/env node
// The other texts of the methods study: the Prophets and Writings, two books of the hall and three tractates. One more projection of the corpus the site already
// has (tools/els/data), never a second one: the display text minus what is not text. For the private review only; the product reads none of this.
//   node scripts/royal-books/methods/build-texts.mjs <out folder>                       write the packs
//   node scripts/royal-books/methods/build-texts.mjs --skips <folder with book files>    rebuild nakh-skips.json against a plain public-domain text
// What is not text: the paragraph marks פ ס, the open piece of ירושל ם, and the second half of a written/read pair. The pairs cannot be told
// from the letters alone, so they are kept as a list of places (nakh-skips.json), found once by comparing word by word.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
const ALPHABET = "אבגדהוזחטיךכלםמןנסעףפץצקרשת", root = fileURLToPath(new URL("../../../", import.meta.url)), here = name => fileURLToPath(new URL(name, import.meta.url));
const data = name => readFileSync(join(root, "tools/els/data", name), "utf8");
export const encode = word => [...word].map(c => String.fromCharCode(97 + ALPHABET.indexOf(c))).join("");
const BOOKS = JSON.parse(data("tk-meta.json")).books, CHAPTERS = data("tk-vchap.txt").trim().split("|").map(book => book.split(",").map(Number)), SHOWN = data("tk-vtext.txt").trim().split("\n");
const words = line => { const list = line.replace(/[^א-ת ]/g, " ").trim().split(/\s+/).filter(w => !/^[פס]$/.test(w)); for (let i = 1; i < list.length; i++) if (list[i] === "ם" && /ירושל$/.test(list[i - 1])) list.splice(--i, 2, `${list[i]}ם`); return list; };
export function nakhBook(index, skips) {
  const from = CHAPTERS.slice(0, index).flat().reduce((a, b) => a + b, 0), size = CHAPTERS[index].reduce((a, b) => a + b, 0), drop = new Map((skips[BOOKS[index]] || "").split(" ").filter(Boolean).map(p => p.split(":")).map(([v, list]) => [Number(v), new Set(list.split(",").map(Number))]));
  return { title: BOOKS[index], chapters: CHAPTERS[index], verses: Array.from({ length: size }, (_, v) => words(SHOWN[from + v]).filter((_, i) => !drop.get(v)?.has(i))) };
}
export const NAKH = BOOKS.slice(5);
export const skipsOf = () => JSON.parse(readFileSync(here("nakh-skips.json"), "utf8"));
export const nakhText = title => nakhBook(BOOKS.indexOf(title), skipsOf().books);
// A book of the hall as its pages were read by machine. Fit for trying a method, not for a fact: the letters were not proofread.
export function hallBook(slug, title) {
  const { pages } = JSON.parse(readFileSync(join(root, `public/book-data/${slug}.page-text.json`), "utf8")), verses = [], units = [];
  for (const page of pages) { const list = page.text.split(/[.:\n]/).map(t => t.replace(/["״'׳]/g, "").replace(/[^א-ת]+/g, " ").trim().split(" ").filter(Boolean)).filter(l => l.length); if (!list.length) continue; units.push([`עמוד ${page.pdf_page}`, verses.length]); verses.push(...list); }
  return { title, units, verses };
}
const pack = book => ({ title: book.title, ...(book.note && { note: book.note }), ...(book.chapters ? { chapters: book.chapters } : { units: book.units }), text: book.verses.map(v => v.map(encode).join(" ")).join("\n") });

// Longest common order of two word lists; what the first has and the second does not is a place to skip.
function extra(a, b) {
  const L = Array.from({ length: a.length + 1 }, () => new Uint16Array(b.length + 1)), like = (x, y) => (x === y ? 3 : x.replace(/[וי]/g, "") === y.replace(/[וי]/g, "") ? 2 : 0);
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) L[i][j] = Math.max(L[i + 1][j], L[i][j + 1], like(a[i], b[j]) && L[i + 1][j + 1] + like(a[i], b[j]));
  const out = []; let i = 0, j = 0;
  while (i < a.length) { const s = j < b.length ? like(a[i], b[j]) : 0; if (s && L[i][j] === L[i + 1][j + 1] + s) { i++; j++; } else if (j < b.length && L[i][j] === L[i][j + 1]) j++; else out.push(i++); }
  return out;
}
if (process.argv[2] === "--skips") {
  const books = {}; let n = 0;
  for (const title of NAKH) {
    const plain = JSON.parse(readFileSync(join(process.argv[3], `${title}.json`), "utf8")).chapters.flat().map(t => t.replace(/\[[^\]]*\]/g, " ").replace(/־/g, " ").replace(/[^א-ת ]/g, "").trim().split(/\s+/));
    books[title] = nakhBook(BOOKS.indexOf(title), {}).verses.flatMap((list, v) => { if (list.length <= plain[v].length) return []; const drop = extra(list, plain[v]).slice(0, list.length - plain[v].length); n += drop.length; return drop.length ? [`${v}:${drop.join(",")}`] : []; }).join(" ");
  }
  writeFileSync(here("nakh-skips.json"), `${JSON.stringify({ compared: "Tanach with Text Only (public domain), www.sefaria.org, read 2026-12-24", books }, null, 0)}\n`); console.log(`${n} words skipped`);
} else if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const out = process.argv[2], books = NAKH.map(nakhText); mkdirSync(out, { recursive: true });
  const write = (name, list) => { const text = JSON.stringify(list.map(pack)); writeFileSync(join(out, `texts-${name}.json`), text); console.log(name, list.map(b => b.title).join(" "), (text.length / 1e3).toFixed(0), "KB"); };
  for (const [name, list] of [["1", books.slice(0, 6)], ["2", books.slice(6, 21)], ["3", books.slice(21)], ["4", [hallBook("daat-tevunot", "דעת תבונות"), hallBook("sefer-habahir", "ספר הבהיר")]]]) write(name, list);
  // Three tractates of the Mishnah, so that a research on it can be computed again on the page. corpus.mjs reads this file too, so it is opened after it.
  import("./corpus.mjs").then(({ inSet }) => write("5", ["עדיות", "יבמות", "ברכות"].map(title => { const b = inSet("C").find(x => x.title === title); return { title, note: "משנה, דפוס וילנא תרע״ג", chapters: b.chapters.map(c => c.length), verses: b.chapters.flat() }; })));
}
