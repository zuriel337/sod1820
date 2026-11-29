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

test("the pinned browser initializes an empty QA conversation and verifies the private message and notes", { timeout: 150000 }, async () => {
  const { createAuthServer } = await import("./helpers/authContractHarness.mjs");
  const { verifyHostedQaAccounts } = await import("../scripts/qa-hosted-routing-2029.mjs");
  const auth = createAuthServer();
  const password = "fixture-only-no-secret";
  const member = auth.newUser("qa-member@example.invalid", true, password);
  const peer = auth.newUser("qa-peer@example.invalid", true, password);
  const admin = auth.newUser("qa-admin@example.invalid", true, password);
  const env = { ...process.env, SOD1820_QA_BROWSER_UPSTREAM: HOSTED_QA_ORIGIN,
    SOD1820_QA_WORKER_UPSTREAM: HOSTED_QA_ORIGIN, SOD1820_QA_SUPABASE_ORIGIN: HOSTED_QA_ORIGIN,
    SOD1820_QA_PUBLISHABLE_KEY: "sb_publishable_test_only" };
  for (const [prefix, user] of [["", member], ["PEER_", peer], ["ADMIN_", admin]]) {
    env["SOD1820_QA_" + prefix + "USER_ID"] = user.id;
    env["SOD1820_QA_" + prefix + "EMAIL"] = user.email;
    env["SOD1820_QA_" + prefix + "PASSWORD"] = password;
  }
  const id = "00000000-0000-4000-8000-000000000040";
  const time = "2026-11-29T10:00:00.000Z";
  let seed, sent, note = "", readAt = null;
  const reports = [];
  await verifyHostedQaAccounts({ env, report: line => reports.push(line), fetchImpl: async (raw, request) => {
    const url = new URL(raw);
    assert.equal(url.origin, HOSTED_QA_ORIGIN);
    assert.equal(request.redirect, "error");
    const path = url.pathname;
    if (path.startsWith("/auth/v1/")) return auth.handle(new Request(url, request));
    const actor = JSON.parse(Buffer.from(request.headers.authorization.split(".")[1], "base64url")).sub;
    const body = request.body ? JSON.parse(request.body) : undefined;
    if (path.endsWith("/users")) {
      assert.equal(url.searchParams.get("id"), "eq." + actor);
      return Response.json([{ id: actor, role: actor === admin.id ? "admin" : "user", display_name: "QA" }]);
    }
    if (path.endsWith("/user_notes")) {
      assert.equal(actor, member.id);
      if (request.method === "GET") return Response.json([{ content: note }]);
      assert.equal(body.user_id, member.id);
      note = body.content;
      return Response.json(body);
    }
    if (path.endsWith("/dm_inbox")) return Response.json(!seed ? [] : [{
      counterpart: actor === member.id ? peer.id : member.id, name: "QA conversation", last_body: sent?.body || seed, last_at: time, unread: actor === peer.id && !readAt ? 1 : 0,
    }]);
    if (path.endsWith("/dm_thread")) return Response.json(sent ? [sent] : []);
    if (path.endsWith("/dm_send")) {
      assert.equal(actor, member.id);
      assert.equal(body.p_to, peer.id);
      if (body.p_body.startsWith("QA setup ")) {
        assert.equal(seed, undefined);
        assert.match(body.p_body, /^QA setup QA337-[a-f0-9]{32}$/);
        seed = body.p_body;
        return Response.json({ ok: true, id });
      }
      assert.equal(sent, undefined);
      assert.equal(body.p_body, seed.slice("QA setup ".length));
      sent = { id, from_user: actor, to_user: peer.id, body: body.p_body, created_at: time };
      return Response.json({ ok: true, id });
    }
    if (path.endsWith("/user_notifications")) {
      assert.equal(url.searchParams.get("user_id"), "eq." + actor);
      if (request.method === "PATCH") {
        if (actor === peer.id) readAt = body.read_at;
        return Response.json(actor === peer.id ? [{ id, read_at: readAt }] : []);
      }
      assert.equal(actor, peer.id);
      assert.equal(url.searchParams.get("body"), "eq." + sent?.body);
      return Response.json([{ id, read_at: readAt }]);
    }
    throw new Error("unexpected fixture upstream route");
  } });
  assert.equal(reports.filter(line => line.startsWith("PASS")).length, 6);
  assert.equal(note, "");
  assert.ok(readAt);
});

test("the pinned worker forwards only the bounded reading-flow sample and requires a database receipt", { timeout: 90000 }, async () => {
  const writes = [];
  const result = await verifyHostedQaRouting({
    readingFlow: true,
    env: { ...process.env, SOD1820_QA_BROWSER_UPSTREAM: HOSTED_QA_ORIGIN, SOD1820_QA_WORKER_UPSTREAM: HOSTED_QA_ORIGIN,
      SOD1820_QA_SUPABASE_ORIGIN: HOSTED_QA_ORIGIN, SOD1820_QA_PUBLISHABLE_KEY: "sb_publishable_test_only" },
    fetchImpl: async (url, request) => {
      assert.equal(new URL(url).origin, HOSTED_QA_ORIGIN);
      assert.equal(request.redirect, "error");
      if (request.method === "GET") return Response.json({});
      const payload = JSON.parse(request.body);
      if (url.endsWith("/ingest_event")) {
        writes.push(payload);
        return new Response(null, { status: 204 });
      }
      assert.ok(url.endsWith("/qa_337_page_view_receipt"));
      const counts = { page: 2, content: 2, intent: 2, strip: 2, playback: 1, story: 3, arrival: 1, engagement: 1, unique: 14, total: 14 };
      if (writes.length === 0) return Response.json(Object.fromEntries(Object.keys(counts).map(key => [key, 0])));
      assert.equal(writes.length, 14);
      assert.equal(new Set(writes.map(row => JSON.stringify(row))).size, 14);
      assert.ok(writes.every(row => row.p_session_id === payload.p_session && row.p_props.measurement.visitor_id === payload.p_visitor));
      assert.equal(payload.p_suite, "reading_flow");
      return Response.json(counts);
    },
  });
  assert.deepEqual(result, { persistedReadingFlowEvents: 14 });
});
