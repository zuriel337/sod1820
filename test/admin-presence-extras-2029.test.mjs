// D14/D15 admin display: counts only; a missing key is "no number", never a zero (ZURIEL 9.12.2026).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { presenceExtraRows } from "../src/lib/admin2029/presenceExtras2029.js";

test("an old payload (no new keys) yields rows without numbers, not zeros", () => {
  const rows = presenceExtraRows({ now_visitors: 3, source: "events_canonical_v1" });
  assert.equal(rows.length, 6);
  for (const row of rows) assert.equal(row.value, null, row.id);
  assert.deepEqual(presenceExtraRows(null).map(r => r.value), [null, null, null, null, null, null]);
});

test("real zeros and counts pass through; odd values are not shown", () => {
  const rows = Object.fromEntries(presenceExtraRows({ community_visitors: 0, community_messages_total: 25786, community_messages_last_hour: 1, number_link_opens: 12, number_link_visitors: 9, post_number_opens: -1, panel_opens: "7", panel_visitors: 1.5 }).map(r => [r.id, r]));
  assert.equal(rows.community_visitors.value, 0);
  assert.equal(rows.community_messages_total.value, 25786);
  assert.equal(rows.number_link_opens.value, 12); assert.equal(rows.number_link_opens.hint, "9 מבקרים");
  assert.equal(rows.post_number_opens.value, null);
  assert.equal(rows.panel_opens.value, null); assert.equal(rows.panel_opens.hint, null);
});

test("no message content, writer or per-user field is read; the gate renders the rows", () => {
  const lib = readFileSync(new URL("../src/lib/admin2029/presenceExtras2029.js", import.meta.url), "utf8").replace(/\/\/[^\n]*/g, "");
  assert.doesNotMatch(lib, /body|content|author|writer|email|user_id|person_id/i);
  const gate = readFileSync(new URL("../src/components/admin2029/AdminGateAnalytics2029.jsx", import.meta.url), "utf8");
  assert.match(gate, /data-admin-presence-extras="true"/);
});
