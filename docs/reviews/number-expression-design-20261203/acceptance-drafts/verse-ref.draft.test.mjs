// טיוטה — לא מחובר ל־CI, לא משנה src. מריצים: node verse-ref.draft.test.mjs [--expect=current|target]
// current: מאשר שהווקטורים משקפים את הפלט הנוכחי של formatTanakhRef. target: האדום עד שההרחבה תמומש בענף מימוש.
// בכוונה אין כאן ממיר אותיות-מספר: הבדיקה קוראת רק ל־formatTanakhRef הקנוני (אין מנגנון מקביל).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../../../..");
const expect = (process.argv.find((a) => a.startsWith("--expect=")) || "--expect=target").split("=")[1];
const { vectors } = JSON.parse(fs.readFileSync(path.join(here, "verse-ref-vectors.draft.json"), "utf8"));
const mod = await import(pathToFileURL(path.join(root, "src/lib/presentation/canonicalPresentation.js")).href);

let bad = 0;
for (const v of vectors) {
  const got = mod.formatTanakhRef(v.in);
  const want = v[expect];
  const ok = got === want;
  if (!ok) bad += 1;
  console.log(`${ok ? "PASS" : "FAIL"} ${v.in} -> ${got}${ok ? "" : `   (expected ${want})`}`);
}
console.log(`expect=${expect}: ${vectors.length - bad}/${vectors.length} passed`);
process.exit(bad ? 1 : 0);
