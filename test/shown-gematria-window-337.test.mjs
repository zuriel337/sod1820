import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { shownGematria } from "../src/lib/research/shownGematria2029.js";

const origin = "https://sod1820.co.il";
const link = (href, textContent, extra = {}) => ({ href: origin + href, textContent, getAttribute: name => extra[name] ?? null, target: extra.target || "" });
const focus = "/number/631?focus=" + encodeURIComponent("נפתלי בנט") + "&method=" + encodeURIComponent("רגיל");

test("a shown number or equation opens the calculator with its own expression and method", () => {
  assert.deepEqual(shownGematria(link("/number/1290", "1,290"), "/gallery", origin), { type: "number", id: "1290", label: "1290", resultValue: 1290 });
  for (const text of ["נפתלי בנט = 631", "נפתלי בנט", "= 631"])
    assert.deepEqual(shownGematria(link(focus, text), "/post/x", origin), { type: "number", id: "631", label: "631", resultValue: 631, expression: "נפתלי בנט", method: "רגיל" }, text);
});

test("page links, new tabs, owned dialogs, other origins and the number page itself keep navigating", () => {
  assert.equal(shownGematria(link("/number/358", "358דף המספר"), "/", origin), null);
  assert.equal(shownGematria(link("/number/358", "358", { target: "_blank" }), "/", origin), null);
  assert.equal(shownGematria(link("/number/358", "358", { "aria-haspopup": "dialog" }), "/world", origin), null);
  assert.equal(shownGematria(link("/number/358", "358"), "/number/631", origin), null);
  assert.equal(shownGematria({ ...link("/number/358", "358"), href: "https://example.com/number/358" }, "/", origin), null);
  assert.equal(shownGematria(null, "/", origin), null);
});

test("the frame opens the new calculator by default; the calculator's own row leads on to the Number window", () => {
  const read = name => readFileSync(new URL("../src/components/experience2029/" + name, import.meta.url), "utf8");
  assert.match(read("SystemFrame2029.jsx"), /capability === "number" && QuickCalculator && !transient\.payload\?\.window/);
  assert.match(read("SystemFrame2029.jsx"), /target=\{inspectTarget\} open=\{openCapability\}/);
  assert.match(read("RoyalMotion2029.jsx"), /open\("number", target, \{ window: true \}\)/);
  // ZURIEL 25.12.2026: the quick calculator's five actions replaced the separate "Number window" button.
  assert.doesNotMatch(read("RoyalMotion2029.jsx"), /חלונית המספר/, "one button for the window, in the row");
  const row = readFileSync(new URL("../src/components/gematria2029/CalculatorTools337.jsx", import.meta.url), "utf8");
  for (const label of ["מלא", "חידוש", "חלונית", 'tool="היכל"', "שיתוף"]) assert.ok(row.includes(label), label);
});
