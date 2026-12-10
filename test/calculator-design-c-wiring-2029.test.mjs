// Design C wiring (ZURIEL 10.12.2026, task 337): static contracts for the calculator page, the "כאן" research path, the accordion, the floors and the premium gate.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const page = read("src/pages/CalculatorPro2029Page.jsx");
const stage = read("src/components/gematria2029/CalculationStageHost2029.jsx");
const rail = read("src/components/experience2029/SurfaceContextRail2029.jsx");
const decoding = read("src/components/gematria2029/DirectDecoding2029.jsx");
const frame = read("src/components/experience2029/SystemFrame2029.jsx");
const path = read("src/components/gematria2029/CalculatorResearchPath2029.jsx");

test("the front is a royal-blue hall and secondary tools live in one accordion", () => {
  assert.match(page, /className="sod29-calcpro-hall r29-hall" data-r29-surface="front"/);
  assert.match(page, /<details className="sod29-calcpro-more" data-secondary-tools/);
  const accordion = page.slice(page.indexOf("data-secondary-tools"), page.lastIndexOf("</aside>"));
  for (const part of ["CalculatorNameAnalysis2029", "MethodLens2029", "sod29-calcpro-share"]) assert.ok(accordion.includes(part), `${part} sits in the accordion`);
  // the central research actions stay outside it
  const outside = page.slice(page.indexOf('className="sod29-calcpro-inspector"'), page.indexOf("data-secondary-tools"));
  for (const part of ["openRaziel", "openHeichal", "toggleOpening", "DirectDecoding2029"]) assert.ok(outside.includes(part), `${part} stays visible`);
  // the lens hand-over opens the accordion first
  assert.match(page, /lens: \{ onClick: \(\) => \{ setMoreOpen\(true\);/);
});

test("touched calculator styles keep the 14px text floor and 44px targets", () => {
  for (const file of [
    "src/pages/calculatorRevelation2029.css", "src/pages/calculatorPro2029.css", "src/components/gematria2029/calculationStageHost2029.css",
    "src/components/gematria2029/calculatorWordsBar2029.css", "src/components/gematria2029/directDecoding2029.css", "src/components/gematria2029/methodActions2029.css",
    "src/components/gematria2029/premiumGate2029.css", "src/components/gematria2029/calculatorResearchPath2029.css", "src/components/pulse2029/royalPulse2029.css",
  ]) {
    const css = read(file);
    const small = [...css.matchAll(/font-size:\s*(\d+(?:\.\d+)?)px/g)].filter((m) => Number(m[1]) < 14).map((m) => m[0]);
    assert.deepEqual(small, [], `${file} has text under 14px`);
  }
  assert.match(read("src/components/experience2029/royal2029.css"), /\.r29-btn\.is-strip\{[^}]*min-block-size:44px[^}]*font-size:14px/);
  assert.match(read("src/components/gematria2029/calculationStageHost2029.css"), /sod29-calc-btn\.sod29-calc-btn \{[^}]*min-block-size: 44px/);
});

test("the research path appears in the Here panel for admins only, in the lazy chunk, and the frame is untouched by it", () => {
  assert.match(rail, /lazy\(\(\) => import\("\.\.\/gematria2029\/CalculatorResearchPath2029\.jsx"\)\)/);
  assert.match(rail, /surface === "number" && context\?\.dimensions\?\.source === "calculator-2029" && !identityLoading && isAdmin/);
  assert.ok(!frame.includes("CalculatorResearchPath"), "the shell does not import the path panel");
  assert.match(path, /research_path/);
});

test("the stage gates the illustration and the alternative fills, never executes behind the lock", () => {
  assert.match(stage, /resolveCalculatorAccess|interactive_illustration/);
  assert.match(stage, /PremiumGate2029/);
  assert.match(stage, /MethodActions2029/);
  assert.match(read("src/components/gematria2029/MethodActions2029.jsx"), /alternative_fill/);
});

test("decoding names its subject (original expression or opened product) and stays separate from Raziel", () => {
  assert.match(decoding, /data-decoding-subject/);
  assert.match(page, /subjectNote=\{subjectNote\}/);
  assert.match(page, /decodingSubjectNote/);
});

test("no billing, price or quota in the premium surfaces", () => {
  const files = ["src/components/gematria2029/PremiumGate2029.jsx", "src/lib/research/calculatorEligibility2029.js", "src/components/gematria2029/MethodActions2029.jsx"].map(read).join("\n");
  assert.ok(!/₪|\$\d|checkout|stripe|payplus|paypal/i.test(files));
  assert.match(read("src/lib/research/calculatorEligibility2029.js"), /quota:\s*null/);
});
