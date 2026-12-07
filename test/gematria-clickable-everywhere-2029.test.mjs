import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { markLegacyEqualityLines } from "../src/lib/research/postArticleCore2029.js";

// ZURIEL 7.12.2026, a binding rule for the WHOLE site: wherever a gematria is shown, its expression and its number are clickable separately (one shared control,
// src/components/experience2029/GemOperand2029.jsx, opening the shell's one Number window). This is the cross-site enforcement:
//   1. a static scan of every component for a gematria shown as plain text ("expression = number", "method = number", "= number"); a hit is accepted only when the line
//      uses the shared control, or when it is in the EXEMPT census below WITH its reason. A NEW plain-text gematria fails here.
//   2. the surfaces named in the order are asserted to use the one control.
//   3. the Post's own stated gematria ("X בגימטריה N") is marked by the same operand buttons, never guessing an expression and never touching a date or a quantity.

const ROOT = new URL("..", import.meta.url).pathname;
const walk = dir => readdirSync(dir).flatMap(name => { const path = join(dir, name); return statSync(path).isDirectory() ? walk(path) : [path]; });
const components = walk(join(ROOT, "src")).filter(path => path.endsWith(".jsx") && !/\.test\./.test(path));
const ID = "[\\w.?\\[\\]()]*";
const PLAIN = [
  new RegExp(`\\{${ID}(?:phrase|expression|text|label)${ID}\\}\\s*=\\s*\\{${ID}(?:value|number|result|total|computedValue|resultValue)${ID}\\}`, "i"),
  new RegExp(`\\{${ID}(?:methodLabel|method|label)${ID}(?:\\s*\\|\\|\\s*${ID})?\\}\\s*=\\s*\\{[^}]*(?:value|resultValue|computedValue|total)[^}]*\\}`, "i"),
  new RegExp(`<(?:b|bdi|strong|span|em)[^>]*>\\s*=\\s*\\{${ID}(?:value|number|result|total)${ID}\\}`, "i"),
];
const SHARED = /Gem(?:Expression|Value|Equation)2029/;

// The census of what is deliberately NOT a separate pair of controls, each with its reason. Adding a line here is a decision (ZURIEL); the default is a control.
const EXEMPT = [
  { file: "components/experience2029/HomeComposition2029.jsx", has: "h29-teaser-total", why: "a decorative, aria-hidden letter teaser inside ONE whole-card link; a control inside a link is not allowed (pending ZURIEL: a separate design decision)" },
  { file: "components/gematria2029/MethodLens2029.jsx", has: "{item.value}</span>", why: "each list row is ONE button (expression and number together, onOpenExpression); two controls would nest interactives (pending ZURIEL)" },
  { file: "components/gematria2029/MethodStructure2029.jsx", has: "{fmt(row.baseValue)} × {row.position}", why: "an arithmetic step of an explanation (letter value × position), not a stated gematria of an expression" },
  { file: "components/number2029/NumberCore2029.jsx", has: "stageCrossing.partner", why: "the Number page's own stage (its own number and expression): the page IS the window the control would open (pending ZURIEL)" },
  { file: "components/research/WorldStructuredFinding2029.jsx", has: "operation.expression} = {operation.result}", why: "inside a disclosure summary: a control nested in a summary toggles the disclosure; its detail below carries the calculation (pending ZURIEL)" },
];

test("no gematria is shown as plain text unless it is a counted, reasoned exemption", () => {
  const unlisted = [], used = new Set();
  for (const path of components) {
    const file = path.slice(path.indexOf("src/") + 4);
    readFileSync(path, "utf8").split("\n").forEach((line, index) => {
      if (!PLAIN.some(re => re.test(line)) || SHARED.test(line)) return;
      const exempt = EXEMPT.findIndex(item => file === item.file && line.includes(item.has));
      if (exempt >= 0) { used.add(exempt); return; }
      unlisted.push(`${file}:${index + 1}: ${line.trim().slice(0, 140)}`);
    });
  }
  assert.deepEqual(unlisted, [], "a gematria shown as plain text: use GemExpression2029 / GemValue2029 / GemEquation2029 (ZURIEL 7.12.2026), or record a reasoned exemption");
  assert.deepEqual(EXEMPT.filter((_, index) => !used.has(index)).map(item => item.file), [], "an exemption that no longer matches anything is stale: remove it");
});

