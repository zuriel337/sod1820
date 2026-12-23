// The proposed story window and the list of older-design remnants in the owner's library (ZURIEL 337, 23.12.2026). Preview only: the product viewer is unchanged.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), "utf8"), HOME = "src/components/foundation2029/";
const NEW = read(`${HOME}RoyalStory2029.jsx`), CSS = read(`${HOME}royalStory2029.css`), TODAY = read("src/components/experience2029/StoryViewerOnDemand2029.jsx");
const LIST = JSON.parse(read("docs/reviews/royal-foundation-library-337-20261223/remnants.json"));

test("the new drawing keeps every ability of the story window of today", () => {
  const both = ["node.showModal()", "PHOTO_MS = 6000", 'history.pushState({ ...history.state, orGeulaStory: true }, "")', "history.back()", 'window.addEventListener("popstate", back)', "document.hidden", 'report("complete", index)', 'report("close", index)',
    '"item_view"', 'delta > 0 ? "next" : "prev"', "prefers-reduced-motion: reduce", 'event.key === "ArrowLeft" ? 1 : -1', "Math.abs(dx) > 55", "dx > 0 ? 1 : -1", "onEndedCapture", "timeLeft.current - (performance.now() - start)", "previous?.focus({ preventScroll: true })",
    "panel ? setPanel(null) : close()", "panel && model.external ? null : detail", 'aria-live="polite"', "NowRowDetail2029"];
  for (const part of both) { assert.ok(TODAY.includes(part), `today: ${part}`); assert.ok(NEW.includes(part), `new: ${part}`); }
});

test("arrows are drawn, nothing is cropped, and the older blue and boxes are gone", () => {
  assert.doesNotMatch(NEW.replace(/^\s*\/\/.*$/gm, ""), /[‹›←→▶◀]/); assert.match(NEW, /next: "M14\.5 5\.5 8 12/);
  assert.doesNotMatch(NEW + CSS, /is-primary|r29-sheet|accent-text|--r29-azure|serif|Georgia|Courier/);
  assert.match(CSS, /object-fit:contain/); assert.match(CSS, /prefers-reduced-motion/); assert.match(CSS, /safe-area-inset-bottom/);
  // The neighbour medallion and the room light may cover their round window. The story's own picture may not.
  for (const line of CSS.split("\n").filter(row => row.includes("object-fit:cover"))) assert.match(line, /^\.rst-(air|disc|coin) img/);
});

test("every remnant says what is kept, where it is and what is advised", () => {
  assert.equal(LIST.length, 37); assert.equal(new Set(LIST.map(item => item.id)).size, 37);
  for (const item of LIST) { for (const key of ["title", "verdict", "severity", "does", "action", "verified"]) assert.ok(item[key], `${item.id} ${key}`); assert.ok(item.where.length, item.id); }
  assert.deepEqual(LIST.filter(item => item.owner).map(item => item.id), ["REM-02", "REM-29"]); assert.doesNotMatch(JSON.stringify(LIST), /https?:|@[\w-]+\.\w/);
});

test("the library stays out of the product", () => {
  for (const path of ["src/App2029.jsx", "src/main2029.jsx", "src/components/experience2029/OrGeulaSourceShortcut2029.jsx"]) assert.doesNotMatch(read(path), /foundation2029/);
});
