#!/usr/bin/env node
// The words of a book by its parts, as the reading page opens them: one small file for each part, for every book alike and never by the name of a book.
//   node scripts/build-book-parts.mjs <slug> [--check]
// From three files that already stand: the explanation of every page (commentary), the map of the units (internal map) and the parts of the manifest.
// A book whose words are read in its print has the explanation of every page, what the map found on it and the voices that are printed there; the notes that the makers wrote for themselves (technical_note) stay out.
// Where the edition does not say what the words say, both are kept with the page of the edition (lib/book-readings.mjs), and neither is corrected.
// The words of the book are copied letter for letter (a full stop that the map added after a question mark is left out) and only where the map marks them as the licensed text. Nothing is written here by hand.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { getBookReaderManifest } from "../src/data/bookReader2029.js";
import { bookReadings } from "./lib/book-readings.mjs";

const root = fileURLToPath(new URL("../", import.meta.url)), read = url => { const file = join(root, "public", url || "-"); return url && existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : null; };
// A point that only says again a sentence of the explanation above it is not shown twice; the question to think about stays.
const flat = value => String(value || "").replace(/\s+/g, " ").trim(), ownPoints = page => { const left = (page.reading_points || []).filter(point => flat(point).length <= 28 || !flat(page.companion_explanation).includes(flat(point))); return left.length ? left : undefined; };
const said = value => typeof value === "string" && value.trim() ? value.trim() : undefined;

export function bookParts(book, commentary, map, pageText) {
  const readings = bookReadings(map, pageText), source = book.intake?.words;
  const pages = new Map((commentary?.pages || []).map(item => [Number(item.pdf_page), item])), units = new Map();
  for (const unit of map?.units || []) { if (!units.has(unit.pdf_page)) units.set(unit.pdf_page, []); units.get(unit.pdf_page).push(unit); }
  return book.chapters.map(part => {
    const blocks = [];
    for (let page = part.from; page <= part.to; page++) {
      const own = pages.get(page) || {}, here = (units.get(page) || []).toSorted((a, b) => a.sequence_on_page - b.sequence_on_page);
      const gloss = { page, title: said(own.title), say: said(own.companion_explanation), points: ownPoints(own), voices: own.printed_voices?.length ? own.printed_voices : undefined };
      const items = here.map(unit => ({ id: unit.section_id ? `s${unit.section_id}` : unit.id, page, mark: said(unit.section_marker), speaker: unit.quote_status === "licensed_source_section" ? said(unit.speaker) : undefined,
        words: unit.quote_status === "licensed_source_section" ? said(unit.source_quote)?.replace(/([?!])\.(?=\s|$)/g, "$1") : undefined, ask: said(unit.question) || (said(unit.title) && [said(unit.kind), unit.title.trim()].filter(Boolean).join(": ")), say: said(unit.companion_explanation), readings: readings.get(unit.id) }));
      for (const unit of own.companion_units || []) if (said(unit.explanation) !== gloss.say) items.push({ id: unit.id, page, ask: said(unit.question) || said(unit.title), say: [unit.explanation, unit.takeaway].map(said).filter(Boolean).join(" ") });
      // A page on which no section opens goes on with the section before it: its explanation stands beside those words.
      const last = blocks.at(-1);
      if (last?.items.some(item => item.words) && !items.some(item => item.words)) { last.glosses.push(gloss); last.more = [...(last.more || []), ...items.map(({ page: at, mark, ask, say }) => ({ page: at, mark, ask, say }))]; } else blocks.push({ glosses: [gloss], items });
    }
    return { slug: book.slug, part: part.id, credit: map?.source_license ? { url: map.source_text_url, license: map.source_license, ...source } : undefined, blocks };
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [slug, flag] = process.argv.slice(2), book = getBookReaderManifest(slug); if (!book) throw new Error(`no such book: ${slug}`);
  let stale = 0;
  for (const part of bookParts(book, read(book.commentaryUrl), read(book.internalMapUrl), read(book.pageTextUrl))) {
    const file = join(root, "public/book-data", slug, `${part.part}.json`), text = `${JSON.stringify(part)}\n`;
    if (flag === "--check") { if (!existsSync(file) || readFileSync(file, "utf8") !== text) { stale++; console.error(`stale: ${file}`); } } else { mkdirSync(dirname(file), { recursive: true }); writeFileSync(file, text); console.log(part.part, `${(text.length / 1024).toFixed(0)}K`, part.blocks.length); }
  }
  if (stale) process.exit(1);
}
