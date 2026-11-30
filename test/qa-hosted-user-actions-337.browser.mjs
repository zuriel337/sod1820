import assert from "node:assert/strict";
import test from "node:test";
import { createAuthServer } from "./helpers/authContractHarness.mjs";
import { HOSTED_QA_ORIGIN, QA_COMMUNITY_THREAD } from "../scripts/qa-hosted-target-2029.mjs";
import { verifyHostedQaUserActions } from "../scripts/qa-hosted-routing-2029.mjs";

test("the hosted runner confines and proves reply visibility and research isolation", { timeout: 120000 }, async () => {
  const auth = createAuthServer();
  const password = "fixture-only-no-secret";
  const memberEmail = "qa-user-actions@example.invalid";
  const peerEmail = "qa-user-actions-peer@example.invalid";
  const member = auth.newUser(memberEmail, true, password);
  const peer = auth.newUser(peerEmail, true, password);
  const replyId = "33700000-0000-4000-8000-000000000002";
  const root = { id: QA_COMMUNITY_THREAD, parent_id: null, origin: "community_2029",
    body: "QA 337", author_name: "QA", created_at: "2026-11-04T07:30:00Z", reactions: {} };
  let reply;
  const saved = [];
  const reports = [];
  const researchState = user => ({ revision: user.id === member.id ? saved.length : 0,
    saved: user.id === member.id ? saved : [], cart: [], pinned: [], history: [], collections: [], journeys: [], context: null });
  await verifyHostedQaUserActions({
    env: {
      ...process.env,
      SOD1820_QA_BROWSER_UPSTREAM: HOSTED_QA_ORIGIN,
      SOD1820_QA_WORKER_UPSTREAM: HOSTED_QA_ORIGIN,
      SOD1820_QA_SUPABASE_ORIGIN: HOSTED_QA_ORIGIN,
      SOD1820_QA_PUBLISHABLE_KEY: "sb_publishable_test_only",
      SOD1820_QA_USER_ID: member.id, SOD1820_QA_EMAIL: memberEmail, SOD1820_QA_PASSWORD: password,
      SOD1820_QA_PEER_USER_ID: peer.id, SOD1820_QA_PEER_EMAIL: peerEmail, SOD1820_QA_PEER_PASSWORD: password,
    },
    report: line => reports.push(line),
    fetchImpl: async (url, request) => {
      const { origin, pathname } = new URL(url);
      assert.equal(origin, HOSTED_QA_ORIGIN);
      assert.equal(request.redirect, "error");
      if (pathname.startsWith("/auth/")) return auth.handle(new Request(url, request));
      const authResult = await auth.handle(new Request(origin + "/auth/v1/user", { headers: request.headers }));
      assert.equal(authResult.status, 200, "only authenticated fixture accounts may reach REST");
      const user = await authResult.json();
      const body = request.body && JSON.parse(request.body);
      switch (pathname) {
        case "/rest/v1/users": return Response.json([{ id: user.id, role: "user" }]);
        case "/rest/v1/rpc/community_message_context":
          assert.ok(body.p_id === QA_COMMUNITY_THREAD || body.p_id === replyId);
          return Response.json(body.p_id === replyId && reply ? [root, reply] : [root]);
        case "/rest/v1/rpc/add_contribution":
          assert.equal(user.id, member.id);
          assert.equal(body.p_parent_id, QA_COMMUNITY_THREAD);
          assert.equal(body.p_target_type, "home");
          assert.equal(body.p_target_id, "community");
          assert.equal(reply, undefined);
          reply = { ...root, id: replyId, parent_id: QA_COMMUNITY_THREAD, body: body.p_body };
          return Response.json(replyId);
        case "/rest/v1/rpc/research_state_snapshot_v1":
          assert.equal(body.p_expected_user_id, user.id);
          return Response.json(researchState(user));
        case "/rest/v1/rpc/research_state_apply_ops_v1":
          assert.equal(user.id, member.id);
          assert.equal(body.p_expected_user_id, member.id);
          assert.equal(body.p_expected_revision, 0);
          assert.deepEqual(body.p_ops.map(op => op.kind), ["item_upsert", "history_add"]);
          assert.equal(body.p_ops[0].bucket, "library");
          const researchNumber = String(10_000_000_000 + Number.parseInt(reply.body.slice(6, 14), 16));
          assert.equal(body.p_ops[0].entity.link, "/number/" + researchNumber);
          assert.equal(String(body.p_ops[0].entity.ref), researchNumber);
          saved.push(body.p_ops[0].entity);
          return Response.json({ ok: true, replayed: false, applied: 2, applied_revision: 1,
            batch_id: body.p_batch_id, snapshot: researchState(user) });
        default: throw new Error("unexpected QA request: " + pathname);
      }
    },
  });
  assert.equal(saved.length, 1);
  assert.equal(reports.length, 2);
  assert.match(reports[1], /UI click, server receipt/);
});
