// 337 · רציפות מחקרית: מה בתוך הטקסט פותח את חלונית המספר הקנונית, ומה נשאר טקסט.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { researchTextParts2029 } from "../src/lib/research/researchTextNumbers2029.js";
import { buildCalculatorNumberNavigation } from "../src/lib/research/calculator2029Model.js";

const parts = (text, options) => {
  const list = researchTextParts2029(text, options);
  assert.equal(list.map((part) => part.text).join(""), text, "the writer's words never change");
  return list.filter((part) => part.value != null).map((part) => `${part.expression ? part.text : "#" + part.text}→${part.value}${part.method ? "@" + part.method : ""}`);
};

test("a written equality opens the expression and the number separately, with the method that was stated or confirmed", () => {
  assert.deepEqual(parts("חלות שבת = 1146"), ["חלות שבת→1146@רגיל", "#1146→1146@רגיל"]);
  assert.deepEqual(parts("בבואה = זוג = 16 (רגיל) — מאומת"), ["בבואה→16@רגיל", "זוג→16@רגיל", "#16→16@רגיל"]);
  assert.deepEqual(parts("קורונה במילוי = 336"), ["קורונה→336@מילוי", "#336→336@מילוי"]);
  assert.deepEqual(parts("כי בא מועד תשפג = 3636 משולש"), ["כי בא מועד תשפג→3636@קדמי", "#3636→3636@קדמי"]);
  assert.deepEqual(parts("התגלות בגימטריה מסתתר 1237"), ["התגלות→1237@מסתתר", "#1237→1237@מסתתר"]);
});

test("a method is never guessed when the engine does not confirm the expression", () => {
  assert.ok(parts("רמזי 36 = עזר כנגדו, ועלו").every((part) => !part.includes("@")));
  assert.deepEqual(parts("פסוק בתהילים בגימטריה 677"), ["#677→677"]);
});

test("every number of a picture opens on its own, when it is recorded on it or called a research number", () => {
  assert.deepEqual(parts("16, 160 וגם 7", { numbers: [16, 160] }), ["#16→16", "#160→160"]);
  assert.deepEqual(parts("חיבור בין המספר 36 ובין משפחת 14"), ["#36→36", "#14→14"]);
});

test("dates, hours, money and quantities stay plain text", () => {
  for (const text of ["עדכון 5/5/2021 נוספו 3 תמונות חדשות", "מסר ממוצאי שבת האחרון 16/6/19", "24.12.2026 · 08:03", "18+18 = 36", "ב־7 בדצמבר 2026", "פרי לימה כ־750 שנה", "מספר ההרוגים 45"])
    assert.deepEqual(parts(text), [], text);
  assert.deepEqual(parts("16 בדצמבר, 16 מיליון, 16 שקל", { numbers: [16] }), ["#16→16"], "a recorded number is not opened from a date or a price");
});

test("the window's own page action works when no research was opened before it", () => {
  const go = buildCalculatorNumberNavigation({ expression: "לו", methodKey: "רגיל", methodLabel: "רגיל", resultValue: 36 }, { pathname: "/reality", search: "", hash: "" }, null);
  assert.match(go.href, /\/number\/36\?/);
});

test("no competing window: the controls and the pages only call the shell's number window", () => {
  const source = readFileSync(new URL("../src/components/research/ResearchNumbers2029.jsx", import.meta.url), "utf8");
  assert.match(source, /shell\?\.openNumber\?\.\(/);
  assert.doesNotMatch(source, /role="dialog"|createPortal|PanelShell/);
  for (const page of ["Topic", "World", "Gallery"]) assert.match(readFileSync(new URL(`../src/pages/${page}2029Page.jsx`, import.meta.url), "utf8"), /<NumbersInPlace2029/);
});

test("878 opens the Number window from both World entries, and the ways on sit in the number window, not in the calculator", () => {
  const read = (file) => readFileSync(new URL("../" + file, import.meta.url), "utf8");
  for (const file of ["src/components/research/WorldRealm2029.jsx", "src/pages/World2029Page.jsx"])
    assert.match(read(file), /<NumberLink2029[^>]*value=\{878\} phrase="משיח" method="מילוי"/, file);
  const drawer = read("src/components/number2029/NumberDrawer2029.jsx"), core = read("src/components/number2029/NumberCore2029.jsx"), actions = read("src/components/experience2029/ResearchActions2029.jsx");
  // ZURIEL 24.12.2026: the calculator only calculates; save, research and pin sit at the foot of the number window, next to World and full page.
  assert.doesNotMatch(read("src/pages/CalculatorPro2029Page.jsx") + read("src/components/gematria2029/CalculatorDiamond2029.jsx"), /ResearchActions2029|number\.window\./);
  assert.doesNotMatch(actions, /researchWorkspaceActive|isAdmin/, "research and pin answer every signed-in member, on every page");
  assert.equal((drawer.match(/<ResearchActions2029 [^>]*personalOnly/g) || []).length, 2, "an expression with its method, or the number alone");
  assert.match(core, /\{compact \? personalActions : null\}\s*\{compact \? <footer/);
  assert.equal((drawer.match(/rememberCalculator\(rememberDeparture\?\.\(/g) || []).length, 3, "Back from the page, from the World and from a topic or a river reopens the calculator at the exact place");
  // ZURIEL 24.12.2026 (message 21): a pressed number opens the number window itself; the page, the topics and the rivers of the number are its first line
  assert.match(drawer, /<\/form>\s*\{root \? <React\.Suspense fallback=\{null\}><NumberWays2029 /);
  assert.match(read("src/components/research/ResearchNumbers2029.jsx"), /openCapability\("number", subject, \{ window: true \}\)/);
  assert.match(actions, /\{!personalOnly && <>\s*(?:\{share \|\| )?<FindingShare2029/);
  assert.match(actions, /useResearchAdd2029\(\{research,entity:finding/);
  const topic = read("src/pages/Topic2029Page.jsx");
  assert.match(topic, /resolved\.status === "needs_method" && !fromSource && shell\.openNumber\) \{\s*shell\.openNumber/); // no method in the source: open the expression, attribute none
  assert.match(read("src/components/research/WorldAccess2029.jsx"), /family === "number" && item\.title \? <GemValue2029/);
});
