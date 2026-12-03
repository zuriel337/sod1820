-- NEGATIVE AND SAFETY TESTS for 01-role.sql + 02-functions.sql (v2). Run on a throwaway database or on a Supabase branch database; everything is rolled back. Not run against production.
-- Identity is simulated exactly as PostgREST does it: the request runs as the role (SET LOCAL ROLE closure_gate_writer) and carries verified claims in the `request.jwt.claims` setting.
-- The remote verifier is the local seam (local-test/stub-remote.sql); on a branch database the real verifier (04) replaces it and section 7 is re-run against it.
\set ON_ERROR_STOP on
begin;
create function pg_temp.expect(p_prefix text, p_sql text) returns void language plpgsql as $$
begin
  begin execute p_sql; exception when others then
    if sqlerrm like p_prefix || '%' then return; end if;
    raise exception 'expected % but got: % [%]', p_prefix, sqlerrm, left(p_sql, 100);
  end;
  raise exception 'expected % but the statement succeeded: %', p_prefix, left(p_sql, 100);
end $$;
create function pg_temp.ok(p_sql text) returns void language plpgsql as $$ begin execute p_sql; end $$;
create function pg_temp.who(a text, s text) returns void language sql as $$ select set_config('request.jwt.claims', json_build_object('role','closure_gate_writer','closure_actor',a,'closure_session',s)::text, true) $$;
create function pg_temp.keep(k text, j jsonb, f text) returns void language sql as $$ select set_config('t.' || k, j ->> f, true) $$;
create function pg_temp.is_eq(a text, b text, what text) returns void language plpgsql as $$ begin if a is distinct from b then raise exception 'assert % : % <> %', what, a, b; end if; end $$;
grant execute on function pg_temp.expect(text, text), pg_temp.ok(text), pg_temp.who(text, text), pg_temp.keep(text, jsonb, text), pg_temp.is_eq(text, text, text) to closure_gate_writer;

