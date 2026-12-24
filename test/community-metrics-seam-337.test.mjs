// The seam between the royal community and package 20A's findings answer (337, 24.12.2026): shape, null-not-zero, no summing, preview-only sample.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { metricsView, heldBy, stageRows, isSample } from "../src/lib/community/communityMetricsAdapter2029.js";
import { SAMPLE_FINDINGS_MODEL } from "../src/lib/community/communityMetricsSample2029.js";
import { STAGE_IDS } from "../src/lib/community/communityGateway2029.js";

const model = (over = {}) => ({ scope: "all", ref: null, at: null, findings: 9816,
  stages: [["intake", 9816], ["calc", 9000], ["research", 6857], ["tree", 500], ["promo", 4000]].map(([id, count]) => ({ id, label: id, count })),
  awaiting: 2820, noReview: 139, added: { day: 3, week: 20, month: 80 }, sources: [{ key: "research", label: "חומרי המחקר", count: 5000 }, { key: "words", label: "מאגר הגימטריות", count: 6000 }],
  researchers: [{ slug: "a-b", name: "א ב", findings: 12, approved: 9, published: 4 }], ...over });

test("a missing answer is null, never zero, and the manager's rows say so", () => {
  assert.equal(metricsView(null), null);
  assert.equal(metricsView({}), null);
  assert.deepEqual(stageRows(null).map(r => r.count), [null, null, null, null, null]);
  assert.deepEqual(stageRows(null).map(r => r.id), [...STAGE_IDS]);
});
test("the five stage ids are the gateway's and each is counted alone", () => {
  const v = metricsView(model());
  assert.deepEqual(v.stages.map(s => s.id), [...STAGE_IDS]);
  assert.equal(v.stages.find(s => s.id === "research").label, "אושרו מחקרית");
  assert.equal(v.mode, "live");
});
test("an answer that does not add up is refused whole, never repaired on a screen", () => {
  assert.equal(metricsView(model({ awaiting: 2819 })), null);
  assert.equal(metricsView(model({ stages: model().stages.slice(0, 4) })), null);
  assert.equal(metricsView(model({ added: { day: 1, week: 2, month: null } })), null);
  assert.equal(metricsView(model({ scope: "number" })), null);
  assert.equal(metricsView(model({ findings: -1 })), null);
});
test("sources are carried as they are and never summed; a person comes only from the same answer", () => {
  const v = metricsView(model());
  assert.equal(v.sources.length, 2);
  assert.equal("sourcesTotal" in v, false);
  assert.deepEqual({ ...heldBy(v, "a-b") }, { findings: 12, approved: 9, published: 4 });
  assert.equal(heldBy(v, "nobody"), null);
  assert.equal(heldBy(null, "a-b"), null);
});
test("the sample is structure only: marked, valid, and names no one", () => {
  const v = metricsView(SAMPLE_FINDINGS_MODEL, { mode: "sample" });
  assert.ok(v && isSample(v));
  assert.equal(v.people.size, 0);
});
test("the sample is reachable only by a lazy import, and the components stay free of readers and stores", () => {
  const read = f => readFileSync(new URL("../src/components/community2029/" + f, import.meta.url), "utf8");
  const m = read("RoyalTourMetrics2029.jsx");
  assert.match(m, /import\("\.\.\/\.\.\/lib\/community\/communityMetricsSample2029\.js"\)/);
  assert.doesNotMatch(m, /^import .*Sample2029/m);
  for (const f of ["RoyalTourMetrics2029.jsx", "RoyalTourStats2029.jsx", "RoyalTourPeople2029.jsx", "RoyalTourHome2029.jsx", "CommunityRoyalTour2029.jsx"])
    assert.doesNotMatch(read(f), /supabase|fetch\(|\.rpc\(|localStorage|sessionStorage/, f);
});
