import assert from "node:assert/strict";
import test from "node:test";
import { allowedCensusQuery, createElsCensusHandler } from "../server/elsCensusApi.js";
import { buildCipherReport } from "../server/elsCensusMath.js";
import { censusState, filterCipherCensus, previewCipherWithholding } from "../src/lib/elsCensusReview.js";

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

test("archive rows use the protected snapshot reader and omit identity fields", async () => {
  const handler = createElsCensusHandler({ database: "https://example.test", apiKey: "unused",
    fetchImpl: async () => { throw new Error("archive must not use the database"); },
    loadArchive: () => ({ version: 1, measured_at: "2026-11-30T01:00:00Z", sources: {
      archive_operations: [{ term: null, kind: "empty", person_id: "omit" }],
    } }),
  });
  const res = response();
  await handler({ url: "/api/els-census?source=archive_operations&offset=0", headers: {} }, res);
  assert.deepEqual(res.data, { rows: [{ term: null, kind: "empty", at: null, scope: null, skip: null }],
    next: null, snapshot_at: "2026-11-30T01:00:00Z" });
});
