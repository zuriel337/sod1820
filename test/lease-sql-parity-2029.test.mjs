// The proposed SQL (docs/reviews/enforcement-acceptance-337-20261204/proposed-sql/) is a transcription of scripts/lib/leaseLogWrite2029.mjs. This test pins that they say the same thing, so that
// neither can drift alone: every status, every refusal code, every judgement state, the actors, the limits, the grants, the rollback list. It does NOT execute SQL; the SQL is executed by
// local-test/run-local.sh (a throwaway local Postgres: negative tests, replicated production triggers, real parallel races with an unlocked control, rollback).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { AGENT_ACTORS, FREEZE_KEY, JUDGEMENTS, LIMITS, REFUSALS, WRITE_KINDS } from "../scripts/lib/leaseLogWrite2029.mjs";

const dir = new URL("../docs/reviews/enforcement-acceptance-337-20261204/proposed-sql/", import.meta.url), rd = f => readFileSync(new URL(f, dir), "utf8");
const sql = rd("02-functions.sql"), role = rd("01-role.sql"), neg = rd("99-negative-tests.sql"), rollback = rd("03-rollback.sql"), remote = rd("04-remote-verifier.sql");

test("1 every status of the JS contract is in the SQL, and the SQL writes no other status", () => {
  for (const st of Object.values(WRITE_KINDS)) assert.ok(sql.includes(`'${st}'`), st);
  const written = [...sql.matchAll(/^\s*'((?:BEFORE|IN_PROGRESS|AFTER)[A-Z_; ]*)'\s*,\s*(?:p_task_key|w\.task_key)/gm)].map(m => m[1]).sort();
  assert.deepEqual(written, Object.values(WRITE_KINDS).sort(), "the inserted statuses are exactly the four");
  assert.equal(/ZURIEL_APPROVAL_RECORDED'\s*,\s*(?:p_task_key|w\.task_key)/.test(sql), false);
});
test("2 every refusal code the JS names is raised by the SQL (KIND_NOT_ALLOWED is structural: no function exists for another kind, and no identity/proof/generation parameter exists) and the negative tests cover them", () => {
  const stateCodes = new Set(JUDGEMENTS);
  for (const code of REFUSALS.filter(c => c !== "KIND_NOT_ALLOWED")) {
    assert.ok(new RegExp(`raise exception '${code}:`).test(sql) || (stateCodes.has(code) && sql.includes(`'state', '${code}'`)), `SQL raises or returns ${code}`);
    assert.ok(neg.includes(`'${code}'`) || /98-default/.test(code), `negative tests expect ${code}`);
  }
  for (const state of JUDGEMENTS) assert.ok(sql.includes(`'${state}'`), `judgement ${state}`);
  assert.equal(/\bp_status\b|\bp_from_actor\b|\bp_to_actor\b|\bp_actor\b|\bp_session\b|\bp_proof\b|\bp_activity\b|\bp_generation\b/.test(sql), false, "status, actor, session, proof, activity and generation are never parameters");
  assert.match(neg, /no identity, proof, activity or generation argument on any entry point/);
});
test("3 actors, freeze key, limits and identity source match; the narrow role has no table privilege and exactly five executable entry points", () => {
  assert.deepEqual(AGENT_ACTORS, ["CLAUDE", "GPT"]); assert.ok(sql.includes("actor not in ('CLAUDE', 'GPT')")); assert.ok(sql.includes(FREEZE_KEY));
  assert.ok(sql.includes(String(LIMITS.maxPaths)) && sql.includes(String(LIMITS.maxWhat)));
  assert.match(sql, /request\.jwt\.claims/); assert.match(sql, /closure_actor/); assert.match(sql, /closure_session/); assert.match(sql, /current_setting\('role', true\)/);
  assert.match(role, /revoke all on all tables in schema public from closure_gate_writer/); assert.equal(/grant (select|insert|update|delete)/i.test(role), false);
  const granted = [...sql.matchAll(/grant execute on function ([\s\S]*?) to closure_gate_writer/g)].flatMap(m => m[1].match(/public\.closure_\w+/g)).sort();
  assert.deepEqual(granted, ["public.closure_assert_holder", "public.closure_claim_scope", "public.closure_release_scope", "public.closure_renew_scope", "public.closure_takeover_scope"]);
  assert.match(sql, /revoke all on function %s from (public|anon|authenticated|service_role)/);
});
test("4 every function pins its search_path, every writer takes the one advisory lock first, time follows lock order, and the server (not the caller) decides lapse and generation", () => {
  const fns = sql.split(/\ncreate or replace function /).slice(1);
  assert.ok(fns.length >= 15);
  for (const f of fns) assert.match(f, /set search_path = pg_catalog, pg_temp/, f.slice(0, 60));
  for (const name of ["closure_claim_scope", "closure_renew_scope", "closure_release_scope", "closure_takeover_scope"]) { const body = fns.find(f => f.startsWith(`public.${name}(`)); assert.ok(body.indexOf("closure_lock()") > 0 && body.indexOf("closure_lock()") < body.indexOf("insert into public.work_log"), `${name} locks before it inserts`); assert.match(body, /clock_timestamp\(\)/, `${name} stamps time after the lock`); }
  assert.match(fns.find(f => f.startsWith("public.closure_takeover_scope(")), /closure_remote_head\(v_b\)/, "takeover asks the server's own verifier");
  assert.equal(/p_lapsed boolean|p_proof/.test(sql), false);
});
test("5 the rollback drops every function the proposal creates and the role, and the remote verifier refuses by default and only reads", () => {
  const created = [...(sql + remote).matchAll(/create or replace function public\.(closure_\w+)\(/g)].map(m => m[1]);
  for (const name of new Set(created)) assert.ok(new RegExp(`drop function if exists public\\.${name}\\(`).test(rollback), `rollback drops ${name}`);
  assert.match(rollback, /drop role if exists closure_gate_writer/); assert.match(rollback, /like 'closure\\_%'/, "and verifies that nothing is left");
  assert.match(sql, /REMOTE_UNVERIFIABLE: no remote verifier is installed/);
  assert.equal(/\binsert\b|\bupdate\b|\bdelete\b|\bPOST\b|\bPUT\b/i.test(remote.replace(/--.*$/gm, "")), false, "the verifier only reads");
  assert.ok(remote.includes("api.github.com")); assert.equal(/ghp_|github_pat_|Bearer [A-Za-z0-9]{20,}/.test(remote), false, "no secret in the file");
  assert.match(remote, /exception when others then\s+if sqlerrm like 'REMOTE_UNVERIFIABLE%' then raise; end if;\s+raise exception 'REMOTE_UNVERIFIABLE/, "any failure is 'cannot tell'");
});
test("6 the local runner exists, touches no remote system, replicates the production triggers, races against an unlocked control, and removes what it creates", () => {
  const sh = rd("local-test/run-local.sh"), stub = rd("local-test/stub-schema.sql");
  assert.ok(existsSync(new URL("local-test/stub-schema.sql", dir))); assert.match(sh, /listen_addresses=''/); assert.match(sh, /trap cleanup EXIT/); assert.equal(/supabase|https?:\/\//i.test(sh), false, "no remote endpoint");
  for (const t of ["trg_work_log_dispatch_00_gpt_event", "trg_work_log_dispatch_event", "trg_work_log_dispatch_prepare", "trg_work_log_zz_gpt_delivery_stop_v17"]) assert.ok(stub.includes(t), `replicated trigger ${t}`);
  assert.match(sh, /race_naive_/); assert.match(sh, /race_locked_/); assert.match(sh, /renew vs takeover/); assert.match(sh, /03-rollback\.sql/); assert.match(sh, /98-default-verifier\.sql/);
});
