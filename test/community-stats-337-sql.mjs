// PGLITE_MODULE=/absolute/path/to/@electric-sql/pglite/dist/index.js node test/community-stats-337-sql.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { communityLifetime, communityBaseline as base } from "../src/lib/community/communityStats2029.js";

const { PGlite } = await import(process.env.PGLITE_MODULE ? pathToFileURL(process.env.PGLITE_MODULE).href : "@electric-sql/pglite");
const db = new PGlite();
const read = path => readFileSync(new URL("../supabase/proposed/" + path, import.meta.url), "utf8");
const fixture = name => read("community-account-trust-20261206/fixtures/" + name + ".sql");
const sql = read("community-stats-337/PROPOSAL.sql");
const scalar = async (query, args = []) => Object.values((await db.query(query, args)).rows[0])[0];
const publish = (parent = null, type = "home", origin = "community_2029") =>
  scalar("select public.add_contribution('תגובה',$1,'example',$2,'community',$3)", [origin,type,parent]);
const change = (id, fields) => db.query("update research_contributions set " + fields + " where id=$1", [id]);
const snapshot = () => scalar("select public.discovery_center_stats_v1()");
async function check(n) {
  const stats = await snapshot();
  assert.equal(stats.replies, 53);
  assert.deepEqual(stats.community_publications, {
    version:1, source:base.source, after:base.countedAt, first_publications:n,
  });
  assert.equal(communityLifetime(stats), 134856 + n);
}
try {
  await assert.rejects(db.exec(sql), /isolated fixture required/);
  await db.exec("begin; create temp table community_337_fixture(x int); set local test.community_337='isolated-fixture';");
  await db.exec(fixture("shape").replace("create extension if not exists pgcrypto;", ""));
  await db.exec(fixture("originals").split("CREATE OR REPLACE FUNCTION public.community_edit_message")[0]);
  await db.exec(`
    set local test.uid='aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa';
    insert into public.users(id,role) values (auth.uid(),'admin');
    create function public.discovery_center_stats_v1() returns jsonb language sql stable security definer
      set search_path to 'public' as $$ select jsonb_build_object('generated_at', now(), 'replies', 53) $$;
  `);
  const root = await publish();
  await change(root, "created_at='" + base.countedAt + "'::timestamptz + interval '1 microsecond'");
  const boundary = await publish();
  await change(boundary, "created_at='" + base.countedAt + "'");
  const later = await publish();
  await change(later, "status='pending'");
  const archive = await publish(null, "home", "openweb");
  const imported = await scalar(`insert into research_contributions(origin,intent,status,body)
    values('community_2029','תגובה','approved','import') returning id`);
  await db.query(`insert into contribution_events(kind,source,ref,metadata)
    values ('contribution_posted','community_2029',$1,'{"intent":"תגובה","auto":false}'),
           ('contribution_posted','openweb',$1,'{"intent":"תגובה","auto":true}')`, [imported]);
  await db.exec(sql);
  await check(1);
  await change(imported, "status='approved'");
  await db.exec("select public._community_337_mark(null)");
  await check(1);
  await change(later, "status='approved'");
  await check(2);
  const reply = await publish(root);
  await check(3);
  await publish(archive);
  await publish(null, "post");
  await check(5);
  await db.query(`insert into contribution_events(kind,source,ref,metadata)
    select kind,source,ref,metadata - 'community_first_public_v1' from contribution_events where ref=$1`, [reply]);
  await change(reply, "body='edit', author_user_id=null, author_contributor_id=gen_random_uuid()");
  await change(root, "thread_hidden_at=now()");
  await publish(reply);
  await check(5);
  await change(root, "thread_hidden_at=null");
  await check(6);
  await change(reply, "deleted_at=now()");
  await check(6);
  await change(reply, "deleted_at=null, parent_id=null");
  await db.query("delete from research_contributions where id=$1",[later]);
  await db.exec("update contribution_events set user_id=null; select public._community_337_mark(null)");
  await check(6);
  await db.exec("savepoint failure");
  await publish();
  await check(7);
  await db.exec("rollback to savepoint failure");
  for (const role of ["anon","authenticated"]) {
    assert.equal(await scalar("select has_function_privilege($1,'public._community_337_mark(uuid)','execute')",[role]), false);
    await db.exec("set local role " + role);
    await db.exec("set local test.uid='" + (role === "anon" ? "" : "aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa") + "'");
    assert.equal(await scalar("select public.community_can_moderate_guests()"), role === "authenticated");
    await check(6);
    await db.exec("reset role");
  }
  await db.exec("rollback");
  assert.equal(await scalar("select to_regclass('public.contribution_events')"), null);
  console.log("PASS • isolated publication receipts, moderation, replay, identity, D1 roles and rollback");
} finally {
  await db.close();
}
