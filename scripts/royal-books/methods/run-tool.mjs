#!/usr/bin/env node
// Runs one tool of tools.js and writes the run down. The record of a research is what this runner wrote, never what the researcher says it did.
//   node scripts/royal-books/methods/run-tool.mjs --list                                the definitions, as a chooser sees them
//   node scripts/royal-books/methods/run-tool.mjs <log.json> <tool> '<arguments as JSON>'   one run, added to the log (at most 12)
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { READING, books, inSet } from "./corpus.mjs";
import { openTorah } from "../../../src/components/books2029/royal/torahRoom2029.js";
import * as M from "./model.js";
import { definitions, joined, runTool } from "./tools.js";
export const LIMIT = 12;
const read = name => readFileSync(fileURLToPath(new URL(`../../../public/book-data/${name}`, import.meta.url)), "utf8"), kept = new Map();
export async function open(title) {
  if (!kept.has(title)) {
    if (title === "torah") kept.set(title, M.torahText(openTorah(read("ahavat-torah.torah-words.txt"), JSON.parse(read("ahavat-torah.census.json")))));
    else if (title === "tanakh") kept.set(title, joined(await Promise.all(["torah", ...[...inSet("A").slice(5), ...inSet("B")].map(b => b.title)].map(open))));
    else { const b = books().find(x => x.title === title && !inSet("A").slice(0, 5).includes(x)); if (!b) return null; let from = 0; const units = b.chapters.map((c, i) => { const u = { name: `פרק ${M.numeral(i + 1)}`, from }; from += c.length; return u; }), t = M.openText({ id: title, title, unit: "פרק", units, verses: b.chapters.flat(), note: b.set === "C" ? "משנה, דפוס וילנא תרע״ג" : READING === "clean" ? "בלי סימני פרשה וכפלי קרי וכתיב" : "הנוסח הקנוני של האתר", label: v => `${title} ${M.numeral(t.parashaOf[v] + 1)}, ${M.numeral(v - units[t.parashaOf[v]].from + 1)}` }); kept.set(title, Object.assign(t, b.aside && READING === "canonical" && { aside: b.aside })); }
  } return kept.get(title);
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [log, name, args] = process.argv.slice(2); if (log === "--list") console.log(JSON.stringify(definitions(), null, 1));
  else { const runs = existsSync(log) ? JSON.parse(readFileSync(log, "utf8")) : []; if (runs.length >= LIMIT) { console.log(JSON.stringify({ error: `נגמרו ${LIMIT} ההפעלות` })); process.exit(1); } let parsed; try { parsed = JSON.parse(args || "{}"); } catch { console.log(JSON.stringify({ error: "הקלט אינו JSON" })); process.exit(1); } const run = await runTool(name, parsed, open); runs.push({ n: runs.length + 1, ...run }); writeFileSync(log, `${JSON.stringify(runs, null, 1)}\n`); console.log(JSON.stringify({ n: runs.length, ...run, left: LIMIT - runs.length }, null, 1)); }
}
