import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { localPgBin, startLocalPg } from "./helpers/els-matrix-reading-durable-jobs-local-pg.mjs";

// supabase/proposed/journeys-14a-337-station-gate (PROPOSAL, not applied) against a REAL throwaway PostgreSQL.
// Nothing here touches the project database. Minimal stand-ins of the four source tables, with their live column names and types.
// Skipped when no local PostgreSQL exists. As root initdb refuses, so:
//   unshare -U --map-user=1000 --map-group=1000 node --test test/journeys-station-gate-db-337.test.mjs
const file = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8");
const APPLY = file("supabase/proposed/journeys-14a-337-station-gate/01-station-gate.sql");
const ROLLBACK = file("supabase/proposed/journeys-14a-337-station-gate/01-rollback.sql");
const bin = localPgBin();

const FIXTURE = `
create role anon; create role authenticated; create role service_role bypassrls;
create table public.site_flags (key text primary key, enabled boolean not null);
create table public.els_records (slug text, title text, visibility text, status text, self_published boolean);
create table public.contributors (slug text, display_name text, active boolean, locked boolean, building boolean, merged_into text, dossier_settings jsonb);
create table public.gematria_methods (method_key text, version integer, active boolean, deterministic boolean);
-- Stand-in for the registry's executor: the standard value of a few letters, enough to tell right from wrong.
create function public.fn_method_value(p_method_key text, p_phrase text) returns bigint language sql immutable as $$
  select case when p_method_key in ('רגיל','סגור') then (select sum(case c when 'מ' then 40 when 'ש' then 300 when 'י' then 10 when 'ח' then 8 else 0 end)
    from regexp_split_to_table(p_phrase, '') c) end $$;
insert into public.els_records values ('open', 'צופן פתוח', 'public', 'published', false), ('own', 'צופן של בעליו', 'public', 'draft', true), ('hidden', 'נסתר', 'public', 'hidden', false), ('mine', 'פרטי', 'private', 'published', false);
insert into public.contributors values
  ('yes', 'חוקרת מסכימה', true, false, false, null, '{"visibility":"public","journey_mentions":"on"}'),
  ('page-only', 'דף בלבד', true, false, false, null, '{"visibility":"public"}'),
  ('unset', 'בלי נראות', true, false, false, null, '{"journey_mentions":"on"}'),
  ('merged', 'מוזג', true, false, false, 'yes', '{"visibility":"public","journey_mentions":"on"}');
insert into public.gematria_methods values ('רגיל', 1, true, true), ('סגור', 1, false, true);
`;

const st = (t, ref, sel) => ({ entity_type: t, entity_ref: ref, station_key: `k-${t}-${ref}`, ...(sel && { selection: sel }) });
const lit = (v) => `'${JSON.stringify(v).replace(/'/g, "''")}'::jsonb`;

async function lab(run) {
  const pg = startLocalPg(bin);
  try {
    const db = await pg.connect();
    await db.query(FIXTURE); await db.query(APPLY);
    const one = async (s) => (await db.query(`select public.fn_research_path_station_gate_one_v1(${lit(s)})`))[0][0];
    await run({ db, one });
  } finally { pg.stop(); }
}
const it = (name, run) => test(name, { skip: !bin }, () => lab(run));

it("closed by default: cipher and person wait for the gate; plain and method stations are checked as always", async ({ db, one }) => {
  await db.query("insert into public.site_flags values ('lock_journeys_station_gate', true)");   // locked row: still closed
  assert.equal(await one(st("cipher", "open")), "pending_gate");
  assert.equal(await one(st("person", "yes")), "pending_gate");
  assert.equal(await one(st("number", "358")), null);
  assert.equal(await one(st("phrase", "משיח", { expression: "משיח", method: "רגיל", resultValue: 358 })), null);
  assert.equal((await db.query(`select public.fn_research_path_station_gate_v1(${lit([st("number", "1"), st("cipher", "open")])})`))[0][0], "pending_gate:1");
});

it("open gate: only a public cipher and a public researcher who opted in", async ({ db, one }) => {
  await db.query("insert into public.site_flags values ('lock_journeys_station_gate', false)");
  assert.equal(await one(st("cipher", "open")), null);
  assert.equal(await one(st("cipher", "own")), null, "shown by its owner = public");
  assert.equal(await one(st("cipher", "hidden")), "cipher_not_public");
  assert.equal(await one(st("cipher", "mine")), "cipher_not_public");
  assert.equal(await one(st("cipher", "nobody")), "cipher_not_public");
  assert.equal(await one(st("person", "yes")), null);
  assert.equal(await one(st("person", "page-only")), "person_no_consent", "a public page alone is not consent");
  assert.equal(await one(st("person", "unset")), "person_not_public", "visibility must be exactly public");
  assert.equal(await one(st("person", "merged")), "person_not_public");
});

it("method: registry key, version and recomputed result; an unknown key is refused", async ({ one }) => {
  const sel = (o) => ({ expression: "משיח", method: "רגיל", resultValue: 358, ...o });
  assert.equal(await one(st("method", "רגיל", { expression: "משיח", resultValue: 358, methodVersion: 1 })), null);
  assert.equal(await one(st("phrase", "משיח", sel({ resultValue: 359 }))), "method_mismatch");
  assert.equal(await one(st("phrase", "משיח", sel({ methodVersion: 2 }))), "method_version");
  assert.equal(await one(st("phrase", "משיח", sel({ method: "סגור" }))), "method_inactive");
  assert.equal(await one(st("method", "ahavat:sieve:prefixed", { expression: "בראשית", resultValue: 7 })), "method_unknown");
  assert.equal(await one(st("phrase", "משיח", { method: "רגיל", resultValue: 358 })), "method_input_missing");
  assert.equal(await one(st("phrase", "משיח", { expression: "משיח", method: "רגיל" })), null, "a method named as a lens: key only");
  assert.equal(await one(st("phrase", "משיח", { expression: "משיח", method: "מומצא" })), "method_unknown");
});

it("public read: a station whose source closed is withdrawn in place; rollback leaves nothing", async ({ db }) => {
  await db.query("insert into public.site_flags values ('lock_journeys_station_gate', false)");
  const steps = [st("number", "1"), { ...st("cipher", "open"), label_key: "תווית ישנה" }, st("person", "page-only"), { ...st("person", "yes"), label_key: "שם שנשמר" }];
  const out = JSON.parse((await db.query(`select public.fn_research_path_public_gate_steps_v1(${lit(steps)})`))[0][0]);
  assert.deepEqual(out.map((s) => s.entity_type), ["number", "cipher", "withdrawn", "person"]);
  assert.deepEqual([out[1].label_key, out[3].label_key], ["צופן פתוח", "חוקרת מסכימה"], "named by the source now, not by the stored label");
  assert.deepEqual(Object.keys(out[2]).sort(), ["entity_type", "station_key", "step_index"], "only its place, nothing of its content");
  const grants = await db.query(`select has_function_privilege('anon', 'public.fn_research_path_station_gate_v1(jsonb)', 'execute')`);
  assert.equal(grants[0][0], "f", "not callable by guests directly");
  await db.query(ROLLBACK);
  assert.equal((await db.query("select count(*) from pg_proc where proname like 'fn_research_path_%gate%'"))[0][0], "0");
});
