// /stats (ZURIEL 29.11.2026): the numbers opened most recently first, and a strength meter ("הכי הרבה" / "בינוני" / "פחות") instead of counts
// for the public; the exact count is shown to the administrator only. Within traffic_intelligence_law: the lists stay the ones above the
// privacy floor (research_pulse_2029), only their order and their presentation change.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { pulseLevels2029, recentNumbers2029, PULSE_LEVELS_2029 } from "../src/lib/researchPulse2029.js";

test("the most recently opened number first; a tie by recency keeps the stronger first", () => {
  const list = recentNumbers2029([{ n: 345, events: 20, last_at: "2026-11-27T00:00:00Z" }, { n: 4307, events: 15, last_at: "2026-11-28T19:00:00Z" }, { n: 14, events: 12, last_at: "2026-11-28T19:00:00Z" }]);
  assert.deepEqual(list.map(x => x.n), [4307, 14, 345]);
});

test("three levels by place in the list, never a count; a short list is all at the top", () => {
  const items = [6, 5, 4, 3, 2, 1].map(events => ({ events }));
  const levels = pulseLevels2029(items);
  assert.deepEqual(items.map(x => levels.get(x)[0]), ["high", "high", "mid", "mid", "low", "low"]);
  assert.deepEqual(pulseLevels2029([{ events: 3 }, { events: 1 }]).size, 2);
  assert.ok([...pulseLevels2029([{ events: 3 }, { events: 1 }]).values()].every(level => level === PULSE_LEVELS_2029[0]));
});

test("the page shows the meter to everyone and the count to the administrator only", () => {
  const page = readFileSync(new URL("../src/pages/Stats2029Page.jsx", import.meta.url), "utf8");
  assert.match(page, /<h3>המספרים שנפתחו לאחרונה<\/h3>/);
  assert.doesNotMatch(page, /המספרים שנפתחים הכי הרבה/);
  assert.match(page, /const admin = isAdmin === true;/);
  assert.match(page, /\{admin && count != null \? <span className="stats29-admin-count">/);
  for (const unit of ["פתיחות", "חישובים", "קריאות", "בחירות"]) assert.doesNotMatch(page, new RegExp(`pulseCount\\(x\\.events\\)\\} ${unit}`), unit);
});
