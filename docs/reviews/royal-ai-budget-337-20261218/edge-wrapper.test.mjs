// Unit test of the metered wrappers (extracted verbatim from the assembled Edge) with stubbed fetch/RPC. node edge-wrapper.test.mjs <metered.ts>
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const src = readFileSync(process.argv[2], "utf8");
const a = src.indexOf("// ---- service budget"), b = src.indexOf("async function runClaudeUnmetered");
assert(a > 0 && b > a);
const calls = []; let holdAnswer = { allowed: true, day: "2026-12-18", reserve: 3 }, unmetered = async () => ({ text: "x", usage: { input_tokens: 100, output_tokens: 50 } });
const mk = new Function("fetch", "SB_URL", "SB_SVC", "svcHeaders", "SYSTEM2", "GEMINI_MODEL", "crypto", "runClaudeUnmetered", "runGeminiUnmetered",
  src.slice(a, b) + "\nreturn { runClaude, runGemini };");
const fetchStub = async (url, init) => { const name = url.split("/rpc/")[1], body = JSON.parse(init.body); calls.push([name, body]);
  return { ok: true, json: async () => (name === "ai_service_budget_hold_v1" ? holdAnswer : { settled: true }) }; };
const { runClaude, runGemini } = mk(fetchStub, "https://x", "k", () => ({}), "sys", "gemini-2.5-flash", { randomUUID: () => "11111111-1111-1111-1111-111111111111" }, (...x) => unmetered(...x), async () => ({ text: "g", usage: { input_tokens: 10, output_tokens: 5 } }));
let r = await runClaude("claude-haiku-4-5", "hello", 100);
assert.equal(r.text, "x"); assert.deepEqual(calls.map((c) => c[0]), ["ai_service_budget_hold_v1", "ai_service_budget_settle_v1"]);
assert.deepEqual([calls[1][1].p_outcome, calls[1][1].p_in, calls[1][1].p_out], ["ok", 100, 50]); console.log("PASS reserve then settle with real usage");
calls.length = 0; holdAnswer = { allowed: false, error: "service_budget_day" }; let called = false; unmetered = async () => { called = true; return {}; };
r = await runClaude("claude-haiku-4-5", "hello", 100); assert.deepEqual(r, { error: "service_budget_day" }); assert.equal(called, false); assert.equal(calls.length, 1); console.log("PASS denied: no provider call, no settle");
calls.length = 0; holdAnswer = null; r = await runGemini("hi", 50); assert.equal(r.error, "service_budget_unavailable"); console.log("PASS RPC unavailable: fail closed");
calls.length = 0; holdAnswer = { allowed: true, day: "2026-12-18" }; unmetered = async () => { throw new Error("boom"); };
await assert.rejects(() => runClaude("claude-haiku-4-5", "hi", 10)); assert.equal(calls[1][1].p_outcome, "unknown"); console.log("PASS exception: full reservation charged (unknown)");
calls.length = 0; unmetered = async () => ({ error: "anthropic_529" }); r = await runClaude("claude-haiku-4-5", "hi", 10); assert.equal(calls[1][1].p_outcome, "not_billed"); console.log("PASS provider HTTP error: released (not_billed)");
calls.length = 0; unmetered = async () => ({ error: "refusal" }); await runClaude("claude-haiku-4-5", "hi", 10); assert.equal(calls[1][1].p_outcome, "unknown"); console.log("PASS refusal without usage: charged at reserve");
