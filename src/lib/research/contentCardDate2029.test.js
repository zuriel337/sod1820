import assert from "node:assert/strict";
import { test } from "node:test";
import { formatFullContentCardDate } from "./contentCardDate2029.js";

test("a civil date has the full Gregorian and Hebrew years", () => {
  assert.deepEqual(formatFullContentCardDate("2026-11-29"), {
    hebrew: "י״ט בכסלו ה׳תשפ״ז",
    gregorian: "29.11.2026",
    dateTime: "2026-11-29",
  });
  assert.equal(formatFullContentCardDate("2024-03-25").hebrew, "ט״ו באדר ב׳ ה׳תשפ״ד");
});

test("timestamps cross midnight in Jerusalem, preserving the time and precision", () => {
  assert.equal(formatFullContentCardDate("2026-11-28T22:00:01.123456Z").gregorian, "29.11.2026");
  assert.equal(formatFullContentCardDate("2026-11-28T22:00:01.123456Z").dateTime, "2026-11-28T22:00:01.123456Z");
  assert.equal(formatFullContentCardDate("2026-06-02T21:00:00Z").gregorian, "03.06.2026");
  assert.equal(formatFullContentCardDate("2026-11-28T21:59:59Z").gregorian, "28.11.2026");
  assert.equal(formatFullContentCardDate("2026-09-30 23:22:21.430034+00").gregorian, "01.10.2026");
});

test("missing, partial, impossible and zone-less dates are not invented", () => {
  for (const input of [null, "", "2026-11", "2026-02-30", "2026-02-30T12:00:00Z", "2026-01-01T24:00:00Z", "2026-11-29T08:00:00"]) {
    assert.equal(formatFullContentCardDate(input), null, input);
  }
  assert.equal(formatFullContentCardDate("2030-01-01T00:00:00Z").gregorian, "01.01.2030");
});
