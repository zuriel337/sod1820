import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { localPgBin, startLocalPg } from "./helpers/els-matrix-reading-durable-jobs-local-pg.mjs";

// The station-gate addendum ON TOP OF the 14a packet, end to end, in a REAL throwaway PostgreSQL. Nothing touches the project database.
// The 14a packet is the release manager's (#1803); it is not copied here. Point JOURNEYS_14A_ROOT at a checkout that has it
// (or run after it is merged into this tree). The packet's own fixture and migrations are used, and its file must match the
// hash the edits were written against. Skipped when the packet or a local PostgreSQL is missing. As root initdb refuses, so:
//   JOURNEYS_14A_ROOT=<checkout> unshare -U --map-user=1000 --map-group=1000 node --test test/journeys-station-gate-on-14a-337.test.mjs
const here = (p) => new URL("../" + p, import.meta.url);
const root = process.env.JOURNEYS_14A_ROOT ? `${process.env.JOURNEYS_14A_ROOT.replace(/\/$/, "")}/` : null;
const at = (p) => (root ? `${root}${p}` : here(p));
const BASE = "supabase/proposed/journeys-14a-337/01-journeys.sql", BASE_TEST = "test/journeys-14a-db-337.test.mjs";
const bin = localPgBin();
const EDITS = JSON.parse(readFileSync(here("supabase/proposed/journeys-14a-337-station-gate/02-edits-to-01-journeys.json"), "utf8"));
const sha = (p) => createHash("sha256").update(readFileSync(p)).digest("hex");
// Another version of the packet (an older one on main, or a newer head of #1803) is not this one: the edits must be rewritten.
const present = existsSync(at(BASE)) && existsSync(at(BASE_TEST)) && sha(at(BASE)) === EDITS.base_sha256;
const GATE = readFileSync(here("supabase/proposed/journeys-14a-337-station-gate/01-station-gate.sql"), "utf8");
const ANNA = "11111111-1111-4111-8111-111111111111";

// Source tables the gate reads, with their live column names, only where the packet's fixture has none.
const SOURCES = `
create table if not exists public.els_records (slug text, title text, visibility text, status text, self_published boolean);
create table if not exists public.contributors (slug text, display_name text, active boolean, locked boolean, building boolean, merged_into text, dossier_settings jsonb);
create table if not exists public.gematria_methods (method_key text, version integer, active boolean, deterministic boolean);
create or replace function public.fn_method_value(p_method_key text, p_phrase text) returns bigint language sql immutable as $$
  select case when p_method_key = 'רגיל' then (select sum(case c when 'מ' then 40 when 'ש' then 300 when 'י' then 10 when 'ח' then 8 else 0 end)
    from regexp_split_to_table(p_phrase, '') c) end $$;
insert into public.els_records values ('mashiach-1820', 'משיח טבת עשירי', 'public', 'published', false);
insert into public.contributors values ('dana', 'דנה', true, false, false, null, '{"visibility":"public","journey_mentions":"on"}');
insert into public.gematria_methods values ('רגיל', 1, true, true);
`;

function packet() {
  const base = readFileSync(at(BASE), "utf8");
  assert.equal(createHash("sha256").update(base).digest("hex"), EDITS.base_sha256, "the edits were written against this exact packet");
  let sql = base;
  for (const e of EDITS.edits) { assert.equal(sql.split(e.old).length, 2, e.why); sql = sql.replace(e.old, e.new); }
  const t = readFileSync(at(BASE_TEST), "utf8");
  // The fixture is a template over the packet's own three users; anything else in it would be a change to look at.
  const users = JSON.parse(/const \[ANNA, BEN, BOSS\] = (\[[^\]]*\]);/.exec(t)[1]);
  const fixture = /const FIXTURE = `([\s\S]*?)`;\n/.exec(t)[1].replace(/\$\{(ANNA|BEN|BOSS)\}/g, (_, k) => users[["ANNA", "BEN", "BOSS"].indexOf(k)]);
  assert.ok(!fixture.includes("${"), "no other placeholder in the fixture");
  const names = JSON.parse(/const MIGRATIONS = (\[[^\]]*\])/.exec(t)[1]);
  const migrations = names.map((n) => readFileSync(at(`supabase/migrations/${n}.sql`), "utf8")).join("\n");
  return { sql, fixture, migrations };
}

