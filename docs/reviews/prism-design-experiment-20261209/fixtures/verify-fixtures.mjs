// Read-only verification of the six prism fixtures against the REAL derivation code on main
// (src/lib/research/numberCoreProjection.js: deriveHiddenCrossings, deriveCrossings).
// Input: snapshot-engine-20261209.json (engine rows taken with SELECT only). No network, no writes.
//   node docs/reviews/prism-design-experiment-20261209/fixtures/verify-fixtures.mjs
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { deriveHiddenCrossings, deriveCrossings } from "../../../../src/lib/research/numberCoreProjection.js";

const snap = JSON.parse(readFileSync(new URL("./snapshot-engine-20261209.json", import.meta.url), "utf8"));
const rowsByPhrase = new Map(snap.rows.map((r) => [r[0], Object.fromEntries(snap.cols.map((c, i) => [c, r[i]]))]));
const rules = snap.registry_dependency_rules_conditional_equivalence_only;

const profileFor = (lead) => Object.entries(snap.method_columns).map(([methodKey, dbColumn]) => ({
  methodKey, displayLabel: methodKey, dbColumn, sortOrder: snap.method_sort_order[methodKey],
  computedValue: rowsByPhrase.get(lead)[dbColumn],
  dependencyRules: (rules[methodKey] || []).map((r) => ({ type: "conditional_equivalence", condition: r.condition, to: r.to })),
}));

// Mirror of the module's private hiddenCrossAnagramKey, used ONLY to classify candidates the engine filters out.
const FINAL = { ך: "כ", ם: "מ", ן: "נ", ף: "פ", ץ: "צ" };
const anaKey = (s) => s.replace(/[^א-ת]/g, "").split("").map((c) => FINAL[c] || c).sort().join("");

function census(lead, root) {
  const profile = profileFor(lead);
  const candidates = snap.rows.map((r) => rowsByPhrase.get(r[0])).filter((c) => c.ragil === root && c.phrase !== lead);
  const crossings = deriveHiddenCrossings({ expression: lead, methodProfile: profile, candidates, limit: 40 });
  const crossingByPartner = new Map(crossings.map((c) => [c.partner, c]));
  const out = candidates.map((c) => {
    const rawMatches = profile.filter((m) => c[m.dbColumn] != null && c[m.dbColumn] === m.computedValue).map((m) => m.methodKey);
    const cr = crossingByPartner.get(c.phrase);
    let kind = "single_method_only";
    if (cr) kind = "hidden_crossing";
    else if (anaKey(c.phrase) === anaKey(lead)) kind = "anagram_excluded";
    else if (rawMatches.length >= 2) kind = "dependent_match_not_a_crossing";
    return { partner: c.phrase, kind, rawMatchedMethods: rawMatches, rawCount: rawMatches.length,
      afterCollapseMethods: cr ? cr.methods.map((m) => m.methodKey) : null, afterCollapseCount: cr ? cr.methodCount : null };
  }).sort((a, b) => a.partner.localeCompare(b.partner, "he"));
  return { lead, root, candidatesWithSameRagil: candidates.length, census: out };
}

function meetings(lead, root) {
  const f = snap.families_fn_number_lookup[String(root)];
  const families = Object.entries(f).map(([method_key, phrases]) => ({ method_key, phrases }));
  return deriveCrossings({ families, expression: lead, root, methodProfile: profileFor(lead), limit: 40 });
}

const A = census("צמח", 138);
const B = census("אהבה", 13);
const find = (c, p) => c.census.find((x) => x.partner === p);

// --- expectations for the six fixture cases
assert.equal(find(A, "חנף").kind, "hidden_crossing");            assert.equal(find(A, "חנף").afterCollapseCount, 4);
assert.equal(find(B, "אחד").kind, "hidden_crossing");            assert.equal(find(B, "אחד").afterCollapseCount, 2);
assert.equal(find(A, "הצלחה").kind, "dependent_match_not_a_crossing"); assert.equal(find(A, "הצלחה").rawCount, 2);
assert.equal(find(A, "מצח").kind, "anagram_excluded");
const mA = meetings("צמח", 138).find((r) => r.partner === "ספירות");
const mB = meetings("אהבה", 13).find((r) => r.partner === "אחיו");
assert.ok(mA && mA.kind === "cross_method_intersection" && mA.methods.some((m) => m.methodKey === "אתבש" && m.owner === "ספירות"));
assert.ok(mB && mB.kind === "cross_method_intersection" && mB.methods.some((m) => m.methodKey === "מסתתר" && m.owner === "אחיו"));
// the meeting partners are NOT same-ragil candidates, so they can never be hidden crossings
assert.ok(!A.census.some((x) => x.partner === "ספירות")); assert.ok(!B.census.some((x) => x.partner === "אחיו"));

const tally = (c) => c.census.reduce((t, x) => (t[x.kind] = (t[x.kind] || 0) + 1, t), {});
console.log(JSON.stringify({
  verified_at: "2026-12-09", code: "src/lib/research/numberCoreProjection.js @ origin/main",
  צמח: { candidates: A.candidatesWithSameRagil, tally: tally(A), census: A.census },
  אהבה: { candidates: B.candidatesWithSameRagil, tally: tally(B), census: B.census },
  meetings: { "צמח|ספירות": mA, "אהבה|אחיו": mB },
  assertions: "ALL PASS"
}, null, 2));
