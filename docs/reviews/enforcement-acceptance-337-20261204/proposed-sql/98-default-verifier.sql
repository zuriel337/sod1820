-- With 02-functions.sql applied and NO remote verifier installed (the default): a takeover cannot open anything, whatever the log says. Missing information blocks.
\set ON_ERROR_STOP on
begin;
create function pg_temp.expect(p_prefix text, p_sql text) returns void language plpgsql as $$
begin
  begin execute p_sql; exception when others then if sqlerrm like p_prefix || '%' then return; end if; raise exception 'expected % but got: %', p_prefix, sqlerrm; end;
  raise exception 'expected % but the statement succeeded', p_prefix;
end $$;
grant execute on function pg_temp.expect(text, text) to closure_gate_writer;
insert into public.work_log (id, topic, what_we_did, status, task_key, from_actor, to_actor, assignment_mode, assignment_scope, dispatch_session_id, dispatch_context, created_at) values
 ('00000000-0000-0000-0000-0000000000b1', '337 · BEFORE · CLAIM · D1 · g1', E'ענף: claude/d1\nתחום: src/d1/', 'BEFORE; CLAIM; IN_PROGRESS', 'D1', 'GPT', 'ZURIEL', 'WRITE', 'src/d1/', 'sess-d1-000001', '{"lease":{"gen":1,"branch":"claude/d1"}}', now() - interval '30 hours');
set local role closure_gate_writer;
select set_config('request.jwt.claims', json_build_object('role','closure_gate_writer','closure_actor','CLAUDE','closure_session','sess-d1-taker-01')::text, true);
select pg_temp.expect('REMOTE_UNVERIFIABLE', $q$ select public.closure_takeover_scope('00000000-0000-0000-0000-0000000000b1', 'D2', 'claude/d2') $q$);
do $$ begin raise notice 'DEFAULT VERIFIER REFUSES: PASSED'; end $$;
rollback;
