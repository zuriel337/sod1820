import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { newestGematriaGroups } from "../src/lib/research/homeNewGematria2029.js";

const read = path => readFileSync(new URL(`../src/${path}`, import.meta.url), "utf8");
const row = (value, at, anchor, extra = {}) => ({ value, latest_at: at, is_anchor: anchor, credit_name: "חוקר", credit_slug: "writer", total_count: 1,
  members: [{ id: `${value}`, phrase: `ביטוי ${value}`, value, method: "רגיל", created_at: at }], ...extra });

test("a new number that is not an anchor is not placed behind an older anchor", () => {
  const groups = newestGematriaGroups({ latest_groups: [row(358, "2026-12-10T12:00:00Z", true), row(573, "2026-12-24T12:00:00Z", false), row(1237, "2026-12-20T12:00:00Z", true)] });
  assert.deepEqual(groups.map(group => group.value), [573, 1237, 358]);
});

test("the credit, the method and the date arrive as recorded; a broken row is dropped and a failed reader gives nothing", () => {
  const [group] = newestGematriaGroups({ latest_groups: [row(1237, "2026-12-24T17:31:56Z", true, { members: [{ id: "a", phrase: "התגלות", value: 1237, method: "מסתתר", method_label: "מסתתר", created_at: "2026-12-24T17:31:56Z" }] })] });
  assert.equal(group.creditName, "חוקר");
  assert.equal(group.creditSlug, "writer");
  assert.equal(group.members[0].method, "מסתתר");
  assert.equal(group.latestAt, "2026-12-24T17:31:56Z");
  assert.deepEqual(newestGematriaGroups({ latest_groups: [{ value: 5, members: [] }, null] }), []);
  assert.deepEqual(newestGematriaGroups(null), []);
});

test("the Home row reuses the one reader and the one Number window, and loads lazily in a held place", () => {
  const rowSource = read("components/experience2029/HomeNewGematria2029.jsx");
  const home = read("components/experience2029/HomeLiving2029.jsx");
  assert.doesNotMatch(rowSource, /supabase|\.rpc\(|\.from\(/, "no reader of its own");
  assert.match(rowSource, /GemExpression2029/);
  assert.match(rowSource, /GemValue2029/);
  assert.match(home, /lazy\(\(\) => import\("\.\/HomeNewGematria2029\.jsx"\)\)/);
  assert.ok(home.indexOf("newest,\n") > 0 && home.indexOf("newest,\n") < home.indexOf("id:'arrivals'"), "before the reality stream");
  assert.match(read("components/experience2029/royalHome337.css"), /\.newgem337\{--hng-place:\d+px;min-height:var\(--hng-place\)\}/);
});
