#!/usr/bin/env node
// Every part of אהבת תורה as one reading: the reviewed explanations, the second reading of the novellae and of the sums of pages 16–24, and the
// counts that the museum runs on the Torah text. One small projection of sources that already exist; it holds no reading of its own.
// Run after any change in those sources:  node scripts/build-ahavat-parts-2029.mjs   (--check only compares).
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { AHAVAT_PARTS, ahavatPartTitle, isPortion } from "../src/data/ahavatParts2029.js";
import { AHAVAT_FINDINGS_2029 } from "../src/data/ahavatTorahMuseum2029.js";
import { AHAVAT_MEGILLAH_LETTER_ROWS, AHAVAT_MEGILLOT } from "../src/data/ahavatTorahMegillot2029.js";
import { AHAVAT_SECOND_MEGILLOT, MEGILLOT_ORDER, MEGILLOT_PRINT_ERRORS } from "../src/data/ahavatTorahMegillotSecond2029.js";
import { LETTER_PAGES } from "../src/data/ahavatTorahMethods2029.js";
import { tableId } from "../src/lib/ahavatTables2029.js";
import { AHAVAT_NOVELLAE_2029 } from "../src/data/ahavatTorahNovellae2029.js";
import { runClaim } from "../src/components/books2029/royal/scribeModel2029.js";
import { openTorah } from "../src/components/books2029/royal/torahRoom2029.js";
import { normalizeSubject, placeOf } from "../src/components/books2029/royal/museumModel2029.js";

