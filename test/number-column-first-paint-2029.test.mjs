// The desktop number page has one column, from the first drawing. The page's own sheet states it (royalFusionNumber2029.css) and arrives late; the frame states
// the same values for the route itself. If the two ever differ, the whole column moves while the page loads (layout shift 0.106 at 1440 before, 0.011 after).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const css = file => readFileSync(new URL(`../src/components/${file}`, import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
const value = (sheet, selector, name) => { const at = sheet.indexOf(selector); assert.ok(at >= 0, selector); return sheet.slice(at + selector.length).match(new RegExp(`^\\{(?:[^}]*;)?\\s*${name}:([^;}!]+)`))?.[1].trim(); };

test("the frame gives the number route the same column as the page's own sheet", () => {
  const frame = css("experience2029/systemFrame2029.css"), page = css("number2029/royalFusionNumber2029.css");
  const route = "#root .royal-shell.closed-shell.number-page-route .sod29-main-stage.has-context-rail";
  assert.match(frame, /@media\(min-width:1100px\)\{#root \.royal-shell\.closed-shell\.number-page-route/, "the same width as in the page's sheet");
  for (const name of ["grid-template-columns", "gap"]) assert.equal(value(frame, route, name), value(page, "#root .royal-shell .sod29-main-stage:has([data-fusion-page])", name), name);
  assert.equal(value(frame, route, "padding-inline-start"), value(page, "#root .royal-shell.closed-shell .sod29-main-stage:has([data-fusion-page])", "padding-inline-start"));
  assert.ok(value(frame, route, "gap"), "values are read, not undefined");
});
