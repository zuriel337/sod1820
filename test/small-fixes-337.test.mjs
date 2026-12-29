// What the reader reads is in the voice of the site: no developer words, no room called "under construction" while it is open, no first person and
// nobody's approval named (ZURIEL 25.12.2026, System Voice Law; the cross audit of 29.12.2026).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { publicReadingCapability, publicResearchCategory2029 } from "../src/lib/publicReadingRelease2029.js";
import { HALL_REGISTRATIONS } from "../src/data/hallRegistrations2029.js";

const read = file => readFileSync(new URL(`../${file}`, import.meta.url), "utf8");
// The words of a component without its comments: what stands between tags and inside quotes.
const words = file => read(file).replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|\s)\/\/.*$/gm, "");
const number = ["NumberCore2029.jsx", "NumberDrawer2029.jsx"].map(file => `src/components/number2029/${file}`);

test("the number window speaks without developer words", () => {
  const code = /NUMBER PREVIEW|FOCUS ·|RAZIEL MICRO|Drawer נוסף|fallback ל|־Root|Root \{|Projection —|Legacy\./;
  for (const file of number) assert.doesNotMatch(words(file), code, file);
});

test("an old tool address says where the tool is open now; the ones that are not open yet still say so", () => {
  const open = new Set(HALL_REGISTRATIONS.filter(item => item.availability.state === "OPEN").map(item => item.product.href));
  for (const [path, search] of [["/spatial-gematria", ""], ["/verse-gematria", ""], ["/cross", "?mode=research"]]) {
    const { description, links: [[href]] } = publicReadingCapability(path, search);
    assert.ok(open.has(href), `${path} leads to an open room: ${href}`);
    assert.match(description, /בהיכל/, path); assert.doesNotMatch(description, /בבנייה|ייפתח כשיהיה מוכן/, path);
  }
  assert.doesNotMatch(publicResearchCategory2029("/cross").toolNotice, /בבנייה/);
  for (const path of ["/name", "/name-lab"]) assert.match(publicReadingCapability(path).description, /בבנייה.*ייפתח כשיהיה מוכן/, path);
  assert.doesNotMatch(words("src/pages/PublicServices2029Page.jsx"), /עדיין אינן פעילות\./);
});

test("nobody's approval is named to the reader, and work that was not counted is simply being prepared", () => {
  const claim = words("src/components/community2029/LegacyAccountClaim.jsx");
  assert.match(claim, /<p>כתבו את שם המשתמש[^<]*החשבונות מתחברים רק אחרי הבדיקה/);
  assert.doesNotMatch(claim.match(/<p>כתבו את שם המשתמש[^<]*/)[0], /בעל האתר|הבעלים/);
  for (const file of ["src/data/bookPreparation2029.js", "src/lib/productLifecycle2029.js", "src/components/products2029/ProductProgress2029.jsx", "src/components/books2029/BooksLibraryCards2029.jsx"]) assert.doesNotMatch(words(file), /טרם נקבע אחוז/, file);
});

test("the value beside the word of the day wears the readable gold, as in the main calculator", () => {
  const css = read("src/components/gematria2029/calculatorWordsBar2029.css");
  assert.match(css, /\.sod29-calcpro-words em \{[^}]*color: var\(--r29-gold-ink, var\(--s29-accent\)\);/);
  assert.match(css, /\.sod29-calcpro-words em \{[^}]*background: color-mix\(in srgb, var\(--s29-accent\) 12%, transparent\);/, "the ground is as it was");
});
