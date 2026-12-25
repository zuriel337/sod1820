// The public worker admits the trends window (336 hours, traffic_intelligence_law v16 item 3) and still no window the reader does not have.
import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { buildPublicReadingWorker } from "../public-reading-deploy/transport.js";
async function ask(body) {
  const listeners = {}, calls = []; let pending;
  vm.runInNewContext(buildPublicReadingWorker("a".repeat(40), { anonKey: "synthetic" }), { self: { location: { origin: "https://sod1820.co.il" }, skipWaiting() {},
    clients: { claim: () => Promise.resolve(), get: async () => ({ type: "window", url: "https://sod1820.co.il/" }) }, addEventListener: (n, f) => { listeners[n] = f; } },
    URL, Response, Request, Headers, AbortSignal, Set, Map, JSON, fetch: async (...a) => { calls.push(a); return new Response("{}", { status: 200 }); } });
  const request = new Request("https://linswmnnkjxvweumprav.supabase.co/rest/v1/rpc/research_pulse_2029", { method: "POST", headers: { apikey: "synthetic", "Content-Type": "application/json" }, body: JSON.stringify(body) });
  Object.defineProperty(request, "destination", { value: "" });
  listeners.fetch({ request, clientId: "w", respondWith(v) { pending = v; } });
  return [(await pending).status, calls.length];
}
test("the four windows of the reader pass, and nothing else", async () => {
  for (const p_hours of [24, 168, 336, 720]) assert.deepEqual(await ask({ p_hours }), [200, 1], String(p_hours));
  for (const body of [{ p_hours: 48 }, { p_hours: "336" }, { p_hours: 336, x: 1 }, {}]) assert.equal((await ask(body))[1], 0, JSON.stringify(body));
});
