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

// `faults` injects one failure at a time; `memory` is an in-memory thread that honours order and limit.
function load(path, { faults = {}, memory = [{ id: 1, content: "שאלה שמורה", data: { reply: "תשובה שמורה" } }], apiKey = "synthetic" } = {}) {
  const calls = [];
  let authReads = 0;
  const saved = [], prompts = [];
  const fetchImpl = async (input, init = {}) => {
    const url = new URL(String(input));
    const token = String(new Headers(init.headers).get("Authorization") || "").replace("Bearer ", "");
    calls.push(url.pathname);
    if (url.pathname === "/auth/v1/user" && faults.secondAuthRead && ++authReads > 1) return new Response("{}", { status: 503 });
    const reply = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
    if (url.pathname === "/auth/v1/user") return token.startsWith("t-") ? reply({ id: token === "t-admin" ? "11111111-1111-4111-8111-111111111111" : "22222222-2222-4222-8222-222222222222" }) : reply({}, 401);
    if (url.pathname === "/rest/v1/users") return reply([{ role: url.search.includes("11111111") ? "admin" : "user" }]);
    if (url.pathname === "/rest/v1/agent_user_memory" && init.method === "POST") {
      if (faults.save) return reply({}, 503);
      saved.push(JSON.parse(init.body));
      return reply({}, 201);
    }
    if (url.pathname === "/rest/v1/agent_user_memory") {
      if (faults.historyRead) return reply({}, 503);
      if (faults.historyRows) return reply(faults.historyRows);
      const rows = [...memory].sort((a, b) => a.id - b.id);
      if (url.searchParams.get("order").startsWith("created_at.desc")) rows.reverse();
      return reply(rows.slice(0, Number(url.searchParams.get("limit"))));
    }
    if (url.pathname === "/rest/v1/rpc/op_trace_begin_v1") return reply({});
    if (url.pathname === "/rest/v1/rpc/fn_capability_execution_gate_v1") return reply({ allowed: true });
    if (url.hostname === "api.anthropic.com") {
      prompts.push(JSON.parse(init.body).messages[0].content);
      return reply({ content: [{ type: "text", text: "תשובה חדשה" }], usage: { input_tokens: 1, output_tokens: 1 } });
    }
    return reply(null, 500);
  };
  let fn;
  const env = { SUPABASE_URL: "https://fixture.invalid", SUPABASE_SERVICE_ROLE_KEY: SERVICE, SUPABASE_ANON_KEY: ANON, ANTHROPIC_API_KEY: apiKey };
  const source = readFileSync(new URL(path, import.meta.url), "utf8");
  runInNewContext(stripTypeScriptTypes(source.replace(/^import .*;\n/gm, "")), {
    Deno: { env: { get: (k) => env[k] }, serve: (f) => { fn = f; } },
    createMaterialGate: (o) => createMaterialGate({ ...o, fetchImpl }), conversationalLimit,
    createRazielInterview: (o) => createRazielInterview({ ...o, fetchImpl }),
    fetch: fetchImpl, Request, Response, Headers, URL, AbortController, crypto: webcrypto, setTimeout, clearTimeout,
  });
  const call = async (body, token) => {
    calls.length = 0;
    authReads = 0;
    const response = await fn(new Request("https://fixture.invalid/number-researcher", { method: "POST", headers: token ? { Authorization: `Bearer ${token}` } : {}, body: JSON.stringify(body) }));
    return { status: response.status, body: await response.json(), calls: [...calls] };
  };
  return Object.assign(call, { saved, prompts });
}
const thread = (n) => Array.from({ length: n }, (_, i) => ({ id: i + 1, content: `שאלה ${i + 1}`, data: { reply: `תשובה ${i + 1}`, context_snapshot: { turn: i + 1 } } }));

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

// The three gaps of the independent review (journal 9a81bc20).
for (const [name, path] of Object.entries(SOURCES)) {
  test(`${name}: identity comes from the single verified read`, async () => {
    const call = load(path, { faults: { secondAuthRead: true } });
    assert.equal((await call(BODIES.history, "t-admin")).body.history.length, 2);
    const chat = await call(BODIES.chat, "t-admin");
    assert.equal(chat.calls.filter((p) => p === "/auth/v1/user").length, 1);
    assert.equal(chat.body.persisted, true);
    assert.equal(call.saved[0].user_ref, "11111111-1111-4111-8111-111111111111");
  });
  test(`${name}: history is the latest exchanges`, async () => {
    const call = load(path, { memory: thread(41) });
    const history = await call(BODIES.history, "t-admin");
    assert.equal(history.body.snapshot.turn, 41);
    assert.equal(history.body.history.at(-1).text, "תשובה 41");
    await call(BODIES.chat, "t-admin");
    assert.match(call.prompts[0], /שאלה 38[\s\S]*תשובה 41/);
    assert.doesNotMatch(call.prompts[0], /שאלה 9\n/);
  });
  test(`${name}: a failed history read is reported, and no model call is made`, async () => {
    const call = load(path, { faults: { historyRead: true } });
    for (const body of [BODIES.history, { ...BODIES.chat, history: [{ role: "user", text: "מהלקוח" }] }]) {
      const r = await call(body, "t-admin");
      assert.equal(r.status, 503);
      assert.equal(r.body.error, "history_unavailable");
      assert.equal(r.body.history, undefined);
    }
    assert.equal(call.prompts.length, 0);
    assert.equal(call.saved.length, 0);
    const empty = await load(path, { memory: [] })(BODIES.history, "t-admin");
    assert.equal(empty.status, 200);
    assert.deepEqual(empty.body.history, []);
  });
  test(`${name}: a damaged history row is a failed read, never a half thread`, async () => {
    for (const historyRows of [[null], [{ content: "x", data: {} }, null], ["x"], [[]]]) {
      const call = load(path, { faults: { historyRows } });
      for (const body of [BODIES.history, BODIES.chat]) assert.equal((await call(body, "t-admin")).status, 503, JSON.stringify(historyRows));
      assert.equal(call.prompts.length, 0);
    }
  });
  test(`${name}: persisted reports what the database confirmed`, async () => {
    const failed = await load(path, { faults: { save: true } })(BODIES.chat, "t-admin");
    assert.equal(failed.body.answer, "תשובה חדשה");
    assert.equal(failed.body.persisted, false);
    assert.equal((await load(path)(BODIES.chat, "t-admin")).body.persisted, true);
  });
  test(`${name}: a missing provider key does not replace the access refusal`, async () => {
    const r = await load(path, { apiKey: "" })(BODIES.chat, "");
    assert.equal(r.status, 401);
  });
}