-- fixtures, written as the table owner. OLD: a lease-style claim, GPT, 9h silent, branch pushed long ago. LIVE: alive 10 minutes ago. LEG: a legacy claim (no session, no branch), 9h silent.
-- RECENT: silent in the log 9h but its branch has a commit 1h old. NOREM: silent, branch the verifier cannot answer for. LOSTA: lapsed lease overlapped by a LEGACY writer's live claim.
insert into public.work_log (id, topic, what_we_did, status, task_key, from_actor, to_actor, assignment_mode, assignment_scope, dispatch_session_id, dispatch_context, created_at) values
 ('00000000-0000-0000-0000-0000000000a1', '337 · BEFORE · CLAIM · OLD · g1', E'ענף: claude/old-a\nתחום: src/old/', 'BEFORE; CLAIM; IN_PROGRESS', 'OLD', 'GPT', 'ZURIEL', 'WRITE', 'src/old/', 'sess-old-0001', '{"lease":{"gen":1,"branch":"claude/old-a"}}', now() - interval '9 hours'),
 ('00000000-0000-0000-0000-0000000000a2', '337 · BEFORE · CLAIM · LIVE · g1', E'ענף: claude/live-a\nתחום: src/live/', 'BEFORE; CLAIM; IN_PROGRESS', 'LIVE', 'GPT', 'ZURIEL', 'WRITE', 'src/live/', 'sess-live-001', '{"lease":{"gen":1,"branch":"claude/live-a"}}', now() - interval '10 minutes'),
 ('00000000-0000-0000-0000-0000000000a3', 'legacy claim LEG', E'עובדים על docs/legacy/', 'IN_PROGRESS', 'LEG', 'CLAUDE', 'ZURIEL', null, 'docs/legacy/', null, '{}', now() - interval '9 hours'),
 ('00000000-0000-0000-0000-0000000000a4', '337 · BEFORE · CLAIM · RECENT · g1', E'ענף: claude/recent-a\nתחום: src/recent/', 'BEFORE; CLAIM; IN_PROGRESS', 'RECENT', 'CLAUDE', 'ZURIEL', 'WRITE', 'src/recent/', 'sess-recent-01', '{"lease":{"gen":1,"branch":"claude/recent-a"}}', now() - interval '9 hours'),
 ('00000000-0000-0000-0000-0000000000a5', '337 · BEFORE · CLAIM · NOREM · g1', E'ענף: claude/norem-a\nתחום: src/norem/', 'BEFORE; CLAIM; IN_PROGRESS', 'NOREM', 'CLAUDE', 'ZURIEL', 'WRITE', 'src/norem/', 'sess-norem-001', '{"lease":{"gen":1,"branch":"claude/norem-a"}}', now() - interval '9 hours'),
 ('00000000-0000-0000-0000-0000000000a6', '337 · BEFORE · CLAIM · LOSTA · g1', E'ענף: claude/lost-a\nתחום: src/lost/', 'BEFORE; CLAIM; IN_PROGRESS', 'LOSTA', 'CLAUDE', 'ZURIEL', 'WRITE', 'src/lost/', 'sess-lost-a-01', '{"lease":{"gen":1,"branch":"claude/lost-a"}}', now() - interval '9 hours'),
 ('00000000-0000-0000-0000-0000000000b1', '337 · BEFORE · CLAIM · CONT1 · g1', E'ענף: claude/cont-a\nתחום: src/cont/', 'BEFORE; CLAIM; IN_PROGRESS', 'CONT1', 'CLAUDE', 'ZURIEL', 'WRITE', 'src/cont/', 'sess-cont-old1', '{"lease":{"gen":1,"branch":"claude/cont-a"}}', now() - interval '90 minutes'),
 ('00000000-0000-0000-0000-0000000000b2', '337 · BEFORE · CLAIM · CONT2 · g1', E'ענף: claude/cont2-a\nתחום: src/cont2/', 'BEFORE; CLAIM; IN_PROGRESS', 'CONT2', 'CLAUDE', 'ZURIEL', 'WRITE', 'src/cont2/', 'sess-cont-old2', '{"lease":{"gen":1,"branch":"claude/cont2-a"}}', now() - interval '30 minutes'),
 ('00000000-0000-0000-0000-0000000000b3', '337 · BEFORE · CLAIM · CONT3 · g1', E'ענף: gpt/cont3-a\nתחום: src/cont3/', 'BEFORE; CLAIM; IN_PROGRESS', 'CONT3', 'GPT', 'ZURIEL', 'WRITE', 'src/cont3/', 'sess-cont-old3', '{"lease":{"gen":1,"branch":"gpt/cont3-a"}}', now() - interval '90 minutes'),
 ('00000000-0000-0000-0000-0000000000b4', '337 · BEFORE · CLAIM · CONT4 · g1', E'ענף: claude/cont4-a\nתחום: src/cont4/', 'BEFORE; CLAIM; IN_PROGRESS', 'CONT4', 'CLAUDE', 'ZURIEL', 'WRITE', 'src/cont4/', 'sess-cont-old4', '{"lease":{"gen":1,"branch":"claude/cont4-a"}}', now() - interval '90 minutes'),
 ('00000000-0000-0000-0000-0000000000b5', '337 · BEFORE · CLAIM · CONT5 · g1', E'ענף: claude/cont5-a\nתחום: src/cont5/', 'BEFORE; CLAIM; IN_PROGRESS', 'CONT5', 'CLAUDE', 'ZURIEL', 'WRITE', 'src/cont5/', 'sess-cont-old5', '{"lease":{"gen":1,"branch":"claude/cont5-a"}}', now() - interval '90 minutes'),
 ('00000000-0000-0000-0000-0000000000a7', 'legacy claim LOSTB', E'עובדים על src/lost/inner/', 'IN_PROGRESS', 'LOSTB', 'GPT', 'ZURIEL', null, 'src/lost/inner/', null, '{}', now() - interval '5 minutes');
insert into public.test_remote_heads values ('claude/old-a', true, now() - interval '9 hours'), ('claude/recent-a', true, now() - interval '1 hour'), ('claude/lost-a', true, now() - interval '9 hours'), ('claude/gone-a', false, null), ('claude/cont-a', true, now() - interval '100 minutes'), ('claude/cont2-a', true, now() - interval '2 hours'), ('gpt/cont3-a', true, now() - interval '2 hours'), ('claude/cont4-a', true, now() - interval '5 minutes');

set local role closure_gate_writer;
-- 1 IDENTITY: no entry point accepts an identity as an argument; a request without a verified token is refused; the claims must say what the role says
select pg_temp.is_eq((select count(*)::text from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname in ('closure_claim_scope','closure_renew_scope','closure_release_scope','closure_takeover_scope','closure_assert_holder')
                      and exists (select 1 from unnest(coalesce(p.proargnames, '{}')) n where n ~* 'actor|session|proof|activity|generation')), '0', 'no identity, proof, activity or generation argument on any entry point');
