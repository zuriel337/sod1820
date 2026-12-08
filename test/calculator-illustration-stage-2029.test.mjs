import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  CALCULATION_CAPABILITIES,
  CALCULATION_STAGE_TABS,
  buildComparisonModel,
  calculationButtonLabel,
  gridColumnCount,
  lastIndexOfGridRow,
  nextTabKey,
  tileHasCalculation,
} from "../src/lib/research/calculationStageModel2029.js";

// ZURIEL 8.12.2026, task 337: "חישוב" button on a classic-calculator tile + a calculation stage under the row of tiles.
// The stage is a HOST around the one canonical SpatialMethodStage2029; it must not become a second illustration, engine or registry.
const read = (path) => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const page = read("src/pages/CalculatorPro2029Page.jsx");
const host = read("src/components/gematria2029/CalculationStageHost2029.jsx");
const button = read("src/components/gematria2029/CalculationButton2029.jsx");

test("the five tabs are the five the owner named, in order", () => {
  assert.deepEqual(CALCULATION_STAGE_TABS.map((tab) => tab.label), ["המחשה", "שלבים", "משמעות", "השוואה", "מחקר"]);
});

test("the five capabilities stay five separate things", () => {
  assert.deepEqual(CALCULATION_CAPABILITIES.map((cap) => cap.label), ["המחשת חישוב", "פתיחה מצטברת", "עדשת שיטה", "פענוח ישיר", "רזיאל"]);
  assert.equal(new Set(CALCULATION_CAPABILITIES.map((cap) => cap.key)).size, 5);
});

test("the stage opens after the last tile of the row of the pressed tile", () => {
  assert.equal(lastIndexOfGridRow(0, 3, 10), 2);
  assert.equal(lastIndexOfGridRow(2, 3, 10), 2);
  assert.equal(lastIndexOfGridRow(3, 3, 10), 5);
  assert.equal(lastIndexOfGridRow(9, 3, 10), 9, "the last, short row ends at the last tile");
  assert.equal(lastIndexOfGridRow(7, 3, 8), 7);
  assert.equal(lastIndexOfGridRow(4, 1, 10), 4, "one column: right after the tile");
  assert.equal(lastIndexOfGridRow(0, 0, 5), 0, "an unreadable column count is one column");
  assert.equal(lastIndexOfGridRow(0, 3, 0), -1, "no tiles, no stage");
});

test("the column count is read from the computed template, never guessed", () => {
  assert.equal(gridColumnCount("104px 104px 104px 104px"), 4);
  assert.equal(gridColumnCount("1fr 1fr"), 2);
  assert.equal(gridColumnCount("none"), 1);
  assert.equal(gridColumnCount(""), 1);
});

test("arrow keys move between tabs and are mirrored in RTL", () => {
  assert.equal(nextTabKey("illustration", "ArrowLeft"), "steps");
  assert.equal(nextTabKey("illustration", "ArrowRight"), "research", "wraps backwards");
  assert.equal(nextTabKey("steps", "ArrowRight"), "illustration");
  assert.equal(nextTabKey("steps", "ArrowRight", { rtl: false }), "meaning");
  assert.equal(nextTabKey("compare", "Home"), "illustration");
  assert.equal(nextTabKey("compare", "End"), "research");
  assert.equal(nextTabKey("compare", "x"), "compare");
});

test("the comparison lists only reportable canonical values and never counts methods as independent evidence", () => {
  const rows = [
    { methodKey: "רגיל", label: "רגיל", computedValue: 41 },
    { methodKey: "גדול", label: "גדול", computedValue: 41 },
    { methodKey: "קטן", label: "קטן", computedValue: 5 },
    { methodKey: "מילוי", label: "מילוי", computedValue: 0 },
    { methodKey: "en_x", label: "English", computedValue: 41, previewOnly: true },
    { methodKey: "ריק", label: "ריק", computedValue: null },
  ];
  const model = buildComparisonModel(rows, "רגיל", 41);
  assert.deepEqual(model.same.map((row) => row.methodKey), ["גדול"]);
  assert.deepEqual(model.other.map((row) => row.methodKey), ["קטן"]);
  assert.equal(model.total, 3, "a zero, a missing value and a preview row are not results");
  assert.match(model.readout, /2 שיטות/);
  assert.match(model.readout, /ספירת שיטות, לא ראיות עצמאיות/);
  assert.match(buildComparisonModel(rows, "קטן", 5).readout, /אין שיטה נוספת/);
  assert.equal(buildComparisonModel(rows, "רגיל", 0).same.length, 0, "no reportable active value, nothing is called equal");
});

