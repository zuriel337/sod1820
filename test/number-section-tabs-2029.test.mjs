import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { NUMBER_SECTION_TABS, numberSectionTab } from "../src/components/number2029/numberSections2029.js";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const page = read("src/components/number2029/NumberLivingWorld2029.jsx");

test("every section of the lower half has a tab, and no section is left out of the document", () => {
  const ids = [...page.matchAll(/<section\b[^>]*?\bid="(number-[a-z-]+)"/g)].map((m) => m[1]);
  assert.ok(ids.length >= 11);
  for (const id of ids) {
    assert.ok(numberSectionTab(id), `${id} has no tab`);
    assert.ok(page.includes(`{...off("${id}")}`), `${id} does not follow the open tab`);
  }
  assert.equal(numberSectionTab("rf-cross"), null);
  assert.equal(new Set(NUMBER_SECTION_TABS.map(([id]) => id)).size, NUMBER_SECTION_TABS.length);
});

test("every jump to a section opens its tab first", () => {
  for (const path of ["src/pages/Number2029Page.jsx", "src/components/number2029/FusionNumberStage2029.jsx",
    "src/components/number2029/modes/NumberModeBar2029.jsx", "src/components/number2029/NumberLivingWorld2029.jsx"]) {
    assert.match(read(path), /revealNumberSection\(/, path);
  }
});
