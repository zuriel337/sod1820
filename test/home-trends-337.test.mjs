// The crown of what people research on the Home (ZURIEL 337, 29.12.2026): the leading expression of a number is a human decision that is read, never a guess, and never an unpublished row.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fetchLeadMeanings, fetchOpenedNumber, leadMeanings, oneRow, openedNumber, orderPhrases } from "../src/lib/research/numberMeaning2029.js";

const LEADS = [{ phrase: "משיח", ragil: 358, lead_rank: 1 }, { phrase: "שלמות", ragil: 776, lead_rank: 1 }, { phrase: "בני ישמעאל אחרית הימים", ragil: 1237, lead_rank: 1 }, { phrase: "תיקון", ragil: 566, lead_rank: 1 }, { phrase: "משיח בן יוסף", ragil: 566, lead_rank: 0 }];
const ROOTS = [{ number: 776, root_word: "ביאת המשיח" }, { number: 1237, root_word: "התגלות" }, { number: 1234, root_word: "התגלות" }];
const WORDS = [{ phrase: "ביאת המשיח", ragil: 776, misratar: 1003 }, { phrase: "התגלות", ragil: 844, misratar: 1237 }];

test("the decided order leads; a root word leads only when it reaches the number in another method, and its method is named", () => {
  const m = leadMeanings([358, 776, 1237, 566, 1234, 749], LEADS, ROOTS, WORDS);
  assert.deepEqual(m.get(358), { phrase: "משיח", method: "רגיל", label: null });
  assert.equal(m.get(776).phrase, "שלמות", "a root word that is itself Regular does not go over the decided order");
  assert.deepEqual(m.get(1237), { phrase: "התגלות", method: "מסתתר", label: "במסתתר" });
  assert.equal(m.get(566).phrase, "משיח בן יוסף", "rank 0 stands before rank 1");
  assert.equal(m.has(1234), false, "a root word that no stored method brings to the number is not shown");
  assert.equal(m.has(749), false, "a number without a decision is not given one");
});
test("an opened number: the decision first and then the short ones, the same words once, no lead twice", () => {
  assert.deepEqual(orderPhrases([{ phrase: "אור העולם" }, { phrase: "נחש" }, { phrase: "רמז פלא", lead_rank: 2 }, { phrase: "משיח", lead_rank: 1 }, { phrase: "נָחָשׁ" }], "משיח"), ["רמז פלא", "נחש", "אור העולם"]);
  const o = openedNumber(1237, [{ phrase: "תורת הצופן", ragil: 1237, lead_rank: 3 }, { phrase: "התגלות", ragil: 844, misratar: 1237, lead_rank: 1 }, { phrase: "עלות השחר", ragil: 1019, misratar: 1237 }, { phrase: "רפואה", ragil: 292, kadmi: 1237 }], { phrase: "התגלות", method: "מסתתר" });
  assert.deepEqual(o.methods, [{ key: "מסתתר", label: "במסתתר", phrases: ["עלות השחר"] }, { key: "קדמי", label: "במשולש", phrases: ["רפואה"] }]);
  assert.deepEqual(o.regular, ["תורת הצופן"]);
  assert.equal(o.decided, true);
  assert.deepEqual(openedNumber(358, [{ phrase: "ליברפול", ragil: 358, gadol: 358 }], null).methods, [], "the same word is not repeated under another method");
  assert.deepEqual(oneRow(["בני ישמעאל אחרית הימים", "כה אמר יהוה אלהי ישראל"]), ["בני ישמעאל אחרית הימים"]);
});
/** A client that records its requests. */
function fake(answers) {
  const calls = [], from = table => { const call = { table, ops: [] }; calls.push(call); const q = new Proxy({}, { get: (_, key) => (key === "then" ? (ok, no) => Promise.resolve(answers(call)).then(ok, no) : (...a) => { call.ops.push([key, ...a]); return q; }) }); return q; };
  return { calls, from };
}
test("every read asks only for verified and published expressions; the same numbers are read once, and a failure is not kept", async () => {
  const api = fake(({ table, ops }) => ({ data: table === "number_roots" ? ROOTS.filter(x => x.number === 1237) : ops.some(o => o[1] === "phrase") && ops.some(o => o[0] === "in" && o[1] === "phrase") ? WORDS : LEADS, error: null }));
  const first = await fetchLeadMeanings([358, 1237], { api, now: 1 }); await fetchLeadMeanings([1237, 358], { api, now: 2 });
  assert.equal(first.get(1237).phrase, "התגלות"); assert.equal(api.calls.length, 3);
  await fetchOpenedNumber(358, null, { api });
  for (const c of api.calls.filter(x => x.table === "gematria_words")) for (const column of ["is_verified", "is_published"]) assert.ok(c.ops.some(o => o[0] === "eq" && o[1] === column && o[2] === true), column);
  assert.match(api.calls.at(-1).ops.find(o => o[0] === "or")[1], /^ragil\.eq\.358,misratar\.eq\.358/);
  const broken = fake(() => ({ data: null, error: new Error("down") }));
  await assert.rejects(fetchLeadMeanings([10], { api: broken, now: 3 }));
  assert.equal((await fetchLeadMeanings([358], { api, now: 4 })).get(358).phrase, "משיח");
});
test("the strip shows no count and no name, asks only an administrator, saves through the existing order, and speaks as the site", () => {
  const jsx = readFileSync("src/components/gauges2029/HomeTrends337.jsx", "utf8"), lib = readFileSync("src/lib/research/numberMeaning2029.js", "utf8"), api = readFileSync("src/lib/supabaseApi2029.js", "utf8");
  assert.match(jsx, /waiting = isAdmin \?/); assert.match(jsx, /admin && !m && !data\.decided/);
  assert.match(lib, /setLeadRanks/); assert.match(api, /rpc\("admin_set_lead_ranks"/);
  assert.doesNotMatch(lib, /\.(insert|update|upsert)\(|gematria_words"\)[^;]*\.delete\(/);
  assert.doesNotMatch(jsx.replace(/^\s*\/\/.*$|\/\*[\s\S]*?\*\//gm, ""), /בעלים|בעל האתר|visitors|\.count/);
});
