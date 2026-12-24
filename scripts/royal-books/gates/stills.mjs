#!/usr/bin/env node
// Small stills of every gate, taken from the running gallery, for the side-by-side view.  node scripts/royal-books/gates/stills.mjs <folder> [port]
import { mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
const { chromium } = createRequire(import.meta.url)("playwright"), out = resolve(process.argv[2]), at = `http://127.0.0.1:${process.argv[3] || 5203}/scripts/royal-books/gates.html`; mkdirSync(out, { recursive: true });
const jobs = ["song", "letter", "stand", "lamp", "paper", "wheel"].flatMap(way => ["dark", "parchment", "light"].map(light => ({ way, light }))), browser = await chromium.launch(), faults = []; let made = 0;
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, reducedMotion: "reduce" });
await Promise.all(Array.from({ length: 4 }, async () => {
  const page = await context.newPage(); page.on("pageerror", e => faults.push(e.message));
  for (let job; (job = jobs.shift());) for (const gate of ["section", "hall", "book", "research"]) {
    await page.goto(`${at}?still=1&way=${job.way}&gate=${gate}&light=${job.light}`); await page.waitForSelector(".rg-scene[data-rest='1']"); await page.waitForLoadState("networkidle"); await page.waitForTimeout(250);
    for (const open of [false, true]) { if (open) { await page.evaluate(() => document.querySelector(".rg-main").click()); await page.waitForTimeout(350); await page.waitForSelector(".rg-scene[data-rest='1']"); } await page.screenshot({ path: join(out, `${job.way}-${gate}-${open ? "open" : "shut"}-${job.light}.png`), clip: { x: 0, y: 46, width: 390, height: 500 } }); made++; }
  }
}));
await browser.close(); console.log(`${made} stills in ${out}`); if (faults.length) { console.error([...new Set(faults)].join("\n")); process.exit(1); }
