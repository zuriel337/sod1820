// Private research wherever a word is searched (ZURIEL 27.12.2026: "מחקר פרטי בכל מקום רלוונטי"): one control, one switch, beside every field that writes to the search log.
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const read = file => readFileSync(new URL(`../${file}`, import.meta.url), "utf8");
// The field of each place that ends in the search log.
const PLACES = {
  "src/components/heichal/royal20/Discovery.jsx": "the Hall's question", "src/components/heichal/royal20/Hall.jsx": "a wing of the Hall",
  "src/components/experience2029/HomeSearch2029.jsx": "Home", "src/components/experience2029/SiteSearch2029.jsx": "the search in the header",
  "src/components/number2029/FusionNumberStage2029.jsx": "the number page", "src/pages/CommunityCalculator2029Page.jsx": "the community calculator",
  "src/pages/Calculator2029Page.jsx": "the shared calculation",
  "src/components/gematria2029/CalculatorDiamond2029.jsx": "the calculator", "src/components/experience2029/ElsNativeClassic2029.jsx": "the cipher",
};
// Whoever writes to the search log, and where its switch stands. A new writer without a line here fails: decide where its switch is.
const WRITERS = {
  "src/components/experience2029/useSiteSearch2029.js": ["Hall.jsx", "HomeSearch2029.jsx", "SiteSearch2029.jsx"], "src/pages/Number2029Page.jsx": ["FusionNumberStage2029.jsx"],
  "src/pages/Calculator2029Page.jsx": ["Calculator2029Page.jsx"], "src/pages/CommunityCalculator2029Page.jsx": ["CommunityCalculator2029Page.jsx"],
};

test("every place that searches shows the one switch, once", () => {
  for (const [file, place] of Object.entries(PLACES)) assert.equal(read(file).match(/<(PrivateSearch|CalculatorPrivate337)\b/g)?.length, 1, place);
});
test("the shared line is the calculator's own control: no second switch, store or words", () => {
  const line = read("src/components/gematria2029/CalculatorPrivate337.jsx");
  assert.match(line, /export const PrivateSearch=\(\)=><div className="private-search"><CalculatorPrivate337\/><\/div>/);
  for (const once of [/useState\(/g, /setAnon\(/g, /role="switch"/g]) assert.equal(line.match(once)?.length, 1, String(once));
});
test("a file that starts writing to the search log says where its switch stands", () => {
  const files = execFileSync("git", ["grep", "-lE", "logSearch2029|\\blogSearch\\(", "--", "src"], { encoding: "utf8" }).trim().split("\n").filter(file => !/^src\/lib\//.test(file));
  const known = [...Object.keys(WRITERS), ...Object.keys(PLACES)];
  assert.deepEqual(files.filter(file => !known.includes(file)), []);
  for (const places of Object.values(WRITERS)) for (const place of places) assert.ok(Object.keys(PLACES).some(file => file.endsWith(`/${place}`)), place);
});