test("only a canonical, reportable, non-preview Hebrew method carries the button", () => {
  assert.equal(tileHasCalculation({ methodKey: "רגיל", computedValue: 41 }), true);
  assert.equal(tileHasCalculation({ methodKey: "רגיל", computedValue: 41, previewOnly: true }), false);
  assert.equal(tileHasCalculation({ methodKey: "רגיל", computedValue: 0 }), false);
  assert.equal(tileHasCalculation({ methodKey: "רגיל", computedValue: null }), false);
  assert.equal(tileHasCalculation({ methodKey: "en_ordinal", computedValue: 41 }), false);
  assert.equal(tileHasCalculation(null), false);
});

test("the button names the method and its state in words", () => {
  assert.match(calculationButtonLabel("מילוי", false), /הצג .*מילוי/);
  assert.match(calculationButtonLabel("מילוי", true), /סגור .*מילוי/);
});

test("the classic tile stays a link to the Number page; the button is a sibling, never inside the link", () => {
  assert.match(page, /<Link to=\{href\} className=\{tileClass\} state=\{\{ sodResearchIntent: "continue" \}\}/, "the tile is still the link, with the exact expression and method in its href");
  const link = page.slice(page.indexOf("const link = ("), page.indexOf("return calculation ? ("));
  assert.doesNotMatch(link, /CalculationButton2029/, "no button inside the link");
  assert.match(page, /\{link\}\s*<CalculationButton2029/, "the button follows the link inside one wrapper");
  assert.match(page, /numberExpressionFocusHref\(method\.computedValue, \{ expression: info\.expression, method: method\.methodKey \}\)/);
});

test("one stage at a time, closed by a new expression, opened under the row, loaded on demand", () => {
  assert.match(page, /useOneOpenCalculation2029\(info\.expression\)/);
  assert.match(button, /setOpenKey\(\(current\) => current === key \? null : key\)/);
  assert.match(page, /lastIndexOfGridRow\(classicMethods\.indexOf\(stageMethod\), gridColumns, classicMethods\.length\)/);
  assert.match(page, /React\.lazy\(\(\) => import\("\.\.\/components\/gematria2029\/CalculationStageHost2029\.jsx"\)\)/);
  assert.doesNotMatch(page, /^import CalculationStageHost2029/m, "the stage is never a static import of the page");
  assert.equal((page.match(/<CalculationStageHost2029/g) || []).length, 1, "a single stage element, so a second can never be open");
});

