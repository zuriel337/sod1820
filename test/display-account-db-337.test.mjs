// supabase/proposed/display-account-337 (NOT applied) against a REAL throwaway PostgreSQL. Nothing here touches the project database.
// Skipped when no local PostgreSQL exists. As root initdb refuses, so: unshare -U --map-user=1000 --map-group=1000 node --test test/display-account-db-337.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { localPgBin, startLocalPg } from "./helpers/els-matrix-reading-durable-jobs-local-pg.mjs";

const bin = localPgBin(), file = name => readFileSync(new URL(`../supabase/proposed/display-account-337/${name}`, import.meta.url), "utf8");
const [ANNA, BEN] = ["11111111-1111-4111-8111-111111111111", "22222222-2222-4222-8222-222222222222"];
// The live shape of the table (read 28.12.2026): owner-only read, no direct write for a member.
const BEFORE = `
do $$ begin create role anon; exception when duplicate_object then null; end $$; do $$ begin create role authenticated; exception when duplicate_object then null; end $$;
do $$ begin create role service_role bypassrls; exception when duplicate_object then null; end $$;
create schema auth; grant usage on schema auth, public to anon, authenticated, service_role;
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
create table public.profiles (user_id uuid primary key, credits int not null default 0, hidden_widgets jsonb);
alter table public.profiles enable row level security; create policy profiles_owner_read on public.profiles for select using (auth.uid() = user_id);
grant select on public.profiles to authenticated; insert into public.profiles (user_id, credits) values ('${ANNA}', 7);`;

test("the display choices: own row only, merged, bounded, and the way back leaves nothing behind", { skip: !bin }, async () => {
  const pg = startLocalPg(bin);
  try {
    const db = await pg.connect(); await db.query(BEFORE);
    const shape = async () => JSON.stringify(await db.query("select column_name, data_type from information_schema.columns where table_name='profiles' union all select proname::text, 'fn' from pg_proc where pronamespace='public'::regnamespace order by 1"));
    const before = await shape(); await db.query(file("01-apply.sql"));
    const as = (uid, role = "authenticated") => async sql => {
      await db.query(`begin; set local role ${role}; set local request.jwt.claim.sub='${uid}'`);
      try { const rows = await db.query(sql); await db.query("commit"); return rows; } catch (error) { await db.query("rollback"); throw error; }
    };
    const save = value => `select public.set_my_display_v1('${JSON.stringify(value).replaceAll("'", "''")}'::jsonb)`;
    const anna = as(ANNA), ben = as(BEN), json = rows => JSON.parse(rows[0][0]);
    assert.deepEqual(json(await anna(save({ theme: "light", crown: 2 }))), { theme: "light", crown: 2 });
    assert.deepEqual(json(await anna(save({ motion: true, theme: "dark" }))), { theme: "dark", crown: 2, motion: true }, "only what was sent changes");
    assert.deepEqual(json(await ben(save({ text: "large" }))), { text: "large" }, "an account without a row gets one");
    assert.equal((await anna("select user_id, display from public.profiles")).length, 1, "each reads only their own");
    assert.equal(String((await anna("select credits from public.profiles"))[0][0]), "7", "nothing else in the row changes");
    await assert.rejects(anna(`update public.profiles set display='{}'`), /permission denied/);
    await assert.rejects(as("", "anon")(save({ theme: "light" })), /permission denied/);
    await assert.rejects(as("")(save({ theme: "light" })), /DISPLAY_SIGN_IN_REQUIRED/);
    for (const bad of [[1], "x", { theme: { a: 1 } }, { theme: null }, { "Role ": "admin" }, { theme: "x".repeat(30) }, Object.fromEntries(Array.from({ length: 80 }, (_, i) => [`k${String.fromCharCode(97 + i % 26)}${String.fromCharCode(97 + (i / 26 | 0))}`, "xxxxxxxxxx"]))])
      await assert.rejects(anna(save(bad)), /DISPLAY_INVALID/, JSON.stringify(bad).slice(0, 60));
    assert.deepEqual(json(await anna("select display from public.profiles")), { theme: "dark", crown: 2, motion: true });
    await db.query(file("02-rollback.sql")); assert.equal(await shape(), before);
  } finally { pg.stop(); }
});
