// One display of a gematria method's mathematical structure for every consumer (ZURIEL 27.11.2026): drawn from the canonical engine trace ONLY.
// The fixture is a read-only copy of live gematria_method_trace answers; nothing here calculates a method.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { build } from "esbuild";
import { projectGematriaTrace } from "../src/lib/research/gematriaTracePresentation.js";

const ROOT = path.resolve(".");
const { traces } = JSON.parse(fs.readFileSync(new URL("./fixtures/gematria-structure-traces-20261127.json", import.meta.url), "utf8"));
const PHRASE = "תפרצי בתשפז";
const read = file => fs.readFileSync(new URL(`../${file}`, import.meta.url), "utf8");

async function load() {
  const out = await build({
    entryPoints: [path.join(ROOT, "src/components/gematria2029/MethodStructure2029.jsx")], bundle: true, write: false, format: "esm", platform: "node", jsx: "automatic",
    external: ["react", "react/jsx-runtime", "react-dom"], loader: { ".css": "empty" },
    // the shared gematria control reads the shell's one openNumber (stubbed: this test checks the printed structure, not the window); the Hebrew glyph component draws a letter with a Vite-only glob; the test stubs only that drawing and keeps the text
    plugins: [{ name: "shell-stub", setup(b) { b.onResolve({ filter: /Sod2029Shell\.jsx$/ }, () => ({ path: "shell-stub", namespace: "stub" })); b.onLoad({ filter: /.*/, namespace: "stub" }, () => ({ contents: "export const use2029Shell = () => ({ openNumber() {} });", loader: "js" })); } },
      { name: "glyph-stub", setup(b) { b.onLoad({ filter: /HebrewGlyph2029\.jsx$/ }, () => ({ contents: "export default function G({ text }) { return <span>{text}</span>; }", loader: "jsx" })); } }],
  });
  const file = path.join(ROOT, "node_modules/.cache-method-structure-2029.mjs");
  fs.writeFileSync(file, out.outputFiles[0].text);
  try { return await import(`${file}?t=${Date.now()}`); } finally { fs.rmSync(file, { force: true }); }
}
const model = key => projectGematriaTrace(traces[key], { expression: PHRASE, methodKey: key });
const text = html => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");

test("ribua 5787: a separate cumulative triangle for each word, every prefix with its engine value, the word sums and the final result", async () => {
  const { default: Structure } = await load();
  const m = model("ריבוע");
  assert.equal(m.state, "ready"); assert.equal(m.result, 5787);
  const html = renderToStaticMarkup(React.createElement(Structure, { model: m }));
  assert.equal((html.match(/data-ms="prefix-triangle"/g) || []).length, 1);
  assert.equal((html.match(/class="sod29-ms-triangle"/g) || []).length, 2, "one triangle per word");
  const t = text(html);
  for (const v of ["400", "480", "680", "770", "780", "3,110", "402", "702", "782", "789", "2,677", "5,787"]) assert.ok(t.includes(v), `value ${v} is shown`);
  assert.ok(t.includes("3,110 + 2,677 = 5,787"), "the words are added to the result");
  assert.ok(t.includes("400 + 480 + 680 + 770 + 780 = 3,110"), "the prefixes of the first word are added to its sum");
  assert.equal((html.match(/<li /g) || []).length, 10, "ten prefixes, none invented, none skipped");
  // a real triangle of letters: row k holds the first k letters of the word as tiles (1+2+3+4+5 per word), the newest letter marked, no activity bars
  assert.equal((html.match(/class="sod29-ms-tile[ "]/g) || []).length, 30, "15 letter tiles in each of the two triangles");
  assert.equal((html.match(/sod29-ms-tile is-new/g) || []).length, 10, "one newest letter per row");
  assert.ok(!/sod29-ms-bar/.test(html), "no horizontal bars");
  assert.match(html, /--ms-n:5/, "the triangle knows its base width");
});

test("every number the structure prints is a number of the engine trace (nothing is calculated here)", async () => {
  const { default: Structure } = await load();
  for (const key of ["ריבוע", "ריבוע גדול", "משולש מילה", "משולש הפוך", "משולש מדרגות", "מסתתר", "אטבח", "הכפלה", "רגיל"]) {
    const m = model(key);
    const engine = new Set(JSON.stringify(traces[key]).match(/-?\d+/g).map(Number));
    const html = renderToStaticMarkup(React.createElement(Structure, { model: m }));
    const shown = (text(html).replace(/[A-Za-zא-ת]/g, " ").match(/\d[\d,]*/g) || []).map(s => Number(s.replace(/,/g, "")));
    for (const n of shown) assert.ok(engine.has(n), `${key}: ${n} is not an engine number`);
  }
});

