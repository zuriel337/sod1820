import test, { after } from "node:test";
import assert from "node:assert/strict";
import { rm, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";
import React from "react";
import Renderer, { act } from "react-test-renderer";

// ZURIEL 7.12.2026: the enforcement is FUNCTIONAL, not only a scan of the code. Real components are rendered with a recording shell (the one `openNumber` of the frame is replaced by a
// recorder); every gematria shown by them must have its expression and its number as two separate controls, and a click (and Enter / Space) on each must call openNumber with the exact
// expression, number and method, exactly once, without toggling the disclosure or the card around it. The real shell's window and its return to the reading place are covered by the
// shell's own tests; here the contract is what the control hands to it.
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const calls = [];
const stub = { name: "shell-stub", setup(b) {
  b.onResolve({ filter: /Sod2029Shell\.jsx$/ }, () => ({ path: "shell-stub", namespace: "stub" }));
  b.onLoad({ filter: /.*/, namespace: "stub" }, () => ({ loader: "js", contents: "export const use2029Shell = () => globalThis.__shell;" }));
} };
const outfile = resolve(`.test-functional-gem-${process.pid}.mjs`);
await build({ stdin: { contents: `
export { GemExpression2029, GemValue2029, GemEquation2029 } from "./src/components/experience2029/GemOperand2029.jsx";
export { default as Ticker } from "./src/components/experience2029/DiscoveryTicker2029.jsx";
export { GematriaView2029 } from "./src/components/experience2029/UnitGematria2029.jsx";
`, resolveDir: process.cwd(), loader: "js" }, bundle: true, platform: "node", format: "esm", outfile, packages: "external",
  loader: { ".css": "empty", ".js": "jsx" }, define: { "import.meta.env": "{}" }, jsx: "automatic", plugins: [stub, { name: "glob-stub", setup(b) {
  // Vite's import.meta.glob (the glyph assets) has no meaning outside Vite: an empty map, the glyph falls back to its text.
  b.onLoad({ filter: /HebrewGlyph2029\.jsx$/ }, async args => ({ loader: "jsx", contents: (await readFile(args.path, "utf8")).replace(/import\.meta\.glob\([^)]*\)/g, "({})") }));
} }] });
const mod = await import(pathToFileURL(outfile));
after(async () => { await rm(outfile, { force: true }); });
const { MemoryRouter } = await import("react-router-dom");
globalThis.__shell = { openNumber: subject => calls.push(subject) };

const mount = async element => { let root; await act(async () => { root = Renderer.create(React.createElement(MemoryRouter, null, element)); }); return root; };
const controls = (root, kind) => root.root.findAll(node => typeof node.type === "string" && node.props["data-gem-operand"] === kind);
const event = (extra = {}) => { const log = []; return { log, key: undefined, preventDefault: () => log.push("preventDefault"), stopPropagation: () => log.push("stopPropagation"), ...extra }; };
const pressAll = async (root, expectations) => {
  for (const [kind, expected] of expectations) {
    const node = controls(root, kind)[0];
    assert.ok(node, `a ${kind} control exists`);
    assert.equal(node.props.role, "button"); assert.equal(node.props.tabIndex, 0);
    calls.length = 0; const click = event();
    await act(async () => { node.props.onClick(click); });
    assert.deepEqual(click.log.sort(), ["preventDefault", "stopPropagation"], "a click opens its window and nothing else (not a disclosure, not the card around it)");
    assert.equal(calls.length, 1, "one window"); assert.deepEqual(calls[0], expected);
    for (const key of ["Enter", " "]) { calls.length = 0; await act(async () => { node.props.onKeyDown(event({ key })); }); assert.deepEqual(calls, [expected], `keyboard ${JSON.stringify(key)}`); }
    calls.length = 0; await act(async () => { node.props.onKeyDown(event({ key: "a" })); }); assert.equal(calls.length, 0, "another key opens nothing");
  }
};

test("the shared pair: the expression and the number each open the Number window with the exact expression, number and method", async () => {
  const root = await mount(React.createElement(mod.GemEquation2029, { phrase: "חשך ואור", value: 776, method: "מסתתר" }));
  try {
    const subject = { type: "number", id: "776", label: "776", resultValue: 776, expression: "חשך ואור", method: "מסתתר" };
    await pressAll(root, [["expression", subject], ["value", subject]]);
  } finally { await act(async () => { root.unmount(); }); }
});

test("the method is passed only when it is known; a non-integer or missing number is never a control", async () => {
  let root = await mount(React.createElement(mod.GemEquation2029, { phrase: "אור", value: 207 }));
  try { await pressAll(root, [["expression", { type: "number", id: "207", label: "207", resultValue: 207, expression: "אור" }], ["value", { type: "number", id: "207", label: "207", resultValue: 207, expression: "אור" }]]); }
  finally { await act(async () => { root.unmount(); }); }
  for (const value of [null, undefined, "12.5", "abc", -3, 1.5]) {
    root = await mount(React.createElement(mod.GemEquation2029, { phrase: "אור", value, method: "רגיל" }));
    try { assert.equal(controls(root, "expression").length + controls(root, "value").length, 0, `value ${String(value)} is plain text`); }
    finally { await act(async () => { root.unmount(); }); }
  }
});

test("a control inside a disclosure summary does not toggle it", async () => {
  const root = await mount(React.createElement("details", null, React.createElement("summary", null, React.createElement(mod.GemValue2029, { value: 345, phrase: "משה", method: "רגיל" }))));
  try { await pressAll(root, [["value", { type: "number", id: "345", label: "345", resultValue: 345, expression: "משה", method: "רגיל" }]]); }
  finally { await act(async () => { root.unmount(); }); }
});

test("every scene of the discovery ticker: each expression and each number is its own control, with the scene's own method", async () => {
  const { DISCOVERY_SCENES } = await import("../src/components/experience2029/discoveryScenes2029.js");
  const root = await mount(React.createElement(mod.Ticker));
  try {
    const next = root.root.find(node => node.props["aria-label"] === "הגילוי הבא");
    for (const scene of DISCOVERY_SCENES) {
      const expressions = controls(root, "expression"), values = controls(root, "value");
      const lines = [...scene.words, ...(scene.join?.words || [])];
      assert.equal(expressions.length, lines.length, `${scene.id}: an expression control per line`);
      assert.equal(values.length, lines.length + 1, `${scene.id}: a number control per line and the scene number`);
      for (const [i, word] of lines.entries()) {
        calls.length = 0; await act(async () => { expressions[i].props.onClick(event()); });
        assert.deepEqual(calls, [{ type: "number", id: String(word.value), label: String(word.value), resultValue: word.value, expression: word.text, method: word.method }], `${scene.id}: ${word.text}`);
      }
      await act(async () => { next.props.onClick(); });
    }
  } finally { await act(async () => { root.unmount(); }); }
});

test("the unit's gematria display (compact and peak): words and number open the window with the engine's method, the stage's own result through the context", async () => {
  const state = { phase: "ready", value: 1237, methodKey: "מסתתר", methodLabel: "מסתתר", trace: null, gap: null };
  for (const display of ["compact", "peak"]) {
    const root = await mount(React.createElement(mod.GematriaView2029, { state, phrase: "התגלות", display }));
    try { const subject = { type: "number", id: "1237", label: "1237", resultValue: 1237, expression: "התגלות", method: "מסתתר" }; await pressAll(root, [["expression", subject], ["value", subject]]); }
    finally { await act(async () => { root.unmount(); }); }
  }
});
