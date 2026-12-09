// Five kinds of traffic on separate lines, never added together (ZURIEL 9.12.2026, item 6).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { TRAFFIC_KINDS_2029, trafficKindRows } from "../src/lib/admin2029/trafficKinds2029.js";

const pulse = { totals: { human: { page_views: 900 }, unknown: { page_views: 400 } }, crawlers: { served: 12000, days: 7 } };

test("the five kinds are named, in this order, each with what it counts", () => {
  assert.deepEqual(TRAFFIC_KINDS_2029.map(k => k.id), ["raw", "human", "unknown", "bots", "ga4"]);
  for (const kind of TRAFFIC_KINDS_2029) assert.ok(kind.label && kind.means.length > 20, kind.id);
  assert.match(TRAFFIC_KINDS_2029.find(k => k.id === "unknown").means, /אינה נספרת כאדם ואינה נספרת כבוט/);
  assert.match(TRAFFIC_KINDS_2029.find(k => k.id === "ga4").means, /אינה מצטרפת/);
});

test("each row carries its own number, unit, window and source; raw traffic and GA4 are read where they are measured, with no number here", () => {
  const rows = Object.fromEntries(trafficKindRows({ entrances: 321, rangeLabel: "2026-12-09", pulse, pulseLabel: "השבוע האחרון", botVisitors: 55, botDays: 7 }).map(r => [r.id, r]));
  assert.equal(rows.human.value, 321); assert.equal(rows.human.unit, "כניסות"); assert.equal(rows.human.source, "traffic_daily");
  assert.equal(rows.unknown.value, 400); assert.equal(rows.unknown.unit, "צפיות בדפים");
  assert.equal(rows.bots.value, 12000); assert.match(rows.bots.extra, /55/);
  assert.equal(rows.raw.value, null); assert.match(rows.raw.source, /Vercel/);
  assert.equal(rows.ga4.value, null); assert.match(rows.ga4.source, /GA4/);
});

test("a missing input is a row without a number, never a zero; an unusable number is not shown", () => {
  const rows = Object.fromEntries(trafficKindRows({}).map(r => [r.id, r]));
  for (const id of ["human", "unknown", "bots"]) assert.equal(rows[id].value, null, id);
  const odd = Object.fromEntries(trafficKindRows({ entrances: -4, pulse: { totals: { unknown: { page_views: "7" } }, crawlers: { served: 1.5 } } }).map(r => [r.id, r]));
  for (const id of ["human", "unknown", "bots"]) assert.equal(odd[id].value, null, id);
});

test("the gate renders the rows one by one and never a total", () => {
  const gate = readFileSync(new URL("../src/components/admin2029/AdminGateAnalytics2029.jsx", import.meta.url), "utf8");
  assert.match(gate, /data-admin-traffic-kinds="true"/);
  assert.match(gate, /לא מסכמים בין השורות/);
  assert.doesNotMatch(gate, /(entrances|page_views|served)[^\n]*\+[^\n]*(entrances|page_views|served|bot_visitors)/, "no sum of kinds");
  const lib = readFileSync(new URL("../src/lib/admin2029/trafficKinds2029.js", import.meta.url), "utf8");
  assert.doesNotMatch(lib.replace(/\/\/[^\n]*/g, ""), /reduce\(|\bsum\b/);
});