const root = new URL("../", import.meta.url), read = path => readFileSync(new URL(path, root), "utf8"), json = path => JSON.parse(read(path));
const DOSSIER = "docs/research-library/ahavat-torah/", OUT = "public/book-data/ahavat-torah/", WORDS = "src/data/ahavatPartsWords2029.js", PASSAGES = "public/book-data/ahavat-torah.passages.json";
// The second reading keeps the names of the portions as the author prints them; the registry keeps the names the Torah room uses.
const AS_REGISTERED = { "בחקתי": "בחוקותי", "בהעלתך": "בהעלותך", "כי תבא": "כי תבוא", "נצבים": "ניצבים", "פינחס": "פנחס" };
// Pages that hold the end of one part and the beginning of the next: which explanation belongs to which.
const SHARED = { 31: ["oryan-tlitai", "shorashim"], 35: ["shorashim", "otiot"], 42: ["otiot", "megillot"] };
const typographic = text => String(text ?? "").replace(/\s*\((?:run-in|new line)[^)]*\)/g, "").replace(/(?<=[א-ת])"(?=[א-ת])/g, "״").replace(/"/g, "״").replace(/(?<=[א-ת])'/g, "׳").trim();
// The author's tables as he printed them, letter by letter, on the page where each letter opens. A second number stands beside the first only where
// the sums of the book itself show that the print is wrong (verdict "d"); it is the number that the sums ask for and the text has.
const torahTables = (room, page) => room.forms.filter(form => LETTER_PAGES[form] === page).map(form => { const f = room.forms.indexOf(form);
  return { id: tableId(page, form), form, rows: room.parashot.map(p => (p.author.verdict[f] === "d" ? [p.author.counts[f], p.counts[f]] : [p.author.counts[f]])) }; });
const megillotTables = page => AHAVAT_SECOND_MEGILLOT.filter(([form]) => AHAVAT_MEGILLAH_LETTER_ROWS.find(row => row.form === form).page === page).map(([form, ...counts]) => ({ id: tableId(page, form), form,
  rows: counts.map((count, i) => { const wrong = MEGILLOT_PRINT_ERRORS.find(item => item.megillah === MEGILLOT_ORDER[i] && item.form === form); return wrong ? [count, wrong.text] : [count]; }) }));
const torahColumns = room => room.census.chapters.map((_, book) => ({ title: ["בראשית", "שמות", "ויקרא", "במדבר", "דברים"][book], rows: room.parashot.flatMap((p, i) => (p.book === book ? [[String(i + 1), p.name]] : [])) }));
const megillotColumns = [{ title: null, rows: MEGILLOT_ORDER.map(id => [id, AHAVAT_MEGILLOT.find(item => item.id === id).title]) }];
const unitOf = unit => ({ title: unit.title, ask: unit.question, text: unit.explanation });

export function buildAhavatParts() {
  const commentary = json("public/book-data/ahavat-torah.commentary.json"), novellae = json(`${DOSSIER}second-reading-20261223/novellae-46-99.json`);
  const sums = json(`${DOSSIER}second-reading-20261223/buildings-16-24.json`).paragraphs, links = json(`${DOSSIER}second-reading-20261223/explanations.json`);
  const room = openTorah(read("public/book-data/ahavat-torah.torah-words.txt"), json("public/book-data/ahavat-torah.census.json"));
  const pages = new Map(commentary.pages.map(page => [page.pdf_page, page])), units = new Map(commentary.pages.flatMap(page => (page.companion_units || []).map(unit => [unit.id, unit])));
  const scribe = new Map(AHAVAT_NOVELLAE_2029.map(claim => { const run = runClaim(room, claim); return [claim.id, { id: claim.id, title: claim.title, result: run.verdict }]; }));
  const taken = new Set();
  const paragraph = item => {
    const claims = novellae.claims.filter(claim => claim.paragraph === item.id);
    const live = [...new Set([...claims.filter(c => c.result === "museum").flatMap(c => (c.note || "").split(":").slice(1).join(":").match(/[a-z]+(?:-[a-z]+)*/g) || []), ...AHAVAT_NOVELLAE_2029.filter(c => c.src === item.id).map(c => c.id)])].filter(id => scribe.has(id)).map(id => scribe.get(id));
    const checks = claims.filter(c => ["yes", "near", "no"].includes(c.result) && (c.printed || c.note)).map(c => ({ what: typographic(c.what), printed: typographic(c.printed) || undefined, note: typographic(c.note) || undefined, result: c.result }));
    const own = Object.entries(links).filter(([, to]) => to === item.id).map(([id]) => { taken.add(id); return unitOf(units.get(id)); });
    return { id: item.id, page: item.page, portion: item.page >= 94 && item.portion !== "מגילת אסתר" ? AS_REGISTERED[item.portion] || item.portion : undefined, open: typographic(item.opening), subject: typographic(item.subject).replace(/\.$/, ""), units: own.length ? own : undefined, checks: checks.length ? checks : undefined, live: live.length ? live : undefined };
  };
  const nameOf = item => AS_REGISTERED[item.portion] || item.portion;
  const parts = {};
  for (const part of AHAVAT_PARTS) {
    if (isPortion(part) || part.group === "end") {
      const own = novellae.paragraphs.filter(item => (part.id === "hashmatot" ? item.page > 94 || (item.page === 94 && item.portion !== "מגילת אסתר") : item.page <= 94 && (part.id === "esther" ? item.portion === "מגילת אסתר" : item.page < 94 && nameOf(item) === part.title)));
      parts[part.id] = { items: own.map(paragraph) };
      continue;
    }
    parts[part.id] = { pages: Array.from({ length: part.to - part.from + 1 }, (_, i) => part.from + i).map(number => {
      const page = pages.get(number), side = SHARED[number]?.indexOf(part.id), all = page.companion_units || [];
      return { page: number, title: page.title, text: page.companion_explanation, units: (side == null ? all : all.slice(side, side + 1)).map(unitOf),
        sums: sums.filter(item => item.page === number && item.total && item.operands?.length).map(item => ({ open: typographic(item.opening).replace(/\s*\([^)]*\)/g, ""), total: item.total, terms: item.operands.map(o => [typographic(o.label).replace(/^תיבת /, ""), o.value, o.times]), exact: Boolean(item.closes_as_printed), note: item.closes_as_printed ? undefined : typographic(item.second_check) })) };
    }).map(page => { const tables = part.id === "otiot" ? torahTables(room, page.page) : part.id === "megillot" ? megillotTables(page.page) : []; return { ...page, sums: page.sums.length ? page.sums : undefined, tables: tables.length ? tables : undefined }; }) };
    if (part.id === "otiot" || part.id === "megillot") parts[part.id].columns = part.id === "otiot" ? torahColumns(room) : megillotColumns;
  }
  const missing = Object.keys(links).filter(id => !taken.has(id));
  if (missing.length) throw new Error(`explanations_without_a_paragraph ${missing}`);
  const empty = AHAVAT_PARTS.filter(part => !(parts[part.id].items || parts[part.id].pages)?.length);
  if (empty.length) throw new Error(`parts_without_content ${empty.map(part => part.id)}`);
  return Object.fromEntries(Object.entries(parts).map(([id, content]) => [id, `${JSON.stringify({ schema: "ahavat-part.v1", source_identity: commentary.source_identity, part: id, ...content })}\n`]));
}
/** Every passage that a journey, a number or a search may point at, and the numbers that stand in it. Titles, addresses and numbers only: the text stays
 *  in the book. A number enters here because the book (or its reviewed explanation) holds it; nothing is matched by chance.
 *  Kinds, the strongest first: f a finding of the museum, s the total of a sum, c a count that a claim of the author states, t a number that the text of
 *  the passage names, o one term of a sum, r one row of a table. A row whose print the sums of the book correct is
 *  shown in the table with both numbers and is not offered as a source. */
