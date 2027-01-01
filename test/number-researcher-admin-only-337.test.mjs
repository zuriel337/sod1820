// number-researcher is admin-only (ZURIEL, 1.1.2027). Runs the branch source and the deploy candidate (deployed v15 + gate only).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { runInNewContext } from "node:vm";
import { webcrypto } from "node:crypto";
import { createMaterialGate, conversationalLimit } from "../supabase/functions/_shared/materialGate.js";
import { createRazielInterview } from "../supabase/functions/_shared/razielInterview.js";

const ANON = "anon-key", SERVICE = "service-key";
const SOURCES = {
  branch: "../supabase/functions/number-researcher/index.ts",
  candidate: "../docs/reviews/number-researcher-admin-337-20270101/candidate-v15-admin.index.ts",
};
const BODIES = { chat: { values: [26], message: "x", visitor_id: "v1", role: "admin" }, history: { op: "history" }, interview: { op: "interview", action: "load" } };

function load(path) {
  const calls = [];
  const fetchImpl = async (input, init = {}) => {
    const url = new URL(String(input));
    const token = String(new Headers(init.headers).get("Authorization") || "").replace("Bearer ", "");
    calls.push(url.pathname);
    const reply = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
    if (url.pathname === "/auth/v1/user") return token.startsWith("t-") ? reply({ id: token === "t-admin" ? "11111111-1111-4111-8111-111111111111" : "22222222-2222-4222-8222-222222222222" }) : reply({}, 401);
    if (url.pathname === "/rest/v1/users") return reply([{ role: url.search.includes("11111111") ? "admin" : "user" }]);
    if (url.pathname === "/rest/v1/agent_user_memory") return reply([{ content: "שאלה שמורה", data: { reply: "תשובה שמורה" } }]);
    return reply(null, 500);
  };
  let fn;
  const env = { SUPABASE_URL: "https://fixture.invalid", SUPABASE_SERVICE_ROLE_KEY: SERVICE, SUPABASE_ANON_KEY: ANON, ANTHROPIC_API_KEY: "synthetic" };
  const source = readFileSync(new URL(path, import.meta.url), "utf8");
  runInNewContext(stripTypeScriptTypes(source.replace(/^import .*;\n/gm, "")), {
    Deno: { env: { get: (k) => env[k] }, serve: (f) => { fn = f; } },
    createMaterialGate: (o) => createMaterialGate({ ...o, fetchImpl }), conversationalLimit,
    createRazielInterview: (o) => createRazielInterview({ ...o, fetchImpl }),
    fetch: fetchImpl, Request, Response, Headers, URL, AbortController, crypto: webcrypto, setTimeout, clearTimeout,
  });
  return async (body, token) => {
    calls.length = 0;
    const response = await fn(new Request("https://fixture.invalid/number-researcher", { method: "POST", headers: token ? { Authorization: `Bearer ${token}` } : {}, body: JSON.stringify(body) }));
    return { status: response.status, body: await response.json(), calls: [...calls] };
  };
}

for (const [name, path] of Object.entries(SOURCES)) {
  test(`${name}: guest and registered user are refused before any memory, context or provider call`, async () => {
    const call = load(path);
    for (const [who, token, status] of [["no bearer", "", 401], ["anon key", ANON, 401], ["service key", SERVICE, 401], ["forged", "forged", 401], ["registered", "t-user", 403]]) {
      for (const [op, body] of Object.entries(BODIES)) {
        const r = await call(body, token);
        assert.equal(r.status, status, `${who} ${op}`);
        assert.equal(r.body.answer, null);
        assert.equal(r.body.history, undefined);
        assert.deepEqual(r.calls.filter((p) => p !== "/auth/v1/user" && p !== "/rest/v1/users"), [], `${who} ${op}`);
      }
    }
  });
  test(`${name}: the admin still reads the preserved history`, async () => {
    const r = await load(path)(BODIES.history, "t-admin");
    assert.equal(r.status, 200);
    assert.equal(r.body.history.length, 2);
  });
}
