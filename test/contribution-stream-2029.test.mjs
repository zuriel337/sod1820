// 337 · תרומה מאושרת של חוקר בזרם ובציר: אותה רשומה, בשם מי שכתב, ורק כשהחיבור נפתח. השורות כאן נכתבו לבדיקה.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { contributionDoc2029, contributionParts2029, readContributionDocs2029 } from "../src/lib/research/contributionStream2029.js";
import { revelationAxis2029 } from "../src/lib/research/insight2029.js";
import { CONTRIBUTIONS_STREAM_ADMITTED_2029 } from "../src/lib/research/worldRealm2029.js";

const row = (more = {}) => ({ id: "11111111-1111-4111-8111-111111111111", parent_id: null, created_at: "2026-12-20T22:30:00Z", author_name: "חוקר לבדיקה", intent: "חידוש", origin: "community_2029", status: "approved", title: null, body: "לב = 32", deleted_at: null, thread_hidden_at: null, ...more });

test("an approved contribution is the same record, with the words and the credit of whoever wrote it", () => {
  const doc = contributionDoc2029(row());
  assert.equal(doc.ref, `research_contributions:${row().id}`);
  assert.deepEqual([doc.id, doc.description, doc.credit, doc.primaries, doc.contribution], [row().id, "לב = 32", "חוקר לבדיקה", [32], "תובנה"]);
  assert.equal(doc.date.iso, null, "a day that was not given is not completed");
  assert.equal(doc.date.basis, "נוסף 21.12.2026", "the day in Israel");
  assert.equal(revelationAxis2029([doc])[0].href, null, "no address is invented");
  assert.equal(revelationAxis2029([doc])[0].credit, "חוקר לבדיקה");
});

test("a comment, an unapproved or hidden row, a row of the system and a sum the engine does not confirm stay out", () => {
  for (const more of [{ intent: "תגובה" }, { status: "pending" }, { parent_id: "x" }, { deleted_at: "2026-12-21" }, { thread_hidden_at: "2026-12-21" }, { origin: "openweb" }, { author_name: "sod1820" }, { author_name: "" }, { body: "לב = 33" }, { body: "מילים בלי מספר" }])
    assert.equal(contributionDoc2029(row(more)), null, JSON.stringify(more));
});

test("the day and the source written at the end are parted from the words, and only a real day becomes a date", () => {
  assert.deepEqual(contributionParts2029("לב = 32\n\nתאריך האירוע: 7.10.2023\nמקור: ספר"), { words: "לב = 32", event: "2023-10-07", eventText: null, source: "ספר" });
  assert.deepEqual(contributionParts2029("לב = 32\n\nתאריך האירוע: ערב חנוכה"), { words: "לב = 32", event: null, eventText: "ערב חנוכה", source: null });
  assert.equal(contributionParts2029("תאריך האירוע: 31.2.2026").event, null);
  assert.equal(contributionParts2029("מקור: ספר\nלב = 32").words, "מקור: ספר\nלב = 32", "a line inside the words stays there");
  assert.equal(contributionDoc2029(row({ body: "לב = 32\n\nתאריך האירוע: 7.10.2023" })).date.iso, "2023-10-07");
});

test("the read asks only for approved open roots and writes nothing, and the join is closed until it is decided", async () => {
  const calls = [], client = { from(name) { calls.push(["from", name]); const step = new Proxy({}, { get: (_, key) => (key === "then" ? (ok) => ok({ data: [row(), row({ intent: "תגובה" })], error: null }) : (...args) => { calls.push([key, ...args]); return step; }) }); return step; } };
  assert.equal((await readContributionDocs2029(client)).length, 1);
  const asked = JSON.stringify(calls);
  for (const piece of ['["from","research_contributions"]', '["eq","status","approved"]', '["is","parent_id",null]', '["is","deleted_at",null]', '["is","thread_hidden_at",null]']) assert.ok(asked.includes(piece), piece);
  assert.equal(CONTRIBUTIONS_STREAM_ADMITTED_2029, false);
  const world = fs.readFileSync(new URL("../src/lib/research/worldRealm2029.js", import.meta.url), "utf8");
  assert.match(world, /contributions = CONTRIBUTIONS_STREAM_ADMITTED_2029/);
  assert.match(world, /import\("\.\/contributionStream2029\.js"\)/, "the reader is loaded only when it is asked for");
});
