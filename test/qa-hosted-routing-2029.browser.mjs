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

test("one-page mode forwards one canonical #1607 worker POST and nothing else", { timeout: 90000 }, async () => {
  const writes = [];
  const result = await verifyHostedQaRouting({
    onePageView: true,
    env: {
      ...process.env,
      SOD1820_QA_VERIFY_RECEIPTS: "false",
      SOD1820_QA_BROWSER_UPSTREAM: HOSTED_QA_ORIGIN,
      SOD1820_QA_WORKER_UPSTREAM: HOSTED_QA_ORIGIN,
      SOD1820_QA_SUPABASE_ORIGIN: HOSTED_QA_ORIGIN,
      SOD1820_QA_PUBLISHABLE_KEY: "sb_publishable_test_only",
    },
    fetchImpl: async (url, request) => {
      assert.ok(url.startsWith(HOSTED_QA_ORIGIN + "/"));
      assert.equal(request.redirect, "error");
      if (request.method === "POST") {
        assert.equal(url, HOSTED_QA_ORIGIN + "/rest/v1/rpc/ingest_event");
        writes.push(JSON.parse(request.body));
        return new Response(null, { status: 204 });
      }
      return new Response("{}");
    },
  });
  assert.equal(writes.length, 1);
  assert.equal(writes[0].p_session_id, result.pageViewSession);
  assert.equal(writes[0].p_props.measurement.page_path, "/number/533");
  assert.equal(writes[0].p_props.page_views_version, 6);
});

test("the pinned artifact signs in and reloads through QA without forwarding unrelated requests", { timeout: 90000 }, async () => {
  const { createAuthServer } = await import("./helpers/authContractHarness.mjs");
  const { verifyHostedQaLogin } = await import("../scripts/qa-hosted-routing-2029.mjs");
  const auth = createAuthServer();
  const email = "hosted-fixture@example.invalid", password = "fixture-only-no-secret";
  const user = auth.newUser(email, true, password);
  await verifyHostedQaLogin({
    env: {
      ...process.env,
      SOD1820_QA_BROWSER_UPSTREAM: HOSTED_QA_ORIGIN,
      SOD1820_QA_WORKER_UPSTREAM: HOSTED_QA_ORIGIN,
      SOD1820_QA_SUPABASE_ORIGIN: HOSTED_QA_ORIGIN,
      SOD1820_QA_PUBLISHABLE_KEY: "sb_publishable_test_only",
      SOD1820_QA_USER_ID: user.id, SOD1820_QA_EMAIL: email, SOD1820_QA_PASSWORD: password,
    },
    fetchImpl: async (url, request) => {
      assert.equal(new URL(url).origin, HOSTED_QA_ORIGIN);
      assert.equal(request.redirect, "error");
      assert.ok(new URL(url).pathname.startsWith("/auth/v1/"));
      return auth.handle(new Request(url, request));
    },
  });
});
