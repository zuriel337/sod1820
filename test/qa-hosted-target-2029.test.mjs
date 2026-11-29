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