test("the stage reuses the canonical infrastructure and builds no engine, registry or competing drawing", () => {
  assert.match(host, /lazy\(\(\) => import\("\.\/SpatialMethodStage2029\.jsx"\)\)/);
  assert.match(host, /fetchCalculationTraceFinding/);
  assert.match(host, /projectGematriaTrace/);
  assert.match(host, /methodMechanicalDefinition/);
  assert.match(host, /StageOperandContext\.Provider/, "the stage's own expression and result are the shared controls");
  assert.match(host, /numberExpressionFocusHref\(resultValue, \{ expression, method: methodKey \}\)/);
  assert.doesNotMatch(host, /\.rpc\(|calculateGematria|from\(["']gematria|supabase/, "no engine call and no table read of its own");
  assert.doesNotMatch(host, /<svg|<canvas|three/i, "no drawing of its own");
  assert.doesNotMatch(host, /animation|@keyframes/, "no always-on animation");
  assert.equal((host.match(/fetchCalculationTraceFinding\(/g) || []).length, 1, "one trace read, through the shared cache");
  assert.doesNotMatch(host, /fetchGematriaMethodTrace/, "the stage never asks the engine around the shared reader");
  const reader = read("src/lib/research/calculationTraceCache2029.js");
  assert.match(reader, /fetchGematriaMethodTrace\(methodKey, expression\)/, "the shared reader only wraps the canonical adapter");
  // Speed Law: the stage's reader is lazy-only. No always-loaded module imports it (the ledger hook in useCalculatorRow.js stays untouched).
  assert.doesNotMatch(read("src/lib/research/useCalculatorRow.js"), /calculationTraceCache2029/);
});

test("every gematria in the stage is the shared expression/number control", () => {
  assert.match(host, /GemValue2029/);
  assert.match(host, /GemExpression2029/);
  assert.doesNotMatch(host, /\{[\w.?]*(?:phrase|expression|label)[\w.?]*\}\s*=\s*\{[\w.?]*(?:value|result)[\w.?]*\}/i, "no plain-text 'expression = number'");
});

test("the way back to the Number page is on every tab and carries the exact expression and method", () => {
  const footer = host.slice(host.indexOf('<footer className="sod29-calcstage-foot">'));
  assert.match(footer, /to=\{numberHref\}/);
  assert.match(footer, /sodResearchIntent: "continue"/);
  assert.match(footer, /data-number-expression=\{expression\}/);
  assert.match(footer, /data-number-method=\{methodKey\}/);
  assert.ok(host.indexOf('role="tabpanel"') < host.indexOf('<footer className="sod29-calcstage-foot">'), "the footer sits after the panel, whatever the tab");
});

test("the stage is an accessible tabs pattern with a roving tab stop and Escape", () => {
  assert.match(host, /role="tablist"/);
  assert.match(host, /role="tab"/);
  assert.match(host, /role="tabpanel"/);
  assert.match(host, /tabIndex=\{tab === item\.key \? 0 : -1\}/);
  assert.match(host, /aria-selected=\{tab === item\.key\}/);
  assert.match(host, /event\.key === "Escape"/);
  assert.match(button, /aria-expanded=\{open\}/);
  assert.match(button, /aria-controls=\{open \? controlsId : undefined\}/);
  assert.match(button, /trigger\.focus/, "closing returns the focus to the button that opened the stage");
});

test("the research tab hands over to the five existing owners through the inspector's own handlers", () => {
  for (const kind of ["opening", "lens", "direct", "raziel"]) assert.match(page, new RegExp(`${kind}: \\{ onClick`), `${kind} is handed over`);
  assert.match(page, /raziel: \{ onClick: openRaziel/);
  assert.match(page, /onClick: openHeichal/);
  assert.match(page, /id="calcpro-lens"/);
  assert.match(page, /id="calcpro-direct"/);
  assert.match(page, /id="calcpro-inspector"/);
  assert.match(page, /<button type="button" onClick=\{toggleOpening\}/, "the inspector and the stage share one opening handler");
});

test("no new telemetry event name: the registered classic_tile_opened carries the stage's number link", () => {
  assert.doesNotMatch(page + host + button, /calculation_stage_opened|calculation_stage_tab|stage_tab/);
  assert.match(page, /"classic_tile_opened", \{ props: \{ surface: "professional", method: method\.methodKey, \.\.\.\(kind \? \{ kind \} : null\) \}/);
});

test("the tile never animates and the speed budget of the shell is untouched", () => {
  const css = read("src/components/gematria2029/calculationStageHost2029.css");
  assert.doesNotMatch(css, /@keyframes|animation\s*:/);
  const budget = read("scripts/2029-shell-budget-baseline.json");
  assert.doesNotMatch(budget, /CalculationStageHost|CalculationButton/, "nothing was added to the shell baseline");
  assert.doesNotMatch(read("src/components/experience2029/SystemFrame2029.jsx"), /CalculationStageHost|CalculationButton/);
});
