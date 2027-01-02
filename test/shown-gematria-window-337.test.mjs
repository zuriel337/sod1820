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

test("one calculator on the whole site: no click opens a second window, and a number with no expression stays in it", () => {
  const read = name => readFileSync(new URL("../src/components/experience2029/" + name, import.meta.url), "utf8");
  // ZURIEL 2.1.2027: every "number" opening is the calculator, also for the callers that still ask for { window: true }.
  assert.match(read("SystemFrame2029.jsx"), /if \(capability === "number" && QuickCalculator\) return/);
  assert.match(read("SystemFrame2029.jsx"), /<QuickCalculator payload=\{transient\.payload\} target=\{inspectTarget\} \/>/);
  assert.match(read("RoyalMotion2029.jsx"), /setLead\(\{ number, text: text \|\| String\(number\) \}\)/);
  assert.doesNotMatch(read("RoyalMotion2029.jsx"), /window: true/);
  const row = readFileSync(new URL("../src/components/gematria2029/CalculatorTools337.jsx", import.meta.url), "utf8");
  for (const label of ["מלא", "חידוש", "דף המספר", 'tool="היכל"', "שיתוף"]) assert.ok(row.includes(label), label);
  assert.doesNotMatch(row, /window: true|openCapability|חלונית/);
});

test("the row's number page opens on what the reader has: the tapped number, the word with its value, and the word alone before the engine answers", () => {
  const row = readFileSync(new URL("../src/components/gematria2029/CalculatorTools337.jsx", import.meta.url), "utf8");
  const source = row.match(/export (function windowSubject337[\s\S]*?\n\})/)[1];
  const subject = new Function(source + "\nreturn windowSubject337;")();
  const target = { type: "number", id: "888", label: "888", resultValue: 888 }, arrival = { expression: "ביטוי מוביל", target };
  assert.equal(subject({ expression: "ביטוי מוביל", methodKey: "רגיל", value: undefined, arrival }), target, "a tapped number stays the number, settled or not");
  assert.equal(subject({ expression: "ביטוי מוביל", methodKey: "רגיל", value: 888, arrival }), target);
  assert.deepEqual(subject({ expression: "משיח", methodKey: "רגיל", value: 358, arrival }), { type: "number", id: "358", label: "358", resultValue: 358, expression: "משיח", method: "רגיל" });
  assert.deepEqual(subject({ expression: "משיח", methodKey: "רגיל", value: undefined }), { type: "phrase", id: "משיח", label: "משיח", expression: "משיח", method: "רגיל" }, "a quick press never opens an empty window");
  assert.equal(subject({ expression: "", methodKey: "רגיל", value: undefined, arrival }), null, "nothing typed: the page's own subject");
  assert.match(row, /const subject = windowSubject337\(\{ expression, methodKey, value, arrival \}\);/);
  assert.match(row, /numberExpressionFocusHref\(number, \{ expression: subject\.expression, method: subject\.method \}\)/);
});

test("private research promises only what it does: no search log and no showing, and never that nothing leaves the reader", () => {
  const words = readFileSync(new URL("../src/components/gematria2029/CalculatorPrivate337.jsx", import.meta.url), "utf8").match(/<small>[^<]*<\/small>/)[0];
  assert.match(words, /לא נכנס ליומן החיפושים ולא מוצג באתר/); assert.match(words, /לא יירשם ביומן ולא יוצג/);
  assert.doesNotMatch(words, /אצלכם|אצלך|לא נשלח|אף אחד/, "the server computes the expression, so it does leave the reader");
  assert.match(readFileSync(new URL("../src/lib/searchLog2029.js", import.meta.url), "utf8"), /if \(isBot\(\) \|\| isAnon\(\)\) return false;/);
});
