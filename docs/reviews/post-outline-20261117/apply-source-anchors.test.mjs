import test from "node:test";
import assert from "node:assert/strict";
import { digest, materialize } from "./apply-source-anchors.mjs";

test("review insertions preserve UTF-16 offsets, adjacent inserts and exact source recovery", () => {
  const source = "🙂אב";
  const candidate = "🙂<b>א</b><i>ב</i>";
  const plan = { before: digest(source), after: digest(candidate), insertions: [
    { offset: 2, insert: "<b>" }, { offset: 3, insert: "</b>" },
    { offset: 3, insert: "<i>" }, { offset: 4, insert: "</i>" },
  ] };
  assert.equal(materialize(source, plan), candidate);
  assert.equal(materialize(candidate, plan), candidate);
  assert.equal(materialize(candidate, plan, true), source);
  assert.equal(materialize(source, plan, true), source);
  assert.throws(() => materialize(source + " ", plan), /changed/);
  const altered = { ...plan, insertions: [{ offset: 2, insert: "<u>" }] };
  assert.throws(() => materialize(source, altered), /digest mismatch/);
  assert.throws(() => materialize(candidate, altered, true), /differs at insertion/);
  assert.throws(() => materialize(source, { ...plan, insertions: [{ offset: 5, insert: "!" }] }), /source location/);
});
