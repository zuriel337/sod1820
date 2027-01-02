// The protected preview's Service Worker decides which server functions a browser may reach. The Raziel quality run
// was stopped by it: the candidate slot was not on the list, and a plain Vite build has no worker to show that.
import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { buildPublicReadingWorker } from "../public-reading-deploy/transport.js";
import { RAZIEL_CANDIDATE_FUNCTION } from "../src/lib/research/razielPreviewServer.js";

const api = "https://linswmnnkjxvweumprav.supabase.co";
const uid = "11111111-2222-4333-8444-555555555555";
const token = [{ alg: "HS256", typ: "JWT" }, { sub: uid, exp: 4102444800, role: "authenticated" }].map((part) => Buffer.from(JSON.stringify(part)).toString("base64url")).join(".") + ".sig";

async function post(workerSource, name, role = "admin") {
  let listener, reply;
  const sent = [];
  const context = { Request, Response, URL, Set, Map, JSON, atob, Date, Math, Number, Array, Object, String, Boolean, encodeURIComponent, AbortController, AbortSignal,
    fetch: async (input) => {
      const url = String(input?.url || input);
      sent.push(url);
      if (url.includes("/auth/v1/user")) return Response.json({ id: uid });
      if (url.includes("/rest/v1/users")) return Response.json([{ id: uid, role }]);
      return Response.json({});
    },
    self: { location: { origin: "https://preview.invalid" }, addEventListener: (event, handler) => { if (event === "fetch") listener = handler; } } };
  vm.runInNewContext(workerSource, context);
  listener({ request: new Request(`${api}/functions/v1/${name}`, { method: "POST", headers: { apikey: "anon", authorization: `Bearer ${token}`, "content-type": "application/json" }, body: JSON.stringify({ persona: "raziel" }) }), respondWith(value) { reply = value; } });
  const response = await reply;
  return { status: response.status, reached: sent.some((url) => url.endsWith(`/functions/v1/${name}`)) };
}

const sha = "a".repeat(40);
const preview = buildPublicReadingWorker(sha, { anonKey: "anon", reviewFunctions: [RAZIEL_CANDIDATE_FUNCTION] });
const ordinary = buildPublicReadingWorker(sha, { anonKey: "anon" });

test("the Raziel preview worker lets a verified admin reach the candidate slot", async () => {
  assert.deepEqual(await post(preview, RAZIEL_CANDIDATE_FUNCTION), { status: 200, reached: true });
  assert.deepEqual(await post(preview, "ai-analyze"), { status: 200, reached: true });
});

test("the candidate slot stays closed to anyone who is not an admin, and to every other build", async () => {
  assert.deepEqual(await post(preview, RAZIEL_CANDIDATE_FUNCTION, "user"), { status: 403, reached: false });
  assert.deepEqual(await post(ordinary, RAZIEL_CANDIDATE_FUNCTION), { status: 403, reached: false });
  assert.deepEqual(await post(preview, "claude-raziel"), { status: 403, reached: false });
});

test("only plain function names can be added to a review build", () => {
  assert.throws(() => buildPublicReadingWorker(sha, { reviewFunctions: ["a/../b"] }), /invalid_review_function/);
});
