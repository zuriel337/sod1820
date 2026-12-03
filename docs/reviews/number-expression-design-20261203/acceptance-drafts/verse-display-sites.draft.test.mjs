// טיוטה — לא מחובר ל־CI. קורא את רישום האתרים ובודק נוכחות formatTanakhRef בכל אתר. אדום היום באתרים שסומנו raw/hard-coded.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../../../..");
const reg = JSON.parse(fs.readFileSync(path.join(here, "verse-display-sites.draft.json"), "utf8"));
let red = 0;
for (const s of reg.sites) {
  const p = path.join(root, s.file);
  const exists = fs.existsSync(p);
  const has = exists && fs.readFileSync(p, "utf8").includes(s.anchor);
  if (!has) red += 1;
  console.log(`${has ? "PASS" : "RED "} ${s.file}${exists ? "" : " (MISSING FILE)"}  [today: ${s.today}]`);
}
console.log(`${reg.sites.length - red}/${reg.sites.length} sites use ${reg.sites[0].anchor}; ${red} to convert in the implementation branch`);
process.exit(0); // טיוטה: מדווח בלבד
