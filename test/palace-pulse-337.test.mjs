import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildPulse, numbersFromSeveral, readPulseMessage, realityMarks, splitVerified } from "../src/lib/palacePulse337/pulseExtract337.js";

const at = d => "2026-12-" + d + "T10:00:00Z";

test("a written number, a claim and its method stay apart, and nothing is calculated here", () => {
  const read = readPulseMessage("משיח=358\nבשנת 5787 נפגשו");
  assert.deepEqual(read.claims.map(c => [c.phrase, c.value, c.method, c.stated]), [["משיח", 358, "רגיל", false]]);
  assert.ok(!read.mentions.includes(358));
  for (const file of ["pulseExtract337.js", "pulseRead337.js"]) {
    const source = readFileSync(new URL("../src/lib/palacePulse337/" + file, import.meta.url), "utf8");
    assert.doesNotMatch(source, /anthropic|openai|ai-analyze|research-extract|\.insert\(|\.upsert\(|addContribution|log_search/i, file);
  }
});

test("one claim written twice is one claim; a written number is only a mention, wherever it came from", () => {
  const pulse = buildPulse([
    { key: "a", layer: "group", at: at(20), writer: "א", text: "משיח=358" },
    { key: "a", layer: "group", at: at(20), writer: "א", text: "משיח=358" },
    { key: "b", layer: "community", at: at(21), writer: "ב", text: "משיח=358" },
    { key: "c", layer: "event", at: at(22), text: "ראש הממשלה=999\nנפלו 70 טילים" },
  ]);
  assert.equal(pulse.messages, 3);
  assert.equal(pulse.claims.find(c => c.value === 358).occurrences.length, 2);
  // A verified claim from the reality stream is eligible like any other source; the written 70 stays a mention, not an event.
  assert.ok(pulse.claims.some(c => c.value === 999 && !c.approved));
  assert.deepEqual(pulse.mentions.map(m => [m.number, m.messages, "events" in m]), [[70, 1, false]]);
});

test("a verified claim is a finding only when it was approved; otherwise it is a novelty", () => {
  const pulse = buildPulse([
    { key: "world:1", layer: "finding", at: at(20), text: "משיח=358" },
    { key: "channel_updates:x", layer: "group", at: at(21), text: "נחש=358" },
    { key: "place:y", layer: "community", at: at(22), text: "ראש הממשלה=999" },
  ]);
  const { approved, novel } = splitVerified(pulse.claims, new Set(["channel_updates:x|358"]));
  assert.deepEqual(approved.map(c => c.value), [358, 358]);
  assert.deepEqual(novel.map(c => c.value), [999]);
});

test("several writers means two phrases and two voices, not one writer repeating", () => {
  const claim = (phrase, value, writer) => ({ phrase, value, occurrences: [{ writer, at: at(20) }] });
  assert.equal(numbersFromSeveral([claim("א", 10, "x"), claim("ב", 10, "x")]).length, 0);
  assert.deepEqual(numbersFromSeveral([claim("א", 10, "x"), claim("ב", 10, "y")]).map(e => [e.number, e.voices]), [[10, 2]]);
});

test("the board's marks: one source once a day, a known finding left to the board, years are not mentions", () => {
  const claim = { value: 358, occurrences: [{ key: "channel_updates:a", at: at(24) }, { key: "channel_updates:a", at: at(24) }, { key: "place:b", at: at(24) }] };
  assert.deepEqual(realityMarks([claim]), [{ n: 358, marks: "1224g2" }]);
  assert.deepEqual(realityMarks([claim], new Set(["channel_updates:a|358"])), [{ n: 358, marks: "1224g1" }]);
  assert.deepEqual(readPulseMessage("בשנת 2026 ו־5787 נאמר 424").mentions, [424]);
});
