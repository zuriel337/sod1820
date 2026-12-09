import test from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { measureRenderedLineAlignment, earlyArticleAlignScript2029 } from "../src/lib/research/postLineAlignment2029.js";

// jsdom has no layout, so the geometry is supplied: each paragraph reports the height its text would render at (lines x 30px).
function page(blocks) {
  const dom = new JSDOM(`<section id="root">${blocks.map(([role, lines, extra = ""]) => `<${extra.startsWith("h") ? "h2" : "p"} data-sod-role="${role}" data-lines="${lines}">x</${extra.startsWith("h") ? "h2" : "p"}>`).join("")}</section>`);
  const { window } = dom;
  window.getComputedStyle = () => ({ lineHeight: "30px", fontSize: "18px", paddingTop: "0", paddingBottom: "0", borderTopWidth: "0", borderBottomWidth: "0" });
  for (const el of window.document.querySelectorAll("[data-lines]")) el.getBoundingClientRect = () => ({ height: 30 * Number(el.getAttribute("data-lines")) });
  return window.document.getElementById("root");
}
const marks = root => [...root.children].map(el => el.getAttribute("data-sod-lines"));

test("alignment follows the rendered line count: up to two lines centre, above two the logical start, headings always centre", () => {
  const root = page([["short", 1], ["prose", 2], ["prose", 3], ["prose", 7], ["source", 4], ["verse", 2], ["verse", 5], ["title", 4, "h"]]);
  measureRenderedLineAlignment(root);
  assert.deepEqual(marks(root), ["center", "center", "start", "start", "start", "center", null, "center"]);
});

test("the decision changes with the rendered width, not with a character count", () => {
  const root = page([["prose", 2]]);
  measureRenderedLineAlignment(root);
  assert.equal(marks(root)[0], "center");
  root.firstElementChild.getBoundingClientRect = () => ({ height: 90 });   // the same text, narrower: three lines
  measureRenderedLineAlignment(root);
  assert.equal(marks(root)[0], "start");
});

test("an editor-chosen centred unit keeps its long paragraph centred (artistic freedom)", () => {
  const root = page([["prose", 5]]);
  const unit = root.ownerDocument.createElement("section"); unit.setAttribute("data-sod-unit-align", "center");
  unit.append(root.firstElementChild); root.append(unit);
  measureRenderedLineAlignment(root);
  assert.equal(unit.firstElementChild.getAttribute("data-sod-lines"), null);
});

test("the first document runs the very same function (one source, no copy)", () => {
  const script = earlyArticleAlignScript2029("sod29-ssr-article");
  assert.ok(script.includes(measureRenderedLineAlignment.toString()));
  assert.ok(script.startsWith("<script data-sod-article-first-align>") && script.endsWith("</script>"));
  assert.ok(!script.slice(8, -9).includes("</script>"));
});

test("adoption compares the article without the measured alignment mark: marked document nodes still match the page's unmarked text, a real difference still fails", async () => {
  const { documentArticleBodyMatches } = await import("../src/lib/research/postArticleAdoption2029.js");
  const dom = new JSDOM("<body></body>");
  globalThis.document = dom.window.document;
  try {
    const html = '<p data-sod-role="short">שורה</p><p data-sod-role="prose">פסקה ארוכה</p>';
    const body = document.createElement("div");
    body.innerHTML = '<p data-sod-role="short" data-sod-lines="center">שורה</p><p data-sod-role="prose" data-sod-lines="start">פסקה ארוכה</p>';
    assert.equal(documentArticleBodyMatches(body, html), true);
    body.firstChild.textContent = "שורה אחרת";
    assert.equal(documentArticleBodyMatches(body, html), false);
  } finally { delete globalThis.document; }
});
