// טיוטה — לא מחובר ל־CI. מריצים מול התצוגה: node capability-presence.draft.mjs [file-or-url]
// בהמשך (ענף מימוש): אותו קובץ capabilities.draft.json מול דפי הבנייה, בשלב "G1 capability sources" הקיים.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const here = path.dirname(fileURLToPath(import.meta.url));
const spec = JSON.parse(fs.readFileSync(path.join(here, "capabilities.draft.json"), "utf8"));
const target = process.argv[2] || path.join(here, "../views/art-number-2029/index.html");
const base = /^https?:/.test(target) ? target : pathToFileURL(path.resolve(target)).href;
const browser = await chromium.launch();
let fails = 0;
for (const vp of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
  const page = await (await browser.newContext({ viewport: vp, locale: "he-IL" })).newPage();
  for (const [n, rule] of Object.entries(spec.fixtures)) {
    await page.goto(`${base}#/number/${n}`); await page.waitForTimeout(700);
    const caps = await page.evaluate(() => [...new Set([...document.querySelectorAll("[data-cap]")].map((e) => e.dataset.cap))]);
    for (const k of rule.require) { const ok = caps.includes(k); if (!ok) fails++; console.log(`${ok ? "PASS" : "FAIL"} ${vp.width} ${n} has ${k}`); }
    for (const k of rule.forbid) { const ok = !caps.includes(k); if (!ok) fails++; console.log(`${ok ? "PASS" : "FAIL"} ${vp.width} ${n} has no ${k}`); }
  }
}
await browser.close();
console.log(fails ? `FAILS ${fails}` : "ALL PASS");
process.exit(fails ? 1 : 0);
