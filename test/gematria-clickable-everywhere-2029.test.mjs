import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { markLegacyEqualityLines } from "../src/lib/research/postArticleCore2029.js";
import { resolveStatedExpression, markStatedMethodExpressions } from "../src/lib/research/postStatedMethodExpression2029.js";
import { METHODS } from "../src/lib/gematria.js";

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
  { file: "components/gematria2029/MethodStructure2029.jsx", has: "{fmt(row.baseValue)} × {row.position}", why: "APPROVED by ZURIEL 7.12.2026: an internal arithmetic step of a calculation breakdown (letter value × position, running subtotals, adjacent differences), not a stated gematria. The RESULTS (word total, expression total, composite operands) are the shared controls" },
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
    // The writer page's discoveries reach the shared control through the site's one gematria line (GematriaLine2029), which imports it; every other surface imports it itself.
    const viaLine = relative.endsWith("WriterDiscoveryFocus2029.jsx");
    assert.match(source(relative), viaLine ? /GematriaLine2029\.jsx/ : /GemOperand2029\.jsx/, `${relative} imports the shared control`);
  }
  assert.match(source("components/experience2029/GematriaLine2029.jsx"), /GemOperand2029\.jsx/, "the one gematria line imports the shared control");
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

const operands = html => [...html.matchAll(/<button type="button" class="sod29-gematria-(expression|value)" data-post-equality-operand="true" data-gem="([^"]*)"(?: data-stated-method="([^"]*)")?>/g)].map(match => `${match[1]}:${match[2]}${match[3] ? `@${match[3]}` : ""}`);