const lit = (v) => v == null ? "null" : typeof v === "object" ? `'${JSON.stringify(v).replaceAll("'", "''")}'::jsonb` : typeof v === "string" ? `'${v.replaceAll("'", "''")}'` : String(v);
const num = (n) => ({ entity_type: "number", entity_ref: String(n), label_key: `מספר ${n}`, href: `/number/${n}`, station_key: `n-${n}` });

test("station gate on top of 14a: publish waits for the gate, then needs a public source; the public page re-reads it", { skip: !bin ? "no local PostgreSQL" : !present ? "the 14a packet these edits were written against is not here (set JOURNEYS_14A_ROOT)" : false }, async () => {
  const { sql, fixture, migrations } = packet();
  const pg = startLocalPg(bin);
  try {
    const db = await pg.connect();
    await db.query(fixture); await db.query(migrations); await db.query(SOURCES);
    await db.query(GATE);          // first: it depends only on the source tables
    await db.query(sql);           // then the packet with the three edits
    await db.query("update public.site_flags set enabled=false where key='lock_journeys'");
    const as = (uid) => async (name, args = {}) => {
      await db.query(`begin; set local role ${uid ? "authenticated" : "anon"}; set local request.jwt.claim.sub='${uid || ""}'`);
      try {
        const rows = await db.query(`select public.fn_research_path_${name}_v1(${Object.entries(args).map(([k, v]) => `p_${k} => ${lit(v)}`).join(", ")})`);
        await db.query("commit"); return JSON.parse(rows[0][0]);
      } catch (error) { await db.query("rollback"); throw error; }
    };
    const anna = as(ANNA), guest = as(null);
    const steps = [num(358), { entity_type: "cipher", entity_ref: "mashiach-1820", label_key: "תווית שנשמרה", station_key: "c-1" },
      { entity_type: "phrase", entity_ref: "משיח", label_key: "משיח", station_key: "p-1", selection: { expression: "משיח", method: "רגיל", resultValue: 358, methodVersion: 1 } }];
    const path_id = (await anna("append", { steps, identity_metadata: { root_type: "number", root_ref: "358", root_label: "מספר 358" } })).path_id;
    const publish = () => anna("publish", { path_id, revision_no: 1, title: "דרך המשיח" });

    assert.deepEqual(await publish(), { ok: false, error: "pending_gate", station_index: 1 }, "gate closed: the cipher waits");
    await db.query("insert into public.site_flags (key, enabled) values ('lock_journeys_station_gate', false)");
    const done = await publish();
    assert.equal(done.ok, true);
    const page = await guest("public", { slug: done.slug });
    assert.deepEqual(page.stations.map((s) => s.entity_type), ["number", "cipher", "phrase"]);
    assert.equal(page.stations[1].label_key, "משיח טבת עשירי", "named by the source, not by the stored label");

    await db.query("update public.els_records set visibility='private' where slug='mashiach-1820'");
    const later = await guest("public", { slug: done.slug });
    assert.deepEqual(later.stations[1], { step_index: 1, station_key: "c-1", entity_type: "withdrawn" }, "a source that closed leaves at once");
    assert.equal(later.stations[2].entity_type, "phrase");

    // A method whose recomputed value no longer matches is refused at publish.
    const bad = (await anna("append", { steps: [num(1), { ...steps[2], station_key: "p-2", selection: { ...steps[2].selection, resultValue: 359 } }],
      identity_metadata: { root_type: "number", root_ref: "1", root_label: "מספר 1" } })).path_id;
    assert.deepEqual(await anna("publish", { path_id: bad, revision_no: 1, title: "שגוי" }), { ok: false, error: "method_mismatch", station_index: 1 });
  } finally { pg.stop(); }
});
