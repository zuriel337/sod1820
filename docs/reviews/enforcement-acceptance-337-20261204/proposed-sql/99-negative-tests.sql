-- NEGATIVE AND SAFETY TESTS for 02-functions.sql. Run on a throwaway database or a Supabase branch database with 01-role.sql and 02-functions.sql applied; everything is rolled back.
-- Not run against production. A statement that should be refused must fail with the named code; a statement that should succeed must succeed; the table is not reachable by the narrow role.
\set ON_ERROR_STOP on
begin;
create function pg_temp.expect(p_prefix text, p_sql text) returns void language plpgsql as $$
begin
  begin execute p_sql; exception when others then
    if sqlerrm like p_prefix || '%' then return; end if;
    raise exception 'expected % but got: %', p_prefix, sqlerrm;
  end;
  raise exception 'expected % but the statement succeeded: %', p_prefix, left(p_sql, 90);
end $$;
create function pg_temp.ok(p_sql text) returns void language plpgsql as $$ begin execute p_sql; end $$;
grant execute on function pg_temp.expect(text, text), pg_temp.ok(text) to closure_gate_writer;

-- fixtures written as the table owner: a claim of OLD that is 9 hours silent (log signal), one with a branch, and a recent one of OTHER on another scope
insert into public.work_log (id, topic, what_we_did, status, task_key, from_actor, to_actor, assignment_scope, created_at) values
 ('00000000-0000-0000-0000-0000000000a1', '337 · BEFORE · CLAIM · OLD · g1', E'session: S0\nענף: claude/old-a\nתחום: src/old/', 'BEFORE; CLAIM; IN_PROGRESS', 'OLD', 'GPT', 'ZURIEL', 'src/old/', now() - interval '9 hours'),
 ('00000000-0000-0000-0000-0000000000a2', '337 · BEFORE · CLAIM · LIVE · g1', E'session: S9\nתחום: src/live/', 'BEFORE; CLAIM; IN_PROGRESS', 'LIVE', 'GPT', 'ZURIEL', 'src/live/', now() - interval '10 minutes');