test("a gematria stated in words is marked: the number always, the expression only when it is not guessed", () => {
  assert.deepEqual(operands(markLegacyEqualityLines("<p>הגאולה ברחמים בגימטריה 345 כמה משה</p>")), ["value:345"]);
  assert.deepEqual(operands(markLegacyEqualityLines("<p>אור אין סוף בגימטריה 414 וכך</p>")), ["expression:אור אין סוף", "value:414"], "the run whose regular value is the number");
  assert.deepEqual(operands(markLegacyEqualityLines("<p>התורה — צופן נדיר בדילוג אותיות בגימטריה פלא = 111 . תמונות</p>")), ["expression:פלא", "value:111"]);
  assert.deepEqual(operands(markLegacyEqualityLines("<p>זהב – בגימטריה 14, כשם דוד.</p>")), ["value:14"], "a number followed by a comma is still the stated number");
  assert.deepEqual(operands(markLegacyEqualityLines("<p>הוא בגימטריה רגילה = 676 &#8211; שער</p>")), ["value:676@רגיל"], "the stating is never the expression");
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

test("a historical gematria in a method other than the regular one keeps its stated method and its words, and guesses nothing", () => {
  // the number is the author's stated gematria: marked, carrying ONLY a registered method key; the expression is never computed under the regular method for it
  assert.deepEqual(operands(markLegacyEqualityLines("<p>התגלות בגימטריה מסתתר 1237 כך</p>")), ["value:1237@מסתתר"]);
  assert.deepEqual(operands(markLegacyEqualityLines("<p>התגלות בגימטריה במילוי 1026 כך</p>")), ["value:1026@מילוי"]);
  assert.deepEqual(operands(markLegacyEqualityLines("<p>אור בגימטריה גדולה 207 כך</p>")), ["value:207@גדול"], "the regular value of the words equals the number, yet a stated method is not the regular one: no expression is guessed");
  assert.deepEqual(operands(markLegacyEqualityLines("<p>הוא בגימטריה רגילה = 676 שער</p>")), ["value:676@רגיל"]);
  assert.deepEqual(operands(markLegacyEqualityLines("<p>תדר בגימטריה קטנה 12 וכך</p>")), ["value:12"], "a stated wording with no registered engine method carries no method");
  assert.deepEqual(operands(markLegacyEqualityLines("<p>בגימטריה גדולה 844 כמניין \"התגלות\"</p>")), ["value:844@גדול"]);
  const html = markLegacyEqualityLines("<p>התגלות בגימטריה מסתתר 1237 כך</p>");
  assert.equal(html.replace(/<[^>]+>/g, ""), "התגלות בגימטריה מסתתר 1237 כך", "the wording is untouched");
  assert.equal(markLegacyEqualityLines(html), html, "idempotent");
});

// The expression of a historical gematria in a stated method is identified by the EXISTING engine, in that method, over the Post's own words: exactly one verified run, never a guess.
const valueIn = key => { const method = METHODS.find(item => item.key === key); return word => method.fn(word); };
test("a stated-method expression is the ONE run of the words before 'בגימטריה' that the engine gives the stated number in the stated method", () => {
  assert.deepEqual(resolveStatedExpression("הנה התגלות ", 1237, valueIn("מסתתר")), { expression: "התגלות", offset: 4, length: 6 });
  assert.deepEqual(resolveStatedExpression("הנה התגלות ", 1026, valueIn("מילוי")), { expression: "התגלות", offset: 4, length: 6 });
  assert.equal(resolveStatedExpression("הנה התגלות ", 1237, valueIn("מילוי")), null, "the same words in ANOTHER method do not carry the number: no expression");
  assert.equal(resolveStatedExpression("הנה התגלות ", 999, valueIn("מסתתר")), null, "no run gives the number: left as text");
  assert.equal(resolveStatedExpression("משהו, התגלות ", 1237, valueIn("מסתתר"))?.expression, "התגלות", "a run is cut by punctuation: the words before the comma are not part of it");
  assert.equal(resolveStatedExpression("מה אור, אין סוף ", 414, valueIn("רגיל")), null, "an expression that would need words across a comma is never assembled");
  assert.equal(resolveStatedExpression("הנה התגלות ", 1237, () => 1237), null, "two runs with the stated value are ambiguous: nothing is chosen");
  assert.equal(resolveStatedExpression("הנה התגלות ", "1237", valueIn("מסתתר")), null);
  assert.equal(resolveStatedExpression("הנה התגלות ", 1237, null), null, "no engine, no expression");
});

test("the resolver marks the expression in place with the stated method and keeps the Post's words, once", () => {
  const html = markLegacyEqualityLines("<p>הנה התגלות בגימטריה מסתתר 1237 ותו.</p><p>ללא התאמה בגימטריה מסתתר 999 וכך</p>");
  const nodes = [];
  const text = value => ({ nodeType: 3, data: value, splitText(at) { const rest = text(this.data.slice(at)); this.data = this.data.slice(0, at); const i = nodes.indexOf(this); nodes.splice(i + 1, 0, rest); return rest; }, replaceWith(node) { nodes.splice(nodes.indexOf(this), 1, node); } });
  // a tiny DOM stand-in for the one paragraph: [text, number operand, text]
  const operand = { dataset: { gem: "1237", statedMethod: "מסתתר", postEqualityOperand: "true" }, ownerDocument: { createElement: () => ({ dataset: {}, set textContent(v) { this.text = v; } }) } };
  const first = text("הנה התגלות בגימטריה מסתתר "); nodes.push(first);
  Object.defineProperty(operand, "previousSibling", { get: () => nodes[nodes.length - 1] === first ? first : nodes[nodes.length - 1] });
  nodes.splice(0, nodes.length, first);
  const root = { querySelectorAll: () => [operand] };
  assert.equal(markStatedMethodExpressions(root, METHODS), 1);
  const button = nodes.find(node => node.dataset?.gem === "התגלות");
  assert.ok(button, "the expression operand exists");
  assert.equal(button.dataset.statedMethod, "מסתתר"); assert.equal(button.dataset.statedValue, "1237"); assert.equal(operand.dataset.statedExpression, "התגלות");
  assert.equal(nodes.map(node => node.data ?? node.text).join(""), "הנה התגלות בגימטריה מסתתר ", "the words are untouched");
  assert.equal(markStatedMethodExpressions(root, METHODS), 0, "once");
  assert.ok(html.includes('data-stated-method="מסתתר"'), "the article core still carries the stated method");
});
