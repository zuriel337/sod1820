#!/usr/bin/env node
// Every book that is read by parts and whose content was accepted, through the ten acceptance checks at its public address (accept.mjs), on the built
// public product. No book is named here: the record of its acceptance puts it in. A scan that is missing or changed is a failure, never a skipped check.
//   node scripts/royal-books/accept-all.mjs <folder of the scans: <slug>.pdf, read from the library when it is not there>
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { BOOK_ACCEPTANCE } from "../../src/data/bookAcceptance2029.js";
import { getAllBookReaderManifests } from "../../src/data/bookReader2029.js";

const folder = process.argv[2], one = fileURLToPath(new URL("accept.mjs", import.meta.url)), failed = [], runs = [];
if (!folder) { console.error("the folder of the scans is missing"); process.exit(2); }
mkdirSync(folder, { recursive: true });
const books = getAllBookReaderManifests().filter(book => book.intake?.parts && BOOK_ACCEPTANCE[book.slug]?.approval);
for (const book of books) {
  const scan = join(folder, `${book.slug}.pdf`);
  try {
    if (!existsSync(scan)) { const answer = await fetch(book.pdfUrl, { signal: AbortSignal.timeout(300000) }); if (!answer.ok) throw new Error(`the scan answered ${answer.status}`); writeFileSync(scan, Buffer.from(await answer.arrayBuffer())); }
    if (createHash("sha256").update(readFileSync(scan)).digest("hex") !== book.pdfSha256) throw new Error("the scan is not the file that was accepted");
    for (const stage of ["walk", "use", "strain", "closed"]) for (const width of [390, 1440]) runs.push([book.slug, width, scan, stage]);
  } catch (error) { failed.push(`${book.slug} · ${error.message}`); }
}
const run = ([slug, width, scan, stage]) => new Promise(done => {
  const name = `${slug} · ${width} · ${stage}`, child = spawn(process.execPath, [one, slug, String(width), scan, stage], { stdio: ["ignore", "pipe", "pipe"], timeout: 600000 }); let said = "", wrong = "";
  child.stdout.on("data", part => { said += part; }); child.stderr.on("data", part => { wrong += part; });
  child.on("close", code => { let seen = null; try { seen = JSON.parse(said); } catch { /* the run ended before it could say what it saw */ }
    const good = code === 0 && seen && !seen.failed.length && Object.keys(seen.seen).length > 0; if (!good) failed.push(`${name} · ${seen?.failed.join(" | ") || wrong.trim().slice(-400) || `ended with ${code}`}`);
    console.log(`${good ? "ok" : "FAILED"} ${name}${seen ? ` · ${Object.values(seen.seen).reduce((sum, group) => sum + Object.keys(group).length, 0)} checks` : ""}`); done(); });
});
const queue = [...runs]; await Promise.all([0, 1, 2].map(async () => { while (queue.length) await run(queue.shift()); }));
if (!books.length) failed.push("no accepted book was found");
for (const line of failed) console.error(`FAILED ${line}`);
console.log(`${books.length} books, ${runs.length} runs, ${failed.length} failed`);
process.exit(failed.length ? 1 : 0);
