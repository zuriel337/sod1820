-- ROLLBACK POINT for 01-role.sql + 02-functions.sql (337, PROPOSAL — not applied to any remote database).
-- Removes only what those two files created: nine functions and the role. It touches no table, no row of work_log, no policy and no trigger,
-- so rows already written through the functions remain as ordinary history (they are plain work_log rows the existing readers understand).
-- Order matters: functions first (they hold the grants), then the role.
drop function if exists public.closure_takeover_scope(uuid, text, text, text, text[], text, jsonb, text, jsonb);
drop function if exists public.closure_release_scope(uuid, text, text, text, text[], text, boolean, text, int);
drop function if exists public.closure_renew_scope(uuid, text, text, text, text[], text, text, int);
drop function if exists public.closure_claim_scope(text, text, text, text[], text, text, int, jsonb, text);
drop function if exists public.closure_lease_check(text, text, text[], text, text);
drop function if exists public.closure_live_claims(jsonb);
drop function if exists public.closure_scopes_overlap(text[], text[]);
drop function if exists public.closure_paths(text);
drop function if exists public.closure_lease_grace();
drop function if exists public.closure_lease_ttl();
-- (Supabase) first undo the step ZURIEL's process took, if it was taken:   revoke closure_gate_writer from authenticator;
drop owned by closure_gate_writer;
drop role if exists closure_gate_writer;
