// The proposed SQL (docs/reviews/enforcement-acceptance-337-20261204/proposed-sql/) is a transcription of scripts/lib/leaseLogWrite2029.mjs. This test pins that they say the same thing, so that
// neither can drift alone: every status, every refusal code, the actor list and the limits. It does NOT execute SQL; the SQL is executed by local-test/run-local.sh (a throwaway local Postgres).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { AGENT_ACTORS, FREEZE_KEY, LIMITS, REFUSALS, WRITE_KINDS } from "../scripts/lib/leaseLogWrite2029.mjs";

const dir = new URL("../docs/reviews/enforcement-acceptance-337-20261204/proposed-sql/", import.meta.url);
const sql = readFileSync(new URL("02-functions.sql", dir), "utf8"), role = readFileSync(new URL("01-role.sql", dir), "utf8"), neg = readFileSync(new URL("99-negative-tests.sql", dir), "utf8");

test("1 every status of the JS contract is in the SQL, and the SQL writes no other status", () => {
  for (const st of Object.values(WRITE_KINDS)) assert.ok(sql.includes(`'${st}'`), st);
  const written = [...sql.matchAll(/^\s*'((?:BEFORE|IN_PROGRESS|AFTER)[A-Z_; ]*)'\s*,\s*p_task_key/gm)].map(m => m[1]).sort();
  assert.deepEqual(written, Object.values(WRITE_KINDS).sort(), "the inserted statuses are exactly the four");
  assert.equal(/ZURIEL_APPROVAL_RECORDED'\s*,\s*p_task_key/.test(sql), false);
});
test("2 every refusal code the JS names is raised by the SQL (KIND_NOT_ALLOWED is structural: no function exists for another kind) and the negative tests cover them", () => {
  for (const code of REFUSALS.filter(c => c !== "KIND_NOT_ALLOWED")) { assert.ok(new RegExp(`raise exception '${code}:`).test(sql), `SQL raises ${code}`); assert.ok(neg.includes(`'${code}'`), `negative tests expect ${code}`); }
  assert.equal(/\bp_status\b|\bp_from_actor\b|\bp_to_actor\b/.test(sql), false, "status, from_actor and to_actor are never parameters");
});
test("3 actors, freeze key and limits match; the narrow role has no table privilege and only four executable entry points", () => {
  assert.deepEqual(AGENT_ACTORS, ["CLAUDE", "GPT"]); assert.ok(sql.includes("p_actor not in ('CLAUDE', 'GPT')")); assert.ok(sql.includes(FREEZE_KEY));
  assert.ok(sql.includes(`> ${LIMITS.maxPaths}`) && sql.includes(`> ${LIMITS.maxWhat}`) || sql.includes(`${LIMITS.maxWhat}`)); assert.ok(sql.includes(String(LIMITS.maxPaths)));
  assert.match(role, /revoke all on all tables in schema public from closure_gate_writer/); assert.equal(/grant (select|insert|update|delete)/i.test(role), false);
  assert.equal([...sql.matchAll(/grant execute on function ([\s\S]*?) to closure_gate_writer/g)].flatMap(m => m[1].match(/public\.closure_\w+/g)).length, 4);
  assert.ok(/security definer set search_path = pg_catalog, public/.test(sql));
  assert.ok(/pg_advisory_xact_lock/.test(sql), "claims and takeovers are serialized");
});
test("4 the local runner exists, is read-only for every remote system, and removes what it creates", () => {
  const sh = readFileSync(new URL("local-test/run-local.sh", dir), "utf8");
  assert.ok(existsSync(new URL("local-test/stub-schema.sql", dir))); assert.match(sh, /listen_addresses=''/); assert.match(sh, /trap cleanup EXIT/); assert.equal(/supabase|https?:\/\//i.test(sh), false, "no remote endpoint");
});