set local role closure_gate_writer;
-- 1 refusals of the shared input checks
select pg_temp.expect('ACTOR_NOT_ALLOWED', $q$ select public.closure_claim_scope('T1','ZURIEL','s',array['scripts/a.mjs'],'b') $q$);
select pg_temp.expect('ACTOR_NOT_ALLOWED', $q$ select public.closure_claim_scope('T1','CODEX','s',array['scripts/a.mjs'],'b') $q$);
select pg_temp.expect('ACTOR_NOT_ALLOWED', $q$ select public.closure_claim_scope('T1',null,'s',array['scripts/a.mjs'],'b') $q$);
select pg_temp.expect('FREEZE_KEY', $q$ select public.closure_claim_scope('CLOSURE_GATE_FREEZE_337_20261201','CLAUDE','s',array['scripts/a.mjs'],'b') $q$);
select pg_temp.expect('BAD_SCOPE', $q$ select public.closure_claim_scope('T1','CLAUDE','s','{}'::text[],'b') $q$);
select pg_temp.expect('BAD_SCOPE', $q$ select public.closure_claim_scope('','CLAUDE','s',array['scripts/a.mjs'],'b') $q$);
select pg_temp.expect('BAD_SCOPE', $q$ select public.closure_claim_scope('T1','CLAUDE','s',array['../etc/passwd'],'b') $q$);
select pg_temp.expect('BAD_SCOPE', $q$ select public.closure_claim_scope('T1','CLAUDE','s',array['/etc/passwd'],'b') $q$);
select pg_temp.expect('BAD_SCOPE', $q$ select public.closure_claim_scope('T1','CLAUDE','s',array['scripts/../../x'],'b') $q$);
select pg_temp.expect('BAD_SCOPE', $q$ select public.closure_claim_scope('T1','CLAUDE','s',(select array_agg('src/f' || i || '.js') from generate_series(1,51) i),'b') $q$);
select pg_temp.expect('APPROVAL_SHAPE', $q$ select public.closure_claim_scope('T1','CLAUDE','s',array['scripts/a.mjs'],'b','h',1,'{}','ZURIEL_APPROVAL_RECORDED') $q$);
select pg_temp.expect('APPROVAL_SHAPE', $q$ select public.closure_claim_scope('T1','CLAUDE','s',array['scripts/a.mjs'],'b','h',1,'{}',E'ציטוט: תעלה\nסוג: מיזוג') $q$);
select pg_temp.expect('APPROVAL_SHAPE', $q$ select public.closure_claim_scope('T1','CLAUDE','s',array['scripts/a.mjs'],'b','h',1,'{}','אישור מפורש של ZURIEL למיזוג') $q$);
select pg_temp.expect('APPROVAL_SHAPE', $q$ select public.closure_claim_scope('T1','CLAUDE','s',array['scripts/a.mjs'],'ZURIEL approved the merge') $q$);
select pg_temp.expect('TOO_LARGE', $q$ select public.closure_claim_scope('T1','CLAUDE','s',array['scripts/a.mjs'],'b','h',1,'{}',repeat('x',2001)) $q$);
-- 2 claim: free scope succeeds; held scope is refused with the holder named; a disjoint scope succeeds; a held directory covers files under it
select pg_temp.ok($q$ select public.closure_claim_scope('T1','CLAUDE','s1',array['scripts/a.mjs'],'claude/t1') $q$);
select pg_temp.expect('SCOPE_HELD', $q$ select public.closure_claim_scope('T2','GPT','s2',array['scripts/a.mjs'],'gpt/t2') $q$);
select pg_temp.ok($q$ select public.closure_claim_scope('T3','GPT','s3',array['docs/elsewhere/'],'gpt/t3') $q$);
select pg_temp.expect('SCOPE_HELD', $q$ select public.closure_claim_scope('T4','GPT','s4',array['src/live/deep/file.js'],'gpt/t4') $q$);
select pg_temp.expect('SCOPE_HELD', $q$ select public.closure_claim_scope('T5','GPT','s5',array['src/'],'gpt/t5') $q$);
-- the same holder claiming again is not blocked by itself (it is a renewal of what it holds)
select pg_temp.ok($q$ select public.closure_claim_scope('T1','CLAUDE','s1',array['scripts/a.mjs'],'claude/t1') $q$);
-- 3 renew / release: only the holder, release only with a final handoff
reset role;
create temp table t1id as select id from public.work_log where task_key = 'T1' order by created_at desc limit 1;
grant select on t1id to closure_gate_writer;
set local role closure_gate_writer;
select pg_temp.expect('NOT_HOLDER', format($q$ select public.closure_renew_scope(%L,'T2','GPT','s2',array['scripts/a.mjs'],'b') $q$, (select id from t1id)));
select pg_temp.expect('NO_PARENT', $q$ select public.closure_renew_scope('00000000-0000-0000-0000-00000000ffff','T1','CLAUDE','s1',array['scripts/a.mjs'],'b') $q$);
select pg_temp.ok(format($q$ select public.closure_renew_scope(%L,'T1','CLAUDE','s1',array['scripts/a.mjs'],'claude/t1') $q$, (select id from t1id)));
select pg_temp.expect('FINAL_HANDOFF_REQUIRED', format($q$ select public.closure_release_scope(%L,'T1','CLAUDE','s1',array['scripts/a.mjs'],'b',false) $q$, (select id from t1id)));
select pg_temp.expect('NOT_HOLDER', format($q$ select public.closure_release_scope(%L,'T2','GPT','s2',array['scripts/a.mjs'],'b',true) $q$, (select id from t1id)));
select pg_temp.ok(format($q$ select public.closure_release_scope(%L,'T1','CLAUDE','s1',array['scripts/a.mjs'],'claude/t1',true) $q$, (select id from t1id)));
select pg_temp.ok($q$ select public.closure_claim_scope('T2','GPT','s2',array['scripts/a.mjs'],'gpt/t2') $q$);   -- a released scope is free
-- 4 takeover: of a live claim, of one whose silence is not proven, of one proven lapsed; not of my own; not past another live holder
select pg_temp.expect('NOT_LAPSED', $q$ select public.closure_takeover_scope('00000000-0000-0000-0000-0000000000a2','N1','CLAUDE','sn',array['src/live/'],'b','{}') $q$);
select pg_temp.expect('NOT_LAPSED', $q$ select public.closure_takeover_scope('00000000-0000-0000-0000-0000000000a1','N1','CLAUDE','sn',array['src/old/'],'b','{}') $q$);                       -- names claude/old-a, unverified
select pg_temp.expect('NOT_HOLDER', $q$ select public.closure_takeover_scope('00000000-0000-0000-0000-0000000000a1','OLD','GPT','s0',array['src/old/'],'b','{"verified_branches":["claude/old-a"]}') $q$);
select pg_temp.expect('NO_PARENT', $q$ select public.closure_takeover_scope('00000000-0000-0000-0000-00000000ffff','N1','CLAUDE','sn',array['src/old/'],'b','{}') $q$);
select pg_temp.expect('SCOPE_HELD', $q$ select public.closure_takeover_scope('00000000-0000-0000-0000-0000000000a1','N1','CLAUDE','sn',array['src/old/','src/live/'],'b','{"verified_branches":["claude/old-a"]}') $q$);
select pg_temp.ok($q$ select public.closure_takeover_scope('00000000-0000-0000-0000-0000000000a1','N1','CLAUDE','sn',array['src/old/'],'claude/old-a','{"verified_branches":["claude/old-a"]}') $q$);
-- 5 the narrow role reaches nothing else
select pg_temp.expect('permission denied', $q$ select count(*) from public.work_log $q$);
select pg_temp.expect('permission denied', $q$ insert into public.work_log (topic) values ('x') $q$);
select pg_temp.expect('permission denied', $q$ update public.work_log set status = 'ZURIEL_APPROVAL_RECORDED' $q$);
select pg_temp.expect('permission denied', $q$ delete from public.work_log $q$);
select pg_temp.expect('permission denied', $q$ select * from public.closure_live_claims('{}') $q$);
select pg_temp.expect('permission denied', $q$ select public.closure_lease_check('T','CLAUDE',array['src/a.js'],'b',null) $q$);
reset role;
-- 6 invariants of every row the functions wrote (everything with id outside the fixtures)
do $$
declare n int; bad int;
begin
  select count(*) into n from public.work_log where id::text not like '00000000-0000-0000-0000-0000000000a_' and task_key in ('T1','T2','T3','N1');
  if n < 6 then raise exception 'expected the functions to have written rows, found %', n; end if;
  select count(*) into bad from public.work_log where task_key in ('T1','T2','T3','N1') and id::text not like '00000000-0000-0000-0000-0000000000a_'
    and not (from_actor in ('CLAUDE','GPT') and to_actor = 'ZURIEL' and dispatch_kind is null and dispatch_state is null
      and status in ('BEFORE; CLAIM; IN_PROGRESS','IN_PROGRESS; HEARTBEAT','AFTER_SCOPE_RELEASED; PASSIVE_HANDOFF','BEFORE; CLAIM; IN_PROGRESS; TAKEOVER'));
  if bad > 0 then raise exception '% rows written by the functions break the row invariants', bad; end if;
  if exists (select 1 from public.work_log where status = 'ZURIEL_APPROVAL_RECORDED' or from_actor = 'ZURIEL') then raise exception 'a ZURIEL row exists'; end if;
  if not exists (select 1 from public.work_log where task_key = 'N1' and topic like '%g2 ← 00000000%') then raise exception 'the takeover row does not carry generation 2 and the id of the claim it took over'; end if;
  raise notice 'ALL NEGATIVE AND SAFETY TESTS PASSED (% rows written by the functions)', n;
end $$;
rollback;