test("the named surfaces use the one shared operand control", () => {
  const source = relative => readFileSync(join(ROOT, "src", relative), "utf8");
  for (const relative of ["components/experience2029/DiscoveryTicker2029.jsx", "components/experience2029/UnitGematria2029.jsx", "components/experience2029/DiscoveryCenter2029.jsx",
    "components/experience2029/NowPublications2029.jsx", "components/experience2029/NowRoyalCenter2029.jsx", "components/experience2029/HomeFeaturedPost2029.jsx", "pages/Home2029Page.jsx",
    "pages/World2029Page.jsx", "pages/Calculator2029Page.jsx", "pages/CalculatorPro2029Page.jsx", "components/gematria2029/CalculatorCompare2029.jsx", "components/contributor2029/WriterDiscoveryFocus2029.jsx"]) {
    assert.match(source(relative), /GemOperand2029\.jsx/, `${relative} imports the shared control`);
  }
  const ticker = source("components/experience2029/DiscoveryTicker2029.jsx");
  assert.doesNotMatch(ticker, /<b>\{word\.text\}<\/b>|= \{word\.value\}<\/span>|dt29-value" dir="ltr">\{scene\.value\}/, "the ticker keeps no plain-text gematria");
  assert.equal((ticker.match(/<GemValue2029/g) || []).length, 3, "the scene number and the number of each line (and of the join line) are controls");
  const unit = source("components/experience2029/UnitGematria2029.jsx");
  assert.match(unit, /StageOperandContext\.Provider/, "the full and letters displays make the stage's own expression and result controls");
  assert.doesNotMatch(unit, /data-gem=\{String\(state\.value\)\} role="button"/, "the number control is the shared one, with its keyboard support");
  const stage = source("components/gematria2029/SpatialMethodStage2029.jsx");
  assert.ok((stage.match(/<StageOperand kind=/g) || []).length >= 4, "the stage heads render their expression and result through the context");
});

test("the shared control opens the Number window with the exact method only when it is known, and never invents a control", () => {
  const control = readFileSync(join(ROOT, "src/components/experience2029/GemOperand2029.jsx"), "utf8");
  assert.match(control, /if \(text && method\) subject\.method = String\(method\)/, "a method is passed only when given: nothing is shown as verified here");
  assert.match(control, /if \(!live\) return <>\{shown\}<\/>/, "an expression without an exact number to open stays plain text");
  assert.match(control, /if \(exact == null\) return <>\{shown\}<\/>/, "a number that is not an exact integer stays plain text");
  assert.match(control, /event\.key === "Enter" \|\| event\.key === " "/, "keyboard: Enter and Space");
  assert.doesNotMatch(control, /calcGem|gematriaEngine|fetchNumberMethodProfile/, "the control calculates nothing");
});

const operands = html => [...html.matchAll(/<button type="button" class="sod29-gematria-(expression|value)" data-post-equality-operand="true" data-gem="([^"]*)">/g)].map(match => `${match[1]}:${match[2]}`);

test("a gematria stated in words is marked: the number always, the expression only when it is not guessed", () => {
  assert.deepEqual(operands(markLegacyEqualityLines("<p>הגאולה ברחמים בגימטריה 345 כמה משה</p>")), ["value:345"]);
  assert.deepEqual(operands(markLegacyEqualityLines("<p>אור אין סוף בגימטריה 414 וכך</p>")), ["expression:אור אין סוף", "value:414"], "the run whose regular value is the number");
  assert.deepEqual(operands(markLegacyEqualityLines("<p>התורה — צופן נדיר בדילוג אותיות בגימטריה פלא = 111 . תמונות</p>")), ["expression:פלא", "value:111"]);
  assert.deepEqual(operands(markLegacyEqualityLines("<p>זהב – בגימטריה 14, כשם דוד.</p>")), ["value:14"], "a number followed by a comma is still the stated number");
  assert.deepEqual(operands(markLegacyEqualityLines("<p>הוא בגימטריה רגילה = 676 &#8211; שער</p>")), ["value:676"], "the stating is never the expression");
  assert.deepEqual(operands(markLegacyEqualityLines("<p>תדר בגימטריה 604 כמניין משיח</p>")), ["value:604"], "a method or a claim the regular engine does not carry is never guessed");
});

test("dates, years and quantities are never turned into gematria", () => {
  for (const source of ["<p>שנת 2026 ובתאריך 6.12 היו 14 אנשים</p>", "<p>בגימטריה 1,500 שקל</p>", "<p>ב־13/6 נפתח הדיון, 2018 מילים</p>", "<p>הגימטריה היא שיטה</p>"]) {
    assert.deepEqual(operands(markLegacyEqualityLines(source)), [], source);
  }
});

test("the marking is idempotent and keeps the text, the markup and the attributes", () => {
  const source = '<p>הימין נגד השמאל בגימטריה 776</p><img alt="x בגימטריה 99"><a href="/n">אור בגימטריה 207</a>';
  const html = markLegacyEqualityLines(source);
  assert.equal(html.replace(/<[^>]+>/g, ""), source.replace(/<[^>]+>/g, ""));
  assert.equal(markLegacyEqualityLines(html), html);
  assert.ok(html.includes('<img alt="x בגימטריה 99">') && html.includes('<a href="/n">אור בגימטריה 207</a>'));
});
