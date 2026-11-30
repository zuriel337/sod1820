import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";
const sql = await readFile(new URL("./hosted-research-schema.sql", import.meta.url), "utf8");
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
  console.log("PASS hosted research schema: guarded install, exact save, replay, owner isolation, rejects reinstall");
} catch (error) {
  console.error(error.message, error.where ?? "");
  process.exitCode = 1;
} finally {
  await db.close();
}
