import assert from "node:assert/strict";
import test from "node:test";
import { allowedCensusQuery, createElsCensusHandler } from "../server/elsCensusApi.js";
import { buildCipherReport } from "../server/elsCensusMath.js";
import { censusState, filterCipherCensus, previewCipherWithholding, projectCipherApproval } from "../src/lib/elsCensusReview.js";
import { isSavedCipherAnchorContext, savedCipherAnchorContext, savedCipherAnchors } from "../src/lib/research/savedCipherContinuation.js";
import { normalizeResearchContext } from "../src/lib/research/researchContext.js";

function response() {
  return { statusCode: 200, status(value) { this.statusCode = value; return this; },
    json(value) { this.data = value; return this; } };
}

test("census parameters are fixed to the supported read paths", () => {
  assert.equal(allowedCensusQuery(new URLSearchParams()), true);
  assert.equal(allowedCensusQuery(new URLSearchParams("source=visitors&offset=100")), true);
  assert.equal(allowedCensusQuery(new URLSearchParams("source=visitors&offset=100&offset=200")), false);
  assert.equal(allowedCensusQuery(new URLSearchParams("source=search_log&before=not-a-date")), false);
  assert.equal(allowedCensusQuery(new URLSearchParams("source=my_history&user_id=other")), false);
  assert.equal(allowedCensusQuery(new URLSearchParams("source=archive_operations&offset=0")), false);
});

test("history uses the caller's credential and projects only search details", async () => {
  const requests = [];
  const handler = createElsCensusHandler({ database: "https://example.test", apiKey: "publishable", fetchImpl: async (url, options) => {
    requests.push([url, options]);
    return new Response(JSON.stringify([{ term: "אמת", at: "2026-11-30", kind: "search", user_id: "omit", skip: "18" }]));
  } });
  const res = response();
  await handler({ url: "/api/els-census?source=visitors&offset=0", headers: { authorization: "Bearer caller" } }, res);
  assert.deepEqual(res.data, { rows: [{ term: "אמת", at: "2026-11-30", kind: "search", scope: null, skip: 18 }], next: null });
  assert.equal(requests[0][1].headers.Authorization, "Bearer caller");
  assert.equal(requests[0][1].cache, "no-store");
  assert.equal(requests[0][0].searchParams.get("section"), "eq.els");
});

test("census labels missing identity without inventing a result", () => {
  const { results } = buildCipherReport([{ id: "fixture", search_term: "", scope: "torah", skip_distance: 30, positions: {} }]);
  assert.equal(results[0].anchor.state, "missing_identity");
  assert.equal(results[0].preview, null);
});

test("the approval bundle keeps proven changes separate and drops private history and ownership fields", () => {
  const result = projectCipherApproval([
    { id: "a", title: "א", direction: "down", owner_user_id: "private", audit: {
      anchor: { state: "recovered", evidence: "unique_fixed_skip" }, patch: { id: "a", direction: "fwd", owner_user_id: "private" },
    } },
    { id: "b", audit: { anchor: { state: "ambiguous", selections: 3 } } },
    { id: "c", audit: { anchor: { state: "recorded" } } },
  ]);
  assert.deepEqual(result.repairs.map(row => row.changes), [{ direction: { before: "down", after: "fwd" } }]);
  assert.deepEqual(result.unresolved.map(row => [row.id, row.possibilities]), [["b", 3]]);
  assert.doesNotMatch(JSON.stringify(result), /owner_user_id|private/);
});

test("cipher navigation preserves the exact source after the shared context is normalized", () => {
  const id = "facb1234-c123-4123-a123-345678901234";
  const row = { id, title: "צופן", primary_number: 337, anchor_numbers: [337, 1820],
    search_term: "תורה", scope: "torah", corpus_id: "0b022e8eef6f9c16", skip_distance: 2, direction: "fwd", start_index: 100 };
  assert.deepEqual(savedCipherAnchors(row), [337, 1820]);
  assert.equal(savedCipherAnchorContext(row, 13), null);
  const context = normalizeResearchContext(savedCipherAnchorContext(row, 1820));
  assert.equal(isSavedCipherAnchorContext(context), true);
  assert.equal(context.selection.sourceRef, `els_records:${id}`);
  assert.equal(context.selection.locator, "els:0b022e8eef6f9c16:תורה:2:1:100");
  assert.equal(context.returnTo.href, `/code?record=${id}`);
  assert.equal(isSavedCipherAnchorContext({ ...context, returnTo: { ...context.returnTo, href: "/code" } }), false);
});

test("malformed historical findings and scopes do not interrupt the census", () => {
  const { results } = buildCipherReport([
    { id: "legacy", search_term: "תורה", scope: "torah", direction: "back", skip_distance: 50,
      positions: { findings: [null, { t: "אמת", sh: "20_1_50" }, { t: "תורה", sh: ["1_1_99999999999999"] }] } },
    { id: "unknown", search_term: "תורה", scope: "constructor", skip_distance: 50,
      engine_detail: { golden_scan_v1: { exact_intersections: [null, { intersections: [{ pos0: 20 }] }] } } },
  ]);
  assert.deepEqual(results[0].findings.map(finding => finding.state), ["bad_coordinates", "bad_coordinates", "bad_coordinates"]);
  assert.equal(results[1].anchor.state, "missing_identity");
  assert.equal(results[1].patch, null);
});

test("withholding removes both public projections and preserves owner and matrix", () => {
  const row = { id: "fixture", visibility: "public", status: "published", self_published: true, owner_user_id: "owner",
    created_at: "2026-11-30T01:02:03Z", positions: { quality: { score: 70, rarity: 21 } }, anchor_numbers: [337,1820],
    audit: { duplicate: true, findings: [{ state: "mismatch" }] } };
  const hidden = previewCipherWithholding(row, "hidden");
  assert.equal(censusState(row), "library");
  assert.equal(censusState(hidden), "hidden");
  assert.equal(hidden.owner_user_id, row.owner_user_id);
  assert.equal(hidden.positions, row.positions);
  assert.equal(hidden.visibility, row.visibility);
  assert.equal(hidden.self_published, false);
  assert.equal(filterCipherCensus([row], { anchor:"337", quality:"60", rarity:"20", duplicate:"exact", from:"2026-11-30", audit:"finding_conflict" }).length, 1);
  assert.equal(filterCipherCensus([row], { to:"2026-11-29" }).length, 0);
});
