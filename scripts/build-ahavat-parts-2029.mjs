#!/usr/bin/env node
// Every part of אהבת תורה as one reading: the reviewed explanations, the second reading of the novellae and of the sums of pages 16–24, and the
// counts that the museum runs on the Torah text. One small projection of sources that already exist; it holds no reading of its own.
// Run after any change in those sources:  node scripts/build-ahavat-parts-2029.mjs   (--check only compares).
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { AHAVAT_PARTS, isPortion } from "../src/data/ahavatParts2029.js";
import { AHAVAT_NOVELLAE_2029 } from "../src/data/ahavatTorahNovellae2029.js";
import { runClaim } from "../src/components/books2029/royal/scribeModel2029.js";
import { openTorah } from "../src/components/books2029/royal/torahRoom2029.js";

const root = new URL("../", import.meta.url), read = path => readFileSync(new URL(path, root), "utf8"), json = path => JSON.parse(read(path));
const DOSSIER = "docs/research-library/ahavat-torah/", OUT = "public/book-data/ahavat-torah/", WORDS = "src/data/ahavatPartsWords2029.js";
// The second reading keeps the names of the portions as the author prints them; the registry keeps the names the Torah room uses.
const AS_REGISTERED = { "בחקתי": "בחוקותי", "בהעלתך": "בהעלותך", "כי תבא": "כי תבוא", "נצבים": "ניצבים", "פינחס": "פנחס" };
// Pages that hold the end of one part and the beginning of the next: which explanation belongs to which.
const SHARED = { 31: ["oryan-tlitai", "shorashim"], 35: ["shorashim", "otiot"], 42: ["otiot", "megillot"] };
const typographic = text => String(text ?? "").replace(/\s*\((?:run-in|new line)[^)]*\)/g, "").replace(/(?<=[א-ת])"(?=[א-ת])/g, "״").replace(/"/g, "״").replace(/(?<=[א-ת])'/g, "׳").trim();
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
    }).map(page => ({ ...page, sums: page.sums.length ? page.sums : undefined })) };
  }
  const missing = Object.keys(links).filter(id => !taken.has(id));
  if (missing.length) throw new Error(`explanations_without_a_paragraph ${missing}`);
  const empty = AHAVAT_PARTS.filter(part => !(parts[part.id].items || parts[part.id].pages)?.length);
  if (empty.length) throw new Error(`parts_without_content ${empty.map(part => part.id)}`);
  return Object.fromEntries(Object.entries(parts).map(([id, content]) => [id, `${JSON.stringify({ schema: "ahavat-part.v1", source_identity: commentary.source_identity, part: id, ...content })}\n`]));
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
  const stale = [...staleAhavatParts(built), ...(existsSync(new URL(WORDS, root)) && read(WORDS) === words ? [] : [WORDS])];
  if (stale.length) { console.error(`${OUT}: not the current build: ${stale.join(", ")}`); process.exit(1); }
  console.log(`${OUT}: ${AHAVAT_PARTS.length} parts, ${Object.values(built).reduce((sum, text) => sum + Buffer.byteLength(text), 0)} bytes`);
}
