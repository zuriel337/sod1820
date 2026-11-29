import assert from "node:assert/strict";
import test from "node:test";
import { HOSTED_QA_ORIGIN, hostedQaPreflightRequest } from "../scripts/qa-hosted-target-2029.mjs";

const targets = { browser: HOSTED_QA_ORIGIN, worker: HOSTED_QA_ORIGIN, server: HOSTED_QA_ORIGIN };
const anon = "sb_publishable_synthetic-test";

for (const surface of Object.keys(targets)) {
  test(`refuses a production destination for ${surface} before network access`, () => {
    let sent = 0;
    const check = target => hostedQaPreflightRequest({
      targets: { ...targets, [surface]: target }, anon, fetchImpl: () => { sent++; },
    });
    assert.throws(() => check("https://linswmnnkjxvweumprav.supabase.co"), new RegExp("qa_destination_rejected:" + surface));
    assert.throws(() => check(undefined), /qa_destination_rejected/);
    assert.throws(() => check(HOSTED_QA_ORIGIN + "/"), /qa_destination_rejected/);
    assert.equal(sent, 0);
  });
}

test("only a GET to the pinned Auth settings endpoint can leave preflight", async () => {
  const sent = [];
  const request = hostedQaPreflightRequest({
    targets, anon,
    fetchImpl: async (url, options) => { sent.push([url, options.method, options.redirect]); return { ok: true }; },
  });
  await assert.rejects(request("/rest/v1/rpc/ingest_event"), /qa_preflight_path_rejected/);
  await assert.rejects(request("//linswmnnkjxvweumprav.supabase.co"), /qa_preflight_path_rejected/);
  assert.deepEqual(sent, []);
  assert.equal(await request("/auth/v1/settings"), true);
  assert.deepEqual(sent, [[HOSTED_QA_ORIGIN + "/auth/v1/settings", "GET", "error"]]);
});

test("rejects admin credentials and anon credentials issued for production", () => {
  const jwt = (ref, role) => "eyJ." + Buffer.from(JSON.stringify({ ref, role })).toString("base64url") + ".test";
  assert.throws(() => hostedQaPreflightRequest({ targets, anon: "sb_secret_X" }), /qa_public_key_rejected/);
  assert.throws(() => hostedQaPreflightRequest({ targets, anon: jwt("linswmnnkjxvweumprav", "anon") }), /qa_public_key_rejected/);
  assert.throws(() => hostedQaPreflightRequest({ targets, anon: jwt("znxijmnxtwsiqojperhj", "service_role") }), /qa_public_key_rejected/);
});

test("hosted accounts deny unrelated identities, destinations, and duplicate messages", async () => {
  const { createHostedQaAccountRouting } = await import("../scripts/qa-hosted-target-2029.mjs");
  const account = { id: "00000000-0000-4000-8000-000000000001", email: "qa@example.invalid", password: "fixture-only" };
  const peerId = "00000000-0000-4000-8000-000000000002";
  const marker = "QA337-" + "0".repeat(32);
  const requests = [];
  const router = createHostedQaAccountRouting({ targets, anon, account, exercise: { peerId, marker, notes: true },
    fetchImpl: async (url, request) => {
      requests.push([url, request.method, request.redirect]);
      if (url.includes("/auth/v1/token?")) return Response.json({ user: { id: account.id }, access_token: "issued-test-token" });
      return Response.json({ ok: true, id: peerId });
    },
  });
  const call = (path, { method = "POST", data = {}, search = "", authorization = "Bearer issued-test-token" } = {}) =>
    router.handle({ path, search, method, authorization, body: JSON.stringify(data) });
  const inbox = "/rest/v1/rpc/dm_inbox";
  await assert.rejects(router.seedEmptyConversation(), /qa_conversation_seed_refused/);
  assert.equal((await call(inbox)).status, 405);
  assert.equal(requests.length, 0);
  assert.equal((await call("/auth/v1/token", { search: "?grant_type=password", data: account })).status, 200);
  assert.equal((await call(inbox, { authorization: "Bearer unrelated-token" })).status, 405);
  assert.equal((await call("/rest/v1/users", { method: "GET", search: "?select=id,role&id=eq." + peerId })).status, 405);
  assert.equal((await call("/rest/v1/users", { method: "PATCH", search: "?id=eq." + account.id, data: { role: "admin" } })).status, 405);
  assert.equal((await call("/rest/v1/rpc/ingest_event")).status, 405);
  const send = data => call("/rest/v1/rpc/dm_send", { data });
  assert.equal((await send({ p_to: account.id, p_body: marker })).status, 405);
  assert.equal((await send({ p_to: peerId, p_body: "unreviewed body" })).status, 405);
  const allowed = { p_to: peerId, p_body: marker };
  const responses = await Promise.all([send(allowed), send(allowed)]);
  assert.deepEqual(responses.map(response => response.status).sort(), [200, 405]);
  assert.deepEqual(requests, [
    [HOSTED_QA_ORIGIN + "/auth/v1/token?grant_type=password", "POST", "error"],
    [HOSTED_QA_ORIGIN + "/rest/v1/rpc/dm_send", "POST", "error"],
  ]);
});