test("each trace kind has its own shape: the continuing triangle, the reverse triangle, weights, and the squared and substituted ledgers", async () => {
  const { default: Structure, drawsStructure } = await load();
  const markup = key => renderToStaticMarkup(React.createElement(Structure, { model: model(key) }));
  const forward = markup("משולש מילה");
  assert.match(markup("משולש מילה"), /data-ms-scope="phrase"/);
  assert.match(markup("משולש הפוך"), /data-ms="prefix-triangle"/);
  const emphasised = html => (html.match(/<i class="sod29-ms-tile is-new"><span>(.)<\/span>/) || [])[1];
  assert.equal(emphasised(forward), "ת", "the forward triangle adds its first letter first");
  assert.equal(emphasised(markup("משולש הפוך")), "ז", "the reverse triangle starts from the last letter of the expression");
  assert.match(markup("משולש מדרגות"), /data-ms="position-weighted"/);
  assert.ok(text(markup("משולש מדרגות")).includes("400 × 1"));
  assert.match(markup("אטבח"), /data-ms="substitution-ledger"/);
  assert.match(markup("הכפלה"), /data-ms="letter-ledger"/);
  const squared = text(markup("הכפלה"));
  assert.ok(squared.includes("400²") && squared.includes("160,000"), "a squared letter shows its square as the engine gave it");
  assert.equal((markup("הכפלה").match(/class="sod29-ms-ledger-tile"/g) || []).length, 10, "one tile per letter of the expression (the engine's spaces are word boundaries)");
  assert.match(markup("אטבח"), /sod29-ms-ledger-tile/); assert.ok(text(markup("אטבח")).includes("ת ← ם"), "the substituted letter is the engine's");
  assert.match(markup("משולש מדרגות"), /sod29-ms-stairs/);
  assert.match(markup("משולש מדרגות"), /--ms-step:4/, "the fifth letter is the fifth step of the staircase");
  const chain = markup("מסתתר גדול");
  assert.match(chain, /sod29-ms-chain/); assert.ok(text(chain).includes("320") && text(chain).includes("398"), "the chain shows the engine's differences");
  assert.equal((chain.match(/class="sod29-ms-diff"/g) || []).length, 8, "eight engine differences, four per word");
  assert.equal(drawsStructure(model("ריבוע")), true);
  assert.equal(drawsStructure(model("מילוי בלבד")), false, "a composite is drawn by its components");
  assert.equal(renderToStaticMarkup(React.createElement(Structure, { model: { state: "unverified" } })), "", "an unverified trace draws nothing");
});

test("one shared display: the Home, Posts, Number page, World and Beit Midrash all reach the same stage", () => {
  const unit = read("src/components/experience2029/UnitGematria2029.jsx");
  assert.ok(!/TraceFamilyStage2029/.test(unit.replace(/\/\/.*$/gm, "")), "the unit display no longer forks to its own generic cards");
  assert.match(unit, /full and letters are ONE display/);
  assert.match(unit, /<SpatialMethodStage2029 expression=\{phrase\}/);
  const stage = read("src/components/gematria2029/SpatialMethodStage2029.jsx");
  const family = read("src/components/gematria2029/MethodTraceExplanation2029.jsx");
  assert.match(family, /<MethodStructure2029 model=\{model\} \/>/);
});

test("all 32 active methods: each trace is verified and each is drawn by exactly one canonical stage", async () => {
  const { drawsStructure } = await load();
  const keys = Object.keys(traces);
  assert.equal(keys.length, 32);
  const DEDICATED = new Set(["רגיל", "מילוי", "מילוי גדול", "מילוי דמילוי", "מילוי דמילוי גדול", "מסתתר", "קדמי", "משולש גדול"]);   // the dedicated stages of SpatialMethodStage2029
  const seen = { dedicated: [], structure: [], composite: [], context: [] };
  for (const key of keys) {
    const t = traces[key];
    if (t.trace_kind === "context_required") { seen.context.push(key); continue; }
    const m = projectGematriaTrace(t, { expression: PHRASE, methodKey: key });
    assert.equal(m.state, "ready", `${key}: the engine trace is verified and projected`);
    assert.equal(m.result, Number(t.result), `${key}: the result is the engine's`);
    if (m.components?.length) seen.composite.push(key);
    else if (DEDICATED.has(key)) seen.dedicated.push(key);
    else { assert.equal(drawsStructure(m), true, `${key}: a method without a dedicated stage has a structure view`); seen.structure.push(key); }
  }
  assert.deepEqual(seen.context, ["אות רבתי"]);
  assert.equal(seen.composite.length, 6);
  assert.equal(seen.dedicated.length + seen.structure.length + seen.composite.length + seen.context.length, 32, "no method is left without a display");
});

