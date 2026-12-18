import test from "node:test";
import assert from "node:assert/strict";
import { selectHeavy } from "../scripts/select-heavy-checks-2029.mjs";

const pick = (files, extra = {}) => selectHeavy({ event: "pull_request", files, ...extra });

test("a presentation-only change skips the heavy browser gates and the base comparison needs no CSS-free change", () => {
  assert.deepEqual(pick(["src/components/experience2029/PostLatestUpdates2029.jsx", "test/home-live-updates-2029.test.mjs"]), { heavy: false, perfcmp: false });
  assert.deepEqual(pick(["docs/x.md"]), { heavy: false, perfcmp: false });
});
test("security, privacy, permission, storage, artifact, workflow and dependency changes are never skipped", () => {
  for (const f of ["supabase/migrations/1.sql", "src/context/AuthContext.jsx", "src/lib/supabaseClient.js", "src/components/Login2029.jsx", "public-reading-deploy/vercel.json", ".github/workflows/x.yml", "package.json", "public/sw.js", "src/lib/analytics2029.js", "src/components/Consent2029.jsx"]) assert.equal(pick([f]).heavy, true, f);
});
test("a first-load risk triggers the base comparison, a plain component does not", () => {
  assert.equal(pick(["src/components/experience2029/home.css"]).perfcmp, true);
  assert.equal(pick(["src/main.jsx"]).perfcmp, true);
  assert.equal(pick(["src/components/gematria2029/Calc.jsx"]).perfcmp, false);
});
test("schedule, dispatch and the labels always run everything they name", () => {
  assert.deepEqual(selectHeavy({ event: "schedule" }), { heavy: true, perfcmp: true });
  assert.deepEqual(selectHeavy({ event: "workflow_dispatch" }), { heavy: true, perfcmp: true });
  assert.deepEqual(pick(["docs/x.md"], { labels: "full-ci" }), { heavy: true, perfcmp: true });
  assert.deepEqual(pick(["docs/x.md"], { labels: "perf-compare" }), { heavy: false, perfcmp: true });
});
