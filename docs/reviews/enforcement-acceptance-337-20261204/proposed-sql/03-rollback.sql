-- ROLLBACK POINT for 01-role.sql + 02-functions.sql (+ 04-remote-verifier.sql if it was applied) (337, PROPOSAL, not applied to any remote database).
-- Removes only what those files created: the functions and the role. It touches no table, no row of work_log, no policy and no trigger, so rows already written through the functions
-- remain as ordinary history (plain work_log rows the existing readers understand). The vault secret of 04 (if ZURIEL created one) is deleted by ZURIEL, not here.
-- Order matters: functions first (they hold the grants), then the role. (Supabase) first undo the step ZURIEL's process took, if it was taken:   revoke closure_gate_writer from authenticator;
drop function if exists public.closure_takeover_scope(uuid, text, text, text, text);
drop function if exists public.closure_release_scope(uuid);
drop function if exists public.closure_renew_scope(uuid, text, text);
drop function if exists public.closure_claim_scope(text, text[], text, text, text);
drop function if exists public.closure_assert_holder(uuid);
drop function if exists public.closure_judge(uuid, text, text);
drop function if exists public.closure_holders();
drop function if exists public.closure_lock();
drop function if exists public.closure_lease_check(text, text[], text, text);
drop function if exists public.closure_remote_head(text);
drop function if exists public.closure_caller();
drop function if exists public.closure_scopes_overlap(text[], text[]);
drop function if exists public.closure_branches(text);
drop function if exists public.closure_paths(text);
drop function if exists public.closure_lease_grace();
drop function if exists public.closure_continue_quiet();
drop function if exists public.closure_lease_ttl();
do $$ begin
  if exists (select 1 from pg_proc where pronamespace = 'public'::regnamespace and proname like 'closure\_%') then raise exception 'rollback left a closure_* function behind: %', (select string_agg(oid::regprocedure::text, ', ') from pg_proc where pronamespace = 'public'::regnamespace and proname like 'closure\_%'); end if;
end $$;
drop owned by closure_gate_writer;
drop role if exists closure_gate_writer;
