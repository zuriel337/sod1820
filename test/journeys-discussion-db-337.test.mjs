import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { localPgBin, startLocalPg } from "./helpers/els-matrix-reading-durable-jobs-local-pg.mjs";

// The journey discussion proposal on top of 14a, in a REAL throwaway PostgreSQL. Nothing touches the project database.
// As root initdb refuses, so: unshare -U --map-user=1000 --map-group=1000 node --test test/journeys-discussion-db-337.test.mjs
const at = (p) => new URL("../" + p, import.meta.url);
const bin = localPgBin();
const DIR = "supabase/proposed/journeys-14a-337-discussion/";
const ANNA = "11111111-1111-4111-8111-111111111111";

function packet() {
  const sql = readFileSync(at("supabase/proposed/journeys-14a-337/01-journeys.sql"), "utf8");
  const t = readFileSync(at("test/journeys-14a-db-337.test.mjs"), "utf8");
  const users = JSON.parse(/const \[ANNA, BEN, BOSS\] = (\[[^\]]*\]);/.exec(t)[1]);
  const fixture = /const FIXTURE = `([\s\S]*?)`;\n/.exec(t)[1].replace(/\$\{(ANNA|BEN|BOSS)\}/g, (_, k) => users[["ANNA", "BEN", "BOSS"].indexOf(k)]);
  const names = JSON.parse(/const MIGRATIONS = (\[[^\]]*\])/.exec(t)[1]);
  // 14a calls the station gate: load it first, over the source tables the gate test gives it (same text, read from there).
  const g = readFileSync(at("test/journeys-station-gate-on-14a-337.test.mjs"), "utf8");
  const sources = /const SOURCES = `([\s\S]*?)`;\n/.exec(g)[1];
  const gate = readFileSync(at("supabase/proposed/journeys-14a-337-station-gate/01-station-gate.sql"), "utf8");
  return { sql, fixture, users, sources, gate, migrations: names.map((n) => readFileSync(at(`supabase/migrations/${n}.sql`), "utf8")).join("\n") };
}

// The table as the proposal finds it: the live public policy, letter for letter (read 24.12.2026).
const TABLE = `
create table if not exists public.research_contributions (id serial primary key, author_user_id uuid, status text, target_type text, target_id text, body text);
alter table public.research_contributions enable row level security;
drop policy if exists rc_public_read on public.research_contributions;
create policy rc_public_read on public.research_contributions for select using ((status = 'approved'::text) OR (author_user_id = auth.uid()));
grant select on public.research_contributions to anon, authenticated;
`;

test("a hidden journey takes its discussion out of public view; nothing is deleted; other targets unchanged; rollback restores", { skip: bin ? false : "no local PostgreSQL" }, async () => {
  const { sql, fixture, migrations, users, sources, gate } = packet();
  const [anna, ben] = users;
  const pg = startLocalPg(bin);
  try {
    const db = await pg.connect();
    await db.query(fixture); await db.query(migrations); await db.query(sources); await db.query(gate); await db.query(sql); await db.query(TABLE);
    await db.query("update public.site_flags set enabled=false where key='lock_journeys'");
    const rpc = async (uid, name, args) => {
      await db.query(`begin; set local role authenticated; set local request.jwt.claim.sub='${uid}'`);
      try {
        const lit = (v) => typeof v === "object" ? `'${JSON.stringify(v).replaceAll("'", "''")}'::jsonb` : `'${String(v).replaceAll("'", "''")}'`;
        const r = await db.query(`select public.fn_research_path_${name}_v1(${Object.entries(args).map(([k, v]) => `p_${k} => ${lit(v)}`).join(", ")})`);
        await db.query("commit"); return JSON.parse(r[0][0]);
      } catch (e) { await db.query("rollback"); throw e; }
    };
    const read = async (uid) => {
      await db.query(`begin; set local role ${uid ? "authenticated" : "anon"}; set local request.jwt.claim.sub='${uid || ""}'`);
      const rows = await db.query("select body from public.research_contributions order by id");
      await db.query("commit"); return rows.map((r) => r[0]);
    };
    const steps = [358, 1237, 776].map((n) => ({ entity_type: "number", entity_ref: String(n), label_key: `מספר ${n}`, href: `/number/${n}`, station_key: `n-${n}` }));
    const path_id = (await rpc(anna, "append", { steps, identity_metadata: { root_type: "number", root_ref: "358", root_label: "מספר 358" } })).path_id;
    const { slug } = await rpc(anna, "publish", { path_id, revision_no: 1, title: "דרך המשיח" });
    assert.ok(slug, JSON.stringify(await rpc(anna, "publish", { path_id, revision_no: 1, title: "דרך המשיח" })));
    await db.query(`insert into public.research_contributions (author_user_id, status, target_type, target_id, body) values
      ('${ben}', 'approved', 'journey', '${slug}', 'על המסע'), ('${ben}', 'approved', 'journey', '${slug}#n-358', 'על התחנה'),
      ('${ben}', 'approved', 'post', '42', 'על פוסט'), ('${ben}', 'approved', 'journey', '${slug}#gone-1', 'על תחנה שהוסרה'),
      ('${ben}', 'approved', 'journey', 'never-was', 'על מסע שלא היה')`);

    const before = readFileSync(at(DIR + "01-journey-discussion.sql"), "utf8");
    await db.query(before);
    assert.deepEqual(await read(null), ["על המסע", "על התחנה", "על פוסט", "על תחנה שהוסרה"], "public journey: its discussion, removed station included");

    assert.equal((await rpc(anna, "hide", { path_id })).state, "private");
    assert.deepEqual(await read(null), ["על פוסט"], "hidden: the guest reads none of it");
    assert.deepEqual(await read(anna), ["על פוסט"], "nor does another member, the journey's owner included");
    assert.deepEqual(await read(ben), ["על המסע", "על התחנה", "על פוסט", "על תחנה שהוסרה", "על מסע שלא היה"], "the author still reads their own words");
    assert.equal(Number((await db.query("select count(*) from public.research_contributions"))[0][0]), 5, "nothing deleted");

    assert.equal((await rpc(anna, "publish", { path_id, revision_no: 1, title: "שוב" })).slug, slug);
    assert.deepEqual(await read(null), ["על המסע", "על התחנה", "על פוסט", "על תחנה שהוסרה"], "published again: the discussion is back");

    await db.query("update public.site_flags set enabled=true where key='lock_journeys'");
    assert.deepEqual(await read(null), ["על פוסט"], "journeys locked: closed with the public page");
    await db.query("update public.site_flags set enabled=false where key='lock_journeys'");

    await db.query(readFileSync(at(DIR + "01-rollback.sql"), "utf8"));
    const policy = (await db.query("select pg_get_expr(polqual, polrelid) from pg_policy where polname='rc_public_read'"))[0][0];
    assert.equal(policy, "((status = 'approved'::text) OR (author_user_id = auth.uid()))", "rollback: the live text again");
    assert.equal((await db.query("select to_regprocedure('public.fn_journey_discussion_open_v1(text)')"))[0][0], null);
  } finally { pg.stop(); }
});
