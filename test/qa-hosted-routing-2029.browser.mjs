import assert from "node:assert/strict";
import test from "node:test";
import { HOSTED_QA_ORIGIN } from "../scripts/qa-hosted-target-2029.mjs";
import { verifyHostedQaRouting } from "../scripts/qa-hosted-routing-2029.mjs";

test("actual #1607 browser and worker route through QA before any write is allowed", { timeout: 90000 }, async () => {
  const upstream = [];
  const result = await verifyHostedQaRouting({
    env: {
      ...process.env,
      SOD1820_QA_BROWSER_UPSTREAM: HOSTED_QA_ORIGIN,
      SOD1820_QA_WORKER_UPSTREAM: HOSTED_QA_ORIGIN,
      SOD1820_QA_SUPABASE_ORIGIN: HOSTED_QA_ORIGIN,
      SOD1820_QA_PUBLISHABLE_KEY: "sb_publishable_test_only",
    },
    fetchImpl: async (url, request) => {
      upstream.push([url, request.method, request.redirect]);
      return new Response("{}");
    },
  });
  assert.ok(result.workerWritesBlocked >= 1);
  assert.deepEqual(upstream, [[HOSTED_QA_ORIGIN + "/auth/v1/settings", "GET", "error"]]);
});