select set_config('request.jwt.claims', '', true);
select pg_temp.expect('IDENTITY_UNVERIFIED', $q$ select public.closure_claim_scope('T1', array['scripts/a.mjs'], 'claude/t1') $q$);
select set_config('request.jwt.claims', '{"role":"authenticated","closure_actor":"CLAUDE","closure_session":"sess-claude-01"}', true);
select pg_temp.expect('IDENTITY_UNVERIFIED', $q$ select public.closure_claim_scope('T1', array['scripts/a.mjs'], 'claude/t1') $q$);
select set_config('request.jwt.claims', '{not json', true);
select pg_temp.expect('IDENTITY_UNVERIFIED', $q$ select public.closure_claim_scope('T1', array['scripts/a.mjs'], 'claude/t1') $q$);
select pg_temp.who('ZURIEL', 'sess-claude-01'); select pg_temp.expect('ACTOR_NOT_ALLOWED', $q$ select public.closure_claim_scope('T1', array['scripts/a.mjs'], 'claude/t1') $q$);
select pg_temp.who('CODEX', 'sess-claude-01'); select pg_temp.expect('ACTOR_NOT_ALLOWED', $q$ select public.closure_claim_scope('T1', array['scripts/a.mjs'], 'claude/t1') $q$);
select pg_temp.who('CLAUDE', 'short'); select pg_temp.expect('IDENTITY_UNVERIFIED', $q$ select public.closure_claim_scope('T1', array['scripts/a.mjs'], 'claude/t1') $q$);
select pg_temp.who('CLAUDE', 'bad session; drop table x'); select pg_temp.expect('IDENTITY_UNVERIFIED', $q$ select public.closure_claim_scope('T1', array['scripts/a.mjs'], 'claude/t1') $q$);
select set_config('request.jwt.claims', json_build_object('role','closure_gate_writer','closure_actor','CLAUDE')::text, true);
select pg_temp.expect('IDENTITY_UNVERIFIED', $q$ select public.closure_claim_scope('T1', array['scripts/a.mjs'], 'claude/t1') $q$);
-- 2 INPUT CHECKS (with a valid identity)
select pg_temp.who('CLAUDE', 'sess-claude-01');
select pg_temp.expect('FREEZE_KEY', $q$ select public.closure_claim_scope('CLOSURE_GATE_FREEZE_337_20261201', array['scripts/a.mjs'], 'claude/t1') $q$);
select pg_temp.expect('BAD_SCOPE', $q$ select public.closure_claim_scope('T1', '{}'::text[], 'claude/t1') $q$);
select pg_temp.expect('BAD_SCOPE', $q$ select public.closure_claim_scope('', array['scripts/a.mjs'], 'claude/t1') $q$);
select pg_temp.expect('BAD_SCOPE', $q$ select public.closure_claim_scope('T1', array['../etc/passwd'], 'claude/t1') $q$);
select pg_temp.expect('BAD_SCOPE', $q$ select public.closure_claim_scope('T1', array['/etc/passwd'], 'claude/t1') $q$);
select pg_temp.expect('BAD_SCOPE', $q$ select public.closure_claim_scope('T1', array['scripts/../../x'], 'claude/t1') $q$);
select pg_temp.expect('BAD_SCOPE', $q$ select public.closure_claim_scope('T1', (select array_agg('src/f' || i || '.js') from generate_series(1,51) i), 'claude/t1') $q$);
select pg_temp.expect('BAD_BRANCH', $q$ select public.closure_claim_scope('T1', array['scripts/a.mjs'], null) $q$);
select pg_temp.expect('BAD_BRANCH', $q$ select public.closure_claim_scope('T1', array['scripts/a.mjs'], 'main') $q$);
select pg_temp.expect('BAD_BRANCH', $q$ select public.closure_claim_scope('T1', array['scripts/a.mjs'], 'claude/x; drop table work_log') $q$);
select pg_temp.expect('APPROVAL_SHAPE', $q$ select public.closure_claim_scope('T1', array['scripts/a.mjs'], 'claude/t1', 'h', 'ZURIEL_APPROVAL_RECORDED') $q$);
select pg_temp.expect('APPROVAL_SHAPE', $q$ select public.closure_claim_scope('T1', array['scripts/a.mjs'], 'claude/t1', 'h', E'ציטוט: תעלה\nסוג: מיזוג') $q$);
select pg_temp.expect('APPROVAL_SHAPE', $q$ select public.closure_claim_scope('T1', array['scripts/a.mjs'], 'claude/t1', 'h', 'אישור מפורש של ZURIEL למיזוג') $q$);
select pg_temp.expect('TOO_LARGE', $q$ select public.closure_claim_scope('T1', array['scripts/a.mjs'], 'claude/t1', 'h', repeat('x', 2001)) $q$);
-- 3 CLAIM and HOLDER IDENTITY: two sessions of CLAUDE are two holders, even on one task key
select pg_temp.keep('c1', public.closure_claim_scope('T1', array['scripts/a.mjs'], 'claude/t1'), 'lease');
select pg_temp.expect('ALREADY_HELD', $q$ select public.closure_claim_scope('T1', array['scripts/b.mjs'], 'claude/t1') $q$);
select pg_temp.who('CLAUDE', 'sess-claude-02');
select pg_temp.expect('SCOPE_HELD', $q$ select public.closure_claim_scope('T1', array['scripts/a.mjs'], 'claude/t1') $q$);
select pg_temp.expect('NOT_HOLDER', $q$ select public.closure_renew_scope(current_setting('t.c1')::uuid, 'claude/t1') $q$);
select pg_temp.expect('NOT_HOLDER', $q$ select public.closure_release_scope(current_setting('t.c1')::uuid) $q$);
select pg_temp.is_eq((public.closure_assert_holder(current_setting('t.c1')::uuid)) ->> 'state', 'NOT_HOLDER', 'a second session of the same actor is not the holder');
select pg_temp.who('GPT', 'sess-claude-01');
select pg_temp.expect('SCOPE_HELD', $q$ select public.closure_claim_scope('T9', array['scripts/a.mjs'], 'gpt/t9') $q$);
select pg_temp.expect('NOT_HOLDER', $q$ select public.closure_renew_scope(current_setting('t.c1')::uuid, 'gpt/t9') $q$);
select pg_temp.ok($q$ select public.closure_claim_scope('T9', array['scripts/disjoint.mjs'], 'gpt/t9') $q$);
select pg_temp.who('CLAUDE', 'sess-claude-03');
select pg_temp.expect('SCOPE_HELD', $q$ select public.closure_claim_scope('T3', array['scripts/a.mjs/sub'], 'claude/t3') $q$);
select pg_temp.ok($q$ select public.closure_claim_scope('T3', array['tests/z/'], 'claude/t3') $q$);
select pg_temp.expect('SCOPE_HELD', $q$ select public.closure_claim_scope('T4', array['tests/z/file.js'], 'claude/t4') $q$);
-- 4 RENEW and RELEASE by the holder; release needs a FINAL handoff row already in the log
select pg_temp.who('CLAUDE', 'sess-claude-01');
select pg_temp.is_eq((public.closure_assert_holder(current_setting('t.c1')::uuid)) ->> 'state', 'STILL_MINE', 'holder sees STILL_MINE');
select pg_temp.ok($q$ select public.closure_renew_scope(current_setting('t.c1')::uuid, 'claude/t1', 'abc1234') $q$);
select pg_temp.expect('FINAL_HANDOFF_REQUIRED', $q$ select public.closure_release_scope(current_setting('t.c1')::uuid) $q$);
reset role;
insert into public.work_log (created_at, topic, status, task_key, from_actor, to_actor) values (clock_timestamp(), 'interim', 'IN_PROGRESS; PASSIVE_AFTER_BATCH', 'T1', 'CLAUDE', 'ZURIEL');
insert into public.work_log (created_at, topic, status, task_key, from_actor, to_actor, dispatch_session_id) values (clock_timestamp(), 'final by ANOTHER session', 'AFTER', 'T1', 'CLAUDE', 'ZURIEL', 'sess-claude-02');
set local role closure_gate_writer; select pg_temp.who('CLAUDE', 'sess-claude-01');
select pg_temp.expect('FINAL_HANDOFF_REQUIRED', $q$ select public.closure_release_scope(current_setting('t.c1')::uuid) $q$);
reset role;
insert into public.work_log (created_at, topic, status, task_key, from_actor, to_actor) values (clock_timestamp(), 'final', 'AFTER', 'T1', 'CLAUDE', 'ZURIEL');
set local role closure_gate_writer; select pg_temp.who('CLAUDE', 'sess-claude-01');
select pg_temp.ok($q$ select public.closure_release_scope(current_setting('t.c1')::uuid) $q$);
select pg_temp.expect('RELEASED', $q$ select public.closure_renew_scope(current_setting('t.c1')::uuid, 'claude/t1') $q$);
select pg_temp.ok($q$ select public.closure_claim_scope('T5', array['scripts/a.mjs'], 'claude/t5') $q$);
-- 5 THE LAPSE IS PROVEN BY THE SERVER. A live holder cannot be taken over; a log-silent holder needs a git answer; no answer, a recent commit, or a legacy claim with no branch all block.
select pg_temp.who('CLAUDE', 'sess-taker-01');
select pg_temp.expect('NOT_LAPSED', $q$ select public.closure_takeover_scope('00000000-0000-0000-0000-0000000000a2', 'TK', 'claude/tk') $q$);
select pg_temp.expect('REMOTE_UNVERIFIABLE', $q$ select public.closure_takeover_scope('00000000-0000-0000-0000-0000000000a5', 'TK', 'claude/tk') $q$);
select pg_temp.expect('NOT_LAPSED', $q$ select public.closure_takeover_scope('00000000-0000-0000-0000-0000000000a4', 'TK', 'claude/tk') $q$);
select pg_temp.expect('REMOTE_UNVERIFIABLE', $q$ select public.closure_takeover_scope('00000000-0000-0000-0000-0000000000a3', 'TK', 'claude/tk') $q$);
select pg_temp.expect('SCOPE_LAPSED_USE_TAKEOVER', $q$ select public.closure_claim_scope('TK', array['src/old/'], 'claude/tk') $q$);
select pg_temp.expect('SCOPE_LAPSED_USE_TAKEOVER', $q$ select public.closure_claim_scope('TK', array['src/old/deeper/x.js'], 'claude/tk') $q$);
select pg_temp.expect('NO_LEASE', $q$ select public.closure_takeover_scope('00000000-0000-0000-0000-00000000ffff', 'TK', 'claude/tk') $q$);
select pg_temp.who('GPT', 'sess-old-0001');
select pg_temp.expect('NOT_HOLDER', $q$ select public.closure_takeover_scope('00000000-0000-0000-0000-0000000000a1', 'OLD', 'claude/old-a') $q$);
-- a holder with a lapsed lease may resume if nobody holds the scope: that is a renewal, and it says so
select pg_temp.who('CLAUDE', 'sess-norem-001');
select pg_temp.is_eq((public.closure_assert_holder('00000000-0000-0000-0000-0000000000a5')) ->> 'state', 'PAST_TTL', 'a lapsed, uncontested lease is PAST_TTL for its own holder');
select pg_temp.is_eq((public.closure_renew_scope('00000000-0000-0000-0000-0000000000a5', 'claude/norem-a')) ->> 'was', 'PAST_TTL', 'resumption is recorded as a renewal after lapse');
-- a lapsed lease whose scope someone else now holds (a legacy writer, outside this path) is LOST for its holder
select pg_temp.who('CLAUDE', 'sess-lost-a-01');
select pg_temp.is_eq((public.closure_assert_holder('00000000-0000-0000-0000-0000000000a6')) ->> 'state', 'LEASE_LOST', 'lapsed and contested = LEASE_LOST');
select pg_temp.expect('LEASE_LOST', $q$ select public.closure_renew_scope('00000000-0000-0000-0000-0000000000a6', 'claude/lost-a') $q$);
-- 5b CONTINUATION (ZURIEL 4.12.2026): the SAME actor, from a new session, continues a QUIET holder (90 min silent in the log and in git; the window is 60) without waiting for ttl + grace.
--     30 minutes of silence, another actor, a branch pushed 5 minutes ago, and a branch the server cannot verify: all refused. After it, the old session is fenced like after any takeover.
select pg_temp.who('CLAUDE', 'sess-cont-new1');
select pg_temp.expect('NOT_LAPSED', $q$ select public.closure_takeover_scope('00000000-0000-0000-0000-0000000000b2', 'CONT2', 'claude/cont2-a') $q$);
select pg_temp.expect('NOT_LAPSED', $q$ select public.closure_takeover_scope('00000000-0000-0000-0000-0000000000b3', 'CONT3', 'claude/cont3-a') $q$);
select pg_temp.expect('NOT_LAPSED', $q$ select public.closure_takeover_scope('00000000-0000-0000-0000-0000000000b4', 'CONT4', 'claude/cont4-a') $q$);
select pg_temp.expect('REMOTE_UNVERIFIABLE', $q$ select public.closure_takeover_scope('00000000-0000-0000-0000-0000000000b5', 'CONT5', 'claude/cont5-a') $q$);
select pg_temp.keep('k1', public.closure_takeover_scope('00000000-0000-0000-0000-0000000000b1', 'CONT1', 'claude/cont-a', 'cafe000'), 'lease');
reset role;
select pg_temp.is_eq((select dispatch_context -> 'lease' ->> 'kind' from public.work_log where id = current_setting('t.k1')::uuid), 'continuation', 'the row says it was a continuation, not a lapse');
set local role closure_gate_writer; select pg_temp.who('CLAUDE', 'sess-cont-new1');
select pg_temp.is_eq((public.closure_assert_holder(current_setting('t.k1')::uuid)) ->> 'gen', '2', 'generation moved up on continuation');
select pg_temp.who('CLAUDE', 'sess-cont-old1');
select pg_temp.is_eq((public.closure_assert_holder('00000000-0000-0000-0000-0000000000b1')) ->> 'state', 'SUPERSEDED', 'the old session that comes back is fenced');
select pg_temp.expect('SUPERSEDED', $q$ select public.closure_renew_scope('00000000-0000-0000-0000-0000000000b1', 'claude/cont-a') $q$);
select pg_temp.expect('SUPERSEDED', $q$ select public.closure_release_scope('00000000-0000-0000-0000-0000000000b1') $q$);
-- 6 TAKEOVER of OLD (silent 9h in the log, branch silent 9h at the remote), then the OLD HOLDER IS REFUSED by the server
select pg_temp.who('CLAUDE', 'sess-taker-01');
select pg_temp.keep('t1', public.closure_takeover_scope('00000000-0000-0000-0000-0000000000a1', 'TK', 'claude/tk', 'beef000'), 'lease');
select pg_temp.is_eq((public.closure_assert_holder(current_setting('t.t1')::uuid)) ->> 'state', 'STILL_MINE', 'the new holder holds');
select pg_temp.is_eq((public.closure_assert_holder(current_setting('t.t1')::uuid)) ->> 'gen', '2', 'generation moved up on the server');
select pg_temp.expect('SUPERSEDED', $q$ select public.closure_takeover_scope('00000000-0000-0000-0000-0000000000a1', 'TK2', 'claude/tk2') $q$);
select pg_temp.who('GPT', 'sess-old-0001');
select pg_temp.is_eq((public.closure_assert_holder('00000000-0000-0000-0000-0000000000a1')) ->> 'state', 'SUPERSEDED', 'the old holder is told SUPERSEDED');
select pg_temp.expect('SUPERSEDED', $q$ select public.closure_renew_scope('00000000-0000-0000-0000-0000000000a1', 'claude/old-a') $q$);
select pg_temp.expect('SUPERSEDED', $q$ select public.closure_release_scope('00000000-0000-0000-0000-0000000000a1') $q$);
select pg_temp.expect('SCOPE_HELD', $q$ select public.closure_claim_scope('OLD', array['src/old/'], 'claude/old-a') $q$);
-- 7 the NARROW ROLE reaches nothing else
select pg_temp.expect('permission denied', $q$ select count(*) from public.work_log $q$);
select pg_temp.expect('permission denied', $q$ insert into public.work_log (topic, task_key, from_actor, to_actor, status) values ('x', 'T', 'CLAUDE', 'ZURIEL', 'IN_PROGRESS') $q$);
select pg_temp.expect('permission denied', $q$ update public.work_log set archived = true $q$);
select pg_temp.expect('permission denied', $q$ delete from public.work_log $q$);
select pg_temp.expect('permission denied', $q$ select * from public.emit_log $q$);
select pg_temp.expect('permission denied', $q$ select public.closure_holders() $q$);
select pg_temp.expect('permission denied', $q$ select public.closure_judge('00000000-0000-0000-0000-0000000000a1', 'GPT', 'sess-old-0001') $q$);
select pg_temp.expect('permission denied', $q$ select public.closure_remote_head('claude/old-a') $q$);
select pg_temp.expect('permission denied', $q$ select public.closure_caller() $q$);
select pg_temp.expect('permission denied', $q$ select public.closure_lock() $q$);
select pg_temp.expect('permission denied', $q$ create table public.evil (x int) $q$);
select pg_temp.expect('must be owner', $q$ drop function public.closure_claim_scope(text, text[], text, text, text) $q$);
select pg_temp.expect('permission denied', $q$ select * from public.test_remote_heads $q$);
-- other roles cannot run the entry points at all (Supabase's anon, authenticated and service_role included)
reset role; set local role anon; select pg_temp.expect('permission denied', $q$ select public.closure_claim_scope('T1', array['scripts/a.mjs'], 'claude/t1') $q$);
reset role; set local role authenticated; select pg_temp.expect('permission denied', $q$ select public.closure_claim_scope('T1', array['scripts/a.mjs'], 'claude/t1') $q$);
reset role; set local role service_role; select pg_temp.expect('permission denied', $q$ select public.closure_takeover_scope('00000000-0000-0000-0000-0000000000a1', 'TK', 'claude/tk') $q$);
-- 8 INVARIANTS of every row the functions wrote, and the production triggers' reaction (the four triggers are replicated in the local schema; emit_log records any dispatch)
reset role;
do $$ declare n int; begin
  select count(*) into n from public.work_log where dispatch_context ? 'lease' and id::text not like '00000000-0000-0000-0000-0000000000a%';
  if n < 6 then raise exception 'too few function-written rows to mean anything: %', n; end if;
  if exists (select 1 from public.work_log w where w.dispatch_context ? 'lease' and w.id::text not like '00000000-0000-0000-0000-0000000000a%'
              and not (w.to_actor = 'ZURIEL' and w.from_actor in ('CLAUDE','GPT') and w.status in ('BEFORE; CLAIM; IN_PROGRESS','IN_PROGRESS; HEARTBEAT','AFTER_SCOPE_RELEASED; PASSIVE_HANDOFF','BEFORE; CLAIM; IN_PROGRESS; TAKEOVER')
                       and w.dispatch_kind is null and w.dispatch_state is null and w.dispatch_next_attempt_at is null and w.dispatch_last_error is null and w.task_key is not null and w.dispatch_session_id is not null
                       and (w.assignment_mode is null or w.assignment_mode = 'WRITE') and w.archived = false and w.superseded_by_id is null)) then raise exception 'a function-written row broke an invariant (a trigger may have rewritten it)'; end if;
  if exists (select 1 from public.work_log w where w.dispatch_context ? 'lease' and w.status = 'ZURIEL_APPROVAL_RECORDED' or w.from_actor = 'ZURIEL' and w.dispatch_context ? 'lease') then raise exception 'a ZURIEL or approval row was written through the path'; end if;
  if exists (select 1 from public.work_log w where w.task_key = 'CLOSURE_GATE_FREEZE_337_20261201') then raise exception 'freeze key row exists'; end if;
  if (select count(*) from public.emit_log) <> 0 then raise exception 'a lease row caused a dispatch (emit_log not empty)'; end if;
  -- lock order = time order: every heartbeat/takeover/release is later than the row it points to
  if exists (select 1 from public.work_log c join public.work_log p on p.id = c.parent_assignment_id where c.dispatch_context ? 'lease' and c.created_at < p.created_at) then raise exception 'a child row is older than its parent'; end if;
  raise notice 'ALL NEGATIVE AND SAFETY TESTS PASSED (% rows written by the functions, 0 dispatches)', (select count(*) from public.work_log where dispatch_context ? 'lease' and id::text not like '00000000-0000-0000-0000-0000000000a%');
end $$;
-- 9 a shadowing object cannot redirect the functions (they pin their search_path and qualify every name)
create temp table work_log (like public.work_log including defaults);
set local role closure_gate_writer; select pg_temp.who('CLAUDE', 'sess-shadow-01');
select pg_temp.ok($q$ select public.closure_claim_scope('SHADOW', array['scripts/shadow.mjs'], 'claude/shadow') $q$);
reset role;
do $$ begin
  if (select count(*) from pg_temp.work_log) <> 0 then raise exception 'a temp table shadowed public.work_log'; end if;
  if (select count(*) from public.work_log where task_key = 'SHADOW') <> 1 then raise exception 'shadow test row missing from public.work_log'; end if;
  raise notice 'SEARCH_PATH SHIELD OK';
end $$;
rollback;
