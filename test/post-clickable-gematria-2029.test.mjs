import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { markLegacyEqualityLines } from "../src/lib/research/postArticleCore2029.js";

// ZURIEL 7.12.2026: the gematria inside Posts and units is clickable: the expression AND the number, through the shell's one Number window (no second mechanism, no new look).
const operands = html => [...html.matchAll(/<button type="button" class="sod29-gematria-(expression|value)" data-post-equality-operand="true" data-gem="([^"]*)">/g)].map(match => `${match[1]}:${match[2]}`);

test("an equality inside running text, a title or a bold phrase marks its expression and its number with the shared operand buttons", () => {
  assert.deepEqual(operands(markLegacyEqualityLines('<h3>הימין נגד השמאל = 776 · והמספר של השנה 1335</h3>')), ["expression:הימין נגד השמאל", "value:776"]);
  assert.deepEqual(operands(markLegacyEqualityLines('<p>האמירה מצטרפת לחיבור <strong>בן דוד = 66</strong>.</p>')), ["expression:בן דוד", "value:66"]);
  assert.deepEqual(operands(markLegacyEqualityLines('<p>הישועה = 396 · דויד בן ישי = 396</p>')), ["expression:הישועה", "value:396", "expression:דויד בן ישי", "value:396"]);
  assert.deepEqual(operands(markLegacyEqualityLines('<p>ואנו בשנת 2026: 26 = יהוה (יהוה = 26 ברגיל).</p>')), ["value:26", "expression:יהוה", "expression:יהוה", "value:26"]);
});

test("a number the Post already marks keeps its own marking; only the expression beside it is added", () => {
  const html = markLegacyEqualityLines('<p>אריה = <span data-gem="216">216</span>. יראה וראיה הן אותן אותיות.</p>');
  assert.deepEqual(operands(html), ["expression:אריה"]);
  assert.match(html, /<span data-gem="216">216<\/span>/);
});

test("the expression is never guessed from prose: a sentence, another method or a reference stays as it was", () => {
  for (const source of ['<p>כך גם משתקף בשרשר = 1000 — אין בעולם אלא כוח אחד.</p>', '<p>משיח י-הוה — משולש = 1437</p>', '<p>בראשית א׳, א׳ = 2701</p>', '<p>והיפוך הוא ברית ללא ו״ו = <span data-gem="612">612</span>.</p>']) {
    assert.equal(operands(markLegacyEqualityLines(source)).filter(operand => operand.startsWith("expression")).length, 0, source);
  }
});

test("text is preserved, marking is idempotent, and markup and attributes are never touched", () => {
  const source = '<p>הישועה = 396 · <b>בן דוד = 66</b></p><img alt="x קרובים = 358"><a href="/n">נדיב = 66</a>';
  const html = markLegacyEqualityLines(source);
  assert.equal(html.replace(/<[^>]+>/g, ""), source.replace(/<[^>]+>/g, ""));
  assert.equal(markLegacyEqualityLines(html), html);
  assert.ok(html.includes('<img alt="x קרובים = 358">') && html.includes('<a href="/n">נדיב = 66</a>'));
});

test("a unit's gematria display opens the same Number window from the expression and from the number, with its method and result", () => {
  const unit = readFileSync(new URL("../src/components/experience2029/UnitGematria2029.jsx", import.meta.url), "utf8");
  const operand = readFileSync(new URL("../src/components/experience2029/GemOperand2029.jsx", import.meta.url), "utf8");
  // the ONE shared control (ZURIEL 7.12.2026, every surface): the expression and the number open the shell's one Number window with the expression, the method and the result
  assert.match(operand, /shell\.openNumber\(subject\)/);
  assert.match(operand, /const subject = \{ type: "number", id: String\(exact\), label: String\(exact\), resultValue: exact \}/);
  assert.match(operand, /role="button" tabIndex=\{0\}/);
  assert.match(unit, /<GemExpression2029 phrase=\{phrase\} value=\{state\.value\} method=\{state\.methodKey\} phraseAttr="data-ugx-phrase" \/>/);
  assert.match(unit, /\{words\} = \{num\}/, "compact: both are controls");
  assert.match(unit, /<small>\{words\} · שיטת/, "peak: the expression is a control too");
  assert.match(unit, /StageOperandContext\.Provider/, "full and letters: the stage's own expression and result are the same two controls");
  const post = readFileSync(new URL("../src/lib/research/post2029ReadingProjection.js", import.meta.url), "utf8");
  assert.match(post, /An equality inside running text/, "the inline expression is bound to its occurrence by the same collector");
});

test("the occurrences are bound again to the document that is shown, and a moved or merged unit never blocks the rest", () => {
  const page = readFileSync(new URL("../src/pages/Post2029Page.jsx", import.meta.url), "utf8");
  assert.match(page, /\}, \[state\.projection, passiveSourceHtml\]\);/, "late image or video facts re-set the document: the locators follow it");
  assert.doesNotMatch(page, /binding === "authored_equality_line" && !occurrence\.method/, "an expression without a documented method keeps the explicit engine re-check step (release gate: equality interactions)");
  const post = readFileSync(new URL("../src/lib/research/post2029ReadingProjection.js", import.meta.url), "utf8");
  assert.match(post, /a saved operand is bound only to a rendered one with the same expression and text/);
  assert.match(post, /target\?\.dataset\?\.postAnnotationLocator/);
});
