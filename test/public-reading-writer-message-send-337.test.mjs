// ZURIEL 337 (6.12.2026, work_log abf16a54): sending a private message from a writer page returned "לא התקבל אישור שליחה"
// while the inbox path worked. Cause: the public-reading worker denied every non-safe same-origin request that is not
// /api/contributor-self, so the POST to /api/contributor-interactions never left the browser (no server log, no direct_messages row).
// The inbox path is /rest/v1/rpc/dm_send, which the worker already forwards. These tests drive the REAL worker source.
import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { buildPublicReadingWorker } from "../public-reading-deploy/transport.js";

const SITE = "https://sod1820.co.il";
const BEARER = "Bearer " + "a".repeat(40) + "." + "b".repeat(20) + "." + "c".repeat(20);
function worker() {
  let listener; const forwarded = [];
  const context = { Request, Response, URL, Set, Map, JSON, atob,
    fetch: async (input, options) => { const req = input instanceof Request ? input : new Request(input, options); forwarded.push(req);
      return new Response(JSON.stringify({ state: "sent" }), { status: 200, headers: { "content-type": "application/json" } }); },
    self: { location: { origin: SITE }, addEventListener: (type, fn) => { if (type === "fetch") listener = fn; } } };
  vm.runInNewContext(buildPublicReadingWorker("a".repeat(40), { anonKey: "" }), context);
  return { forwarded, async request(path, { method = "POST", headers = {}, body = { slug: "x", action: "message", body: "שלום" } } = {}) {
    let response; const request = new Request(SITE + path, { method, headers: { "Content-Type": "application/json", ...headers }, ...(method === "GET" ? {} : { body: JSON.stringify(body) }) });
    listener({ request, respondWith(p) { response = p; } });
    return response ? await response : null; } };
}

test("a signed-in member's message POST to a writer page reaches the server with the caller's own token", async () => {
  const w = worker();
  const r = await w.request("/api/contributor-interactions", { headers: { Authorization: BEARER, Origin: SITE } });
  assert.equal(r.status, 200);
  assert.equal(w.forwarded.length, 1);
  assert.equal(w.forwarded[0].method, "POST");
  assert.equal(w.forwarded[0].headers.get("Authorization"), BEARER);
  assert.equal(w.forwarded[0].cache, "no-store");
  assert.equal(w.forwarded[0].redirect, "error");
});
test("no token, a malformed token, or another method never leaves the browser", async () => {
  const w = worker();
  assert.equal((await w.request("/api/contributor-interactions")).status, 403);
  assert.equal((await w.request("/api/contributor-interactions", { headers: { Authorization: "Bearer short" } })).status, 403);
  assert.equal((await w.request("/api/contributor-interactions", { method: "PUT", headers: { Authorization: BEARER } })).status, 403);
  assert.equal((await w.request("/api/contributor-interactions", { method: "DELETE", headers: { Authorization: BEARER } })).status, 403);
  assert.equal(w.forwarded.length, 0);
});
test("only that one path is opened: other same-origin API writes stay denied", async () => {
  const w = worker();
  for (const path of ["/api/contributor-curation", "/api/contributor-public-overview", "/api/anything-else", "/api/contributor-interactions/extra"])
    assert.equal((await w.request(path, { headers: { Authorization: BEARER } })).status, 403, path);
  assert.equal(w.forwarded.length, 0);
});
test("the capability GET keeps passing through unchanged", async () => {
  const w = worker();
  const r = await w.request("/api/contributor-interactions?slug=x", { method: "GET", headers: { Authorization: BEARER } });
  assert.equal(r.status, 200); assert.equal(w.forwarded.length, 1);
});

// The whole chain on real code: the worker lets the POST out, the real handler resolves the recipient on the server and
// writes once through dm_send under the caller's own token. Clients are stubs; nothing leaves the process.
import { contributorInteractionsHandler } from "../api/contributor-interactions.js";
test("worker + real handler: one POST = one dm_send to the server-resolved recipient, and the member sees 'sent'", async () => {
  const writer = "33333333-3333-4333-8333-333333333333", sender = "11111111-1111-4111-8111-111111111111";
  const identity = { id: "c1", slug: "openweb-u-r6fetxik", code: 1, display_name: "אמילי", user_id: writer, public_visibility: null, locked: false, building: false };
  const publicClient = () => ({ from: () => ({ select: () => ({ eq: () => ({ eq: () => ({ maybeSingle: async () => ({ data: identity, error: null }) }) }) }) }) });
  const sends = [];
  const authenticatedClient = () => ({ auth: { getUser: async () => ({ data: { user: { id: sender } }, error: null }) },
    rpc: async (name, params) => { sends.push({ name, params }); return { data: { ok: true, id: "m1" }, error: null }; } });
  const handler = contributorInteractionsHandler({ publicClient, authenticatedClient });
  let listener;
  const context = { Request, Response, URL, Set, Map, JSON, atob, self: { location: { origin: SITE }, addEventListener: (t, fn) => { if (t === "fetch") listener = fn; } },
    fetch: async (input) => { const req = input; const body = await req.json(); let out = { code: 0, body: null };
      const res = { setHeader() {}, status(c) { out.code = c; return this; }, json(v) { out.body = v; return this; } };
      await handler({ method: req.method, headers: { host: new URL(SITE).host, origin: req.headers.get("origin"), authorization: req.headers.get("authorization") }, body, query: {} }, res);
      return new Response(JSON.stringify(out.body), { status: out.code }); } };
  vm.runInNewContext(buildPublicReadingWorker("a".repeat(40), { anonKey: "" }), context);
  let response;
  listener({ request: new Request(SITE + "/api/contributor-interactions", { method: "POST", headers: { "Content-Type": "application/json", Origin: SITE, Authorization: BEARER },
    body: JSON.stringify({ slug: identity.slug, action: "message", body: "שלום אמילי" }) }), respondWith(p) { response = p; } });
  const r = await response; const value = await r.json();
  assert.equal(r.status, 200); assert.deepEqual(value, { state: "sent" });
  assert.deepEqual(sends, [{ name: "dm_send", params: { p_to: writer, p_body: "שלום אמילי" } }], "exactly one write, to the server-resolved recipient");
});