test("a composite shows the engine's own operation: operands, operator and result", async () => {
  const { EquationLine } = await load();
  const m = model("מילוי בלבד");
  const html = renderToStaticMarkup(React.createElement(EquationLine, { values: m.components.map(c => c.value), operator: m.operator, total: m.result }));
  assert.ok(text(html).includes("2,467 − 1,569 = 898"));
  const sumModel = model("רגיל+מילוי");
  assert.ok(text(renderToStaticMarkup(React.createElement(EquationLine, { values: sumModel.components.map(c => c.value), operator: sumModel.operator, total: sumModel.result }))).includes("1,569 + 2,467 = 4,036"));
  assert.equal(renderToStaticMarkup(React.createElement(EquationLine, { values: [1, 2], operator: "sum", total: 4 })), "", "an equation that does not hold is never printed");
});

test("duplicates are gone: one stage, one equation, one list of steps", () => {
  const exists = file => fs.existsSync(new URL(`../${file}`, import.meta.url));
  assert.equal(exists("src/components/experience2029/GematriaShowcase2029.jsx"), false, "the Post letters showcase is the same canonical stage now");
  const explanation = read("src/components/gematria2029/MethodTraceExplanation2029.jsx");
  assert.ok(!/TraceBreakdown2029/.test(explanation), "the generic breakdown is retired");
  assert.match(explanation, /import\("\.\/SpatialMethodStage2029\.jsx"\)/);
  const stage = read("src/components/gematria2029/SpatialMethodStage2029.jsx");
  assert.match(read("src/components/beitMidrash2029/BeitMidrashMethods.jsx"), /<MethodTraceExplanation2029 showStage=\{false\}/, "the Beit Midrash draws the stage once (it already renders it beside the explanation)");
  assert.match(explanation, /showStage \? <Suspense/);
  assert.ok(!/TriangleWordStage|buildTriangleWordRows/.test(stage));
  assert.match(stage, /function CompositeStage/);
  for (const file of ["src/components/research/WorldSourceConnections.jsx", "src/components/research/WorldSourceStory.jsx"]) assert.ok(!/CompositeTrace|COMPOSITE' \? <p/.test(read(file)), `${file}: the composite is drawn by the stage`);
  for (const file of ["src/components/number2029/NumberCore2029.jsx", "src/components/number2029/NumberDrawer2029.jsx", "src/pages/Number2029Page.jsx"]) assert.ok(!/traceSteps|gematriaTraceLines/.test(read(file)), `${file}: no second list of steps`);
  const calculator = read("src/pages/Calculator2029Page.jsx");
  assert.ok(!/function traceSteps/.test(calculator)); assert.match(calculator, /SpatialMethodStage2029/);
  const unit = read("src/components/experience2029/UnitGematria2029.jsx");
  assert.match(unit, /className="r29-btn" onClick=\{open\}>פתח בדף המספר/, "the open-in-Number-page button is in the Royal button family");
  assert.ok(!/GematriaShowcase2029/.test(unit.replace(/\/\/.*$/gm, "")));
});

test("narrow screens: מסתתר becomes a vertical chain per word and קדמי a wrapping grid (no sideways scrolling inside a method display)", () => {
  const stage = read("src/components/gematria2029/SpatialMethodStage2029.jsx"), css = read("src/components/gematria2029/spatialMethodStage2029.css");
  assert.match(stage, /function MistaterStack/); assert.match(stage, /ResizeObserver/); assert.match(stage, /narrow \? <MistaterStack scene=\{scene\} \/>/);
  assert.match(stage, /resolveSceneTraceValue\(scene, connector\.identityRef\)\.difference/, "the differences are the scene's (the engine's), not calculated");
  assert.match(css, /@media \(max-width:560px\)\{\s*\.sod29-spatial-method-stage__potential\{display:grid/);
  assert.match(css, /--ms-side:96px/, "the triangle keeps its tiles at 20px and above on a phone");
  assert.ok(!/(?<![-\w])(?:height|block-size)\s*:\s*\d+px/.test(css.slice(css.indexOf(".sod29-ms{")).split("\n").filter((line) => !/ms-tile/.test(line)).join("\n")), "the structure views have no fixed heights (only the square letter tiles have a size)");
});