export function buildAhavatPassages(built = buildAhavatParts()) {
  const room = openTorah(read("public/book-data/ahavat-torah.torah-words.txt"), json("public/book-data/ahavat-torah.census.json")), claims = new Map(AHAVAT_NOVELLAE_2029.map(item => [item.id, item]));
  const parts = AHAVAT_PARTS.map(part => [part.id, ahavatPartTitle(part)]), passages = [], numbers = {}, put = (value, kind, at, more) => { if (!Number.isSafeInteger(value) || value < 10) return; const list = numbers[value] ??= []; if (!list.some(item => (item[0] === "f") === (kind === "f") && item[1] === at && (kind !== "r" || item[2] === more))) list.push(more == null ? [kind, at] : [kind, at, more]); };
  // Numbers that say where something is, or when, are not numbers of the passage: pages, chapters, verses, notes and years.
  const PLACE = /(?:עמ׳|עמודים|עמוד|בעמוד|פרק|פרקים|פסוק|פסוקים|הערה|שורה|שנת|בשנת|כרך|סימן|דף)\s*(?:\d[\d,]*\s*(?:[–-]|עד|ו־?|,)\s*)*$/;
  const named = text => [...String(text || "").matchAll(/\d[\d,]*/g)].filter(hit => !PLACE.test(text.slice(0, hit.index)) && !/^[:.]\d/.test(text.slice(hit.index + hit[0].length))).map(hit => Number(hit[0].replace(/,/g, "")));
  AHAVAT_PARTS.forEach((part, p) => { const { items, pages, columns } = JSON.parse(built[part.id]);
    for (const item of items || pages) { const at = passages.length, id = item.id || `p${item.page}`; passages.push([p, id, item.open || item.title.replace(/^(?:חתימת )?מגדל עוז · /, ""), ...(item.open ? [] : [1])]);
      for (const sum of item.sums || []) put(sum.total, "s", at);
      for (const live of item.live || []) for (const step of claims.get(live.id).steps) put(step.printed, "c", at);
      for (const value of [item.subject, item.text, ...(item.units || []).flatMap(unit => [unit.ask, unit.text])].flatMap(named)) put(value, "t", at);
      for (const sum of item.sums || []) for (const [, value] of sum.terms) put(value, "o", at);
      const names = (columns || []).flatMap(group => group.rows);
      for (const table of item.tables || []) table.rows.forEach(([printed, asked], i) => { if (asked == null) put(printed, "r", at, `${table.form}${names[i][0]}`); });
    } });
  const findings = AHAVAT_FINDINGS_2029.map(item => { const { lens, subject, detail, ref } = item.go, s = normalizeSubject(subject); return { id: item.id, page: item.page, title: item.title, state: item.state, locator: String(new URLSearchParams({ lens, s, ...(ref ? { at: placeOf(room, s, ref) } : {}), ...(detail ? { d: detail } : {}) })) }; });
  AHAVAT_FINDINGS_2029.forEach((item, i) => { for (const value of named(item.value)) put(value, "f", i); });
  const columns = Object.fromEntries(["otiot", "megillot"].map(id => [id, Object.fromEntries(JSON.parse(built[id]).columns.flatMap(group => group.rows))]));
  const order = "fsctor"; for (const list of Object.values(numbers)) list.sort((a, b) => order.indexOf(a[0]) - order.indexOf(b[0]));
  return `${JSON.stringify({ schema: "book-passages.v1", book: "book:ahavat-torah", source_identity: "book:hebrewbooks:5635", parts, passages, findings, columns, numbers })}\n`;
}
/** What the server writes into the document of a part before any script runs (first-words.js): the name and the subject of every passage. */
export const buildAhavatWords = built => `// Generated by scripts/build-ahavat-parts-2029.mjs from public/book-data/ahavat-torah. Server documents only; no page imports it.
export const AHAVAT_PART_WORDS = Object.freeze({
${Object.entries(built).map(([id, text]) => { const { items, pages } = JSON.parse(text); return `  ${JSON.stringify(id)}: ${JSON.stringify(items ? items.map(item => [item.id, item.open, item.subject]) : pages.map(item => [`p${item.page}`, item.title, item.text]))},`; }).join("\n")}
});
`;
/** Files that differ from the current build, or that no part owns. */
export function staleAhavatParts(built = buildAhavatParts()) {
  const dir = new URL(OUT, root), have = new Set(readdirSync(dir)), files = Object.keys(built).map(id => `${id}.json`);
  return [...files.filter(file => !have.has(file) || readFileSync(new URL(file, dir), "utf8") !== built[file.slice(0, -5)]), ...[...have].filter(file => !files.includes(file))];
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const built = buildAhavatParts(), dir = new URL(OUT, root);
  if (!process.argv.includes("--check")) { mkdirSync(dir, { recursive: true }); for (const [id, text] of Object.entries(built)) writeFileSync(new URL(`${id}.json`, dir), text); }
  const words = buildAhavatWords(built); if (!process.argv.includes("--check")) writeFileSync(new URL(WORDS, root), words);
  const passages = buildAhavatPassages(built); if (!process.argv.includes("--check")) writeFileSync(new URL(PASSAGES, root), passages);
  const stale = [...staleAhavatParts(built), ...(existsSync(new URL(WORDS, root)) && read(WORDS) === words ? [] : [WORDS]), ...(existsSync(new URL(PASSAGES, root)) && read(PASSAGES) === passages ? [] : [PASSAGES])];
  if (stale.length) { console.error(`${OUT}: not the current build: ${stale.join(", ")}`); process.exit(1); }
  console.log(`${OUT}: ${AHAVAT_PARTS.length} parts, ${Object.values(built).reduce((sum, text) => sum + Buffer.byteLength(text), 0)} bytes`);
}
