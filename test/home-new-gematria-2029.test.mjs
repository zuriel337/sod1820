import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { newestGematria, ownerGematria, statedMethod } from "../src/lib/research/homeNewGematria2029.js";

import * as engine from "../src/lib/gematria.js";
const read = path => readFileSync(new URL(`../src/${path}`, import.meta.url), "utf8");
const row = (value, at, anchor, extra = {}) => ({ value, latest_at: at, is_anchor: anchor, credit_name: "חוקר", credit_slug: "writer", total_count: 1,
  members: [{ id: `${value}`, phrase: `ביטוי ${value}`, value, method: "רגיל", created_at: at }], ...extra });

test("a new number that is not an anchor is not placed behind an older anchor", () => {
  const items = newestGematria({ latest_groups: [row(358, "2026-12-10T12:00:00Z", true), row(573, "2026-12-24T12:00:00Z", false), row(1237, "2026-12-20T12:00:00Z", true)] });
  assert.deepEqual(items.map(item => item.value), [573, 1237, 358]);
});

test("two gematria of one number and one writer are two lines, each with its credit and method", () => {
  const at = "2026-12-24T17:31:56Z", member = (id, method) => ({ id, phrase: id, value: 1237, method, method_label: method, created_at: at });
  const items = newestGematria({ latest_groups: [row(1237, at, true, { members: [member("a", "מסתתר"), member("b", "רגיל")] })] });
  assert.deepEqual(items.map(item => [item.phrase, item.method, item.creditName, item.creditSlug]), [["a", "מסתתר", "חוקר", "writer"], ["b", "רגיל", "חוקר", "writer"]]);
  assert.deepEqual(newestGematria({ latest_groups: [{ value: 5, members: [] }, null] }), []);
  assert.deepEqual(newestGematria(null), []);
});

test("the owner sees every record that entered, once, with its true state; a rejected one stays out", () => {
  const listed = newestGematria({ latest_groups: [row(1237, "2026-12-24T17:00:00Z", true)] });
  const entered = (id, extra) => ({ id, phrase: id, ragil: 573, source: "חוקר", created_at: "2026-12-24T07:00:00Z", is_verified: false, state: "pending_wa", ...extra });
  const items = ownerGematria(listed, [entered("1237"), entered("w"), entered("p", { is_verified: true, source: "admin_curated" }), entered("q", { is_verified: true, source: "פוסט 5112" }), entered("r", { state: "rejected_by_admin" })], [{ id: "p", other_method: null }], engine);
  assert.deepEqual(items.map(item => [item.id, item.state, item.creditName]), [["1237", "public", "חוקר"], ["w", "waiting", "חוקר"], ["p", "public", null], ["q", "private", null]]);
});

test("a gematria is shown by the method it was entered by, never by an assumed regular value", () => {
  const word = (phrase, notes, all_values, ragil) => ({ id: phrase, phrase, notes, all_values, ragil, created_at: "2026-12-24T07:00:00Z" });
  const place = word("הנה מקום יהוה", "אינה ראיה מספרית עצמאית: אותן מילים בסדר אחר, אותו ערך, משולש 1237.", [101, 272, 285, 1237], 272);
  assert.deepEqual(statedMethod(place, engine), { method: "קדמי", methodLabel: "משולש", value: 1237 });
  const hidden = "רוסיה איראן סין ארהב", value = engine.METHODS.find(item => item.key === "מסתתר").fn(hidden);
  assert.deepEqual(statedMethod(word(hidden, "מקור: פוסט 5107; שיטת המקור: מסתתר; אימות במנוע הקנוני", [871, value], 871), engine), { method: "מסתתר", methodLabel: "מסתתר", value });
  assert.deepEqual(statedMethod(word("הפגנת קפלן כביש איילון", "contributor: x. גימטריה רגילה 1237.", [1237], 1237), engine), { method: "רגיל", methodLabel: "רגיל", value: 1237 });
  const sides = "הימין נגד השמאל", apart = engine.METHODS.find(item => item.key === "מסתתר").fn(sides);
  const [field] = ownerGematria([], [word(sides, "גילוי מאת חוקר", [548, apart], 548)], [{ id: sides, other_method: "מסתתר" }], engine);
  assert.deepEqual([field.value, field.method, field.methodUnstated, field.state], [apart, "מסתתר", undefined, "public"], "the register's method field leads");
  assert.equal(statedMethod({ ...place, notes: "משולש 1238." }, engine), null, "a value the engine does not give is not accepted");
  assert.equal(statedMethod({ ...place, notes: "משולש גדול 1237." }, engine), null, "one method's name inside another is not a match");
  const [shown] = ownerGematria([], [{ ...place, notes: "" }], [], engine);
  assert.deepEqual([shown.value, shown.method, shown.methodUnstated], [272, "רגיל", true], "with no stated method the regular value says so");
});

test("the Home row reuses the one reader and the one Number window, and loads lazily in a held place", () => {
  const rowSource = read("components/experience2029/HomeNewGematria2029.jsx");
  const home = read("components/experience2029/HomeLiving2029.jsx");
  assert.doesNotMatch(rowSource, /supabase|\.rpc\(|\.from\(/, "no reader of its own");
  assert.match(rowSource, /isAdmin \? readOwnerRegister\(\)/, "the register is asked for the owner only");
  assert.match(rowSource, /GemExpression2029/);
  assert.match(rowSource, /GemValue2029/);
  assert.match(home, /lazy\(\(\) => import\("\.\/HomeNewGematria2029\.jsx"\)\)/);
  assert.ok(home.indexOf("newest,\n") > 0 && home.indexOf("newest,\n") < home.indexOf("id:'arrivals'"), "before the reality stream");
  assert.match(read("components/experience2029/royalHome337.css"), /\.newgem337\{--hng-place:\d+px;min-height:var\(--hng-place\)\}/);
});
