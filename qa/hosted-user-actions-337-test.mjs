import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";
const sql = await readFile(new URL("./hosted-user-actions-337.sql", import.meta.url), "utf8");
const db = new PGlite();
const writer = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", peer = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
try {
  await db.exec(`
create role anon nologin;
create role authenticated nologin;
create schema auth;
create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
grant usage on schema auth to authenticated;
insert into auth.users values ('${writer}'), ('${peer}');
  `);
  await assert.rejects(db.exec(sql), /expected the existing hosted QA fixture/);
  await db.exec(`
rollback;
create table public.user_notes (user_id uuid);
create function public.qa_337_page_view_receipt(uuid,uuid) returns int language sql as $$select 0$$;
create function public.qa_337_page_view_receipt(uuid,uuid,text) returns int language sql as $$select 0$$;
  `);
  await db.exec(`
create table public.users(id uuid primary key, display_name text, username text);
insert into public.users values ('${writer}', 'Synthetic writer', 'writer'), ('${peer}', 'Synthetic peer', 'peer');
  `);
  await db.exec(sql);
  await db.exec("set role authenticated");
  await db.query("select set_config('request.jwt.claim.sub',$1,false)", [writer]);
  const ops = [{ kind:"item_upsert", op_id:"337-save", bucket:"library", entity:{ type:"number", id:"533", title:"QA 337" } }];
  const batch = "12345678-1234-4234-8234-123456789abc";
  const args = [writer,JSON.stringify(ops),batch];
  const apply = "select public.research_state_apply_ops_v1($1::uuid,$2::jsonb,0,$3::uuid) as state";
  const snapshot = "select public.research_state_snapshot_v1($1::uuid) as state";
  assert.equal((await db.query(apply,args)).rows[0].state.replayed,false);
  assert.equal((await db.query(apply,args)).rows[0].state.replayed,true);
  assert.equal((await db.query(snapshot,[writer])).rows[0].state.saved[0].id,"533");
  await db.query("select set_config('request.jwt.claim.sub',$1,false)",[peer]);
  assert.deepEqual((await db.query(snapshot,[peer])).rows[0].state.saved,[]);
  await assert.rejects(db.query(snapshot,[writer]), /RESEARCH_PRINCIPAL_MISMATCH/);
  assert.equal((await db.query("select * from research_items")).rows.length,0);
  await db.exec("set role anon");
  await assert.rejects(db.query(snapshot,[writer]), /permission denied/);
  await db.exec("reset role");
  await assert.rejects(db.exec(sql), /already partly or fully installed/);
  await db.exec("rollback");
  assert.equal((await db.query("select * from research_items")).rows.length,1);
  const root = "33700000-0000-4000-8000-000000000001";
  const marker = "QA337-0123456789abcdef0123456789abcdef";
  const reply = "select public.add_contribution('תגובה','community_2029',$1,'home','community',p_parent_id => $2::uuid) as id";
  await db.exec("set role authenticated");
  await db.query("select set_config('request.jwt.claim.sub',$1,false)", [writer]);
  await assert.rejects(db.query(reply,["ordinary post",root]), /qa_community_reply_refused/);
  await assert.rejects(db.query(reply,[marker,peer]), /qa_community_reply_refused/);
  const id = (await db.query(reply,[marker,root])).rows[0].id;
  await assert.rejects(db.query(reply,[marker,root]), /qa_337_community_run_marker/);
  await assert.rejects(db.query("select * from research_contributions"), /permission denied/);
  await db.query("select set_config('request.jwt.claim.sub',$1,false)", [peer]);
  const thread = (await db.query("select id, parent_id, body from community_message_context($1::uuid)",[id])).rows;
  assert.deepEqual(thread.map(row => [row.id,row.parent_id]), [[root,null],[id,root]]);
  assert.equal(thread.at(-1).body, marker);
  const page = (await db.query("select id,body from community_replies_page($1::uuid,0,10)",[root])).rows;
  assert.deepEqual(page, [{ id,body:marker }]);
  assert.equal(Number((await db.query("select reply_count from community_feed_page_v2()")).rows[0].reply_count),1);
  await db.exec("set role anon");
  await assert.rejects(db.query(reply,[marker,root]), /permission denied/);
  await db.exec("reset role");
  assert.equal((await db.query("select count(*)::int as total from contribution_events where ref=$1",[id])).rows[0].total,1);
  console.log("PASS one QA transaction: research save/replay/isolation and two-account Community reply; wrong-target and duplicate writes rejected");
} catch (error) {
  console.error(error.message, error.where ?? "");
  process.exitCode = 1;
} finally {
  await db.close();
}
