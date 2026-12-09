import test from "node:test";
import assert from "node:assert/strict";
import { renderedLineCount, shouldCentre, MAX_CENTERED_LINES } from "../src/lib/research/postLineAlignment2029.js";

test("alignment follows the rendered line count: one or two lines centre, three or more stay at the start", () => {
  assert.equal(MAX_CENTERED_LINES, 2);
  assert.equal(renderedLineCount(32, 32), 1);
  assert.equal(renderedLineCount(64, 32), 2);
  assert.equal(renderedLineCount(96, 32), 3);
  assert.equal(shouldCentre(renderedLineCount(32, 32)), true);
  assert.equal(shouldCentre(renderedLineCount(64.4, 32)), true);
  assert.equal(shouldCentre(renderedLineCount(96, 32)), false);
});

test("a block with no measurable height is never centred by accident", () => {
  assert.equal(renderedLineCount(0, 32), 0);
  assert.equal(renderedLineCount(40, 0), 0);
  assert.equal(shouldCentre(0), false);
});
