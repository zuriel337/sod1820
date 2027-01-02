#!/usr/bin/env node
// The page list of a scan whose list is scattered over all of its file (bookPdfRange.js), taken from the file itself after its fingerprint was checked.
//   node scripts/build-book-pdf-map.mjs <slug> <the file of the scan>
// It says for every book what one page costs without the list. A list is written only when that is more than 1 MB; nothing of the pictures is copied.
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { getDocument, PDFDataRangeTransport } from "pdfjs-dist/legacy/build/pdf.mjs";
import { getBookReaderManifest } from "../src/data/bookReader2029.js";
import { BLOCK, readByRange, STEP } from "../src/components/books2029/bookPdfRange.js";

const [slug, file] = process.argv.slice(2), book = getBookReaderManifest(slug), all = readFileSync(file);
if (createHash("sha256").update(all).digest("hex") !== book.pdfSha256 || all.length !== book.pdfBytes) throw new Error("the file is not the source of this book");
if (!readByRange(book)) { console.log(`${slug}: small, read whole`); process.exit(0); }
const steps = new Set(), range = new PDFDataRangeTransport(all.length, null);
range.requestDataRange = (from, to) => { for (let k = Math.floor(from / STEP); k * STEP < to; k++) steps.add(k); setTimeout(() => range.onDataRange(from, new Uint8Array(all.subarray(from, to))), 0); };
const scan = await getDocument({ range, rangeChunkSize: STEP, disableAutoFetch: true, disableStream: true, isEvalSupported: false, verbosity: 0 }).promise;
for (let page = 1; page <= scan.numPages; page++) await scan.getPage(page);
const cost = new Set([...steps].map(k => Math.floor((k * STEP) / BLOCK))).size * BLOCK;
if (cost <= 1_000_000) { console.log(`${slug}: ${Math.round(cost / 1024)}K to find any page, no list needed`); process.exit(0); }
const runs = [];
for (const k of [...steps].sort((a, b) => a - b)) { const last = runs.at(-1); if (last?.[1] === k) last[1]++; else runs.push([k, k + 1]); }
const out = fileURLToPath(new URL(`../public/book-data/${slug}.pdf-map.json`, import.meta.url)), text = JSON.stringify({ sha256: book.pdfSha256, bytes: book.pdfBytes, runs: runs.map(([a, b]) => [a * STEP, all.subarray(a * STEP, b * STEP).toString("base64")]) });
writeFileSync(out, text); console.log(`${slug}: ${(cost / 1e6).toFixed(1)} MB to find a page without the list; the list is ${Math.round(text.length / 1024)}K`);
process.exit(0);
