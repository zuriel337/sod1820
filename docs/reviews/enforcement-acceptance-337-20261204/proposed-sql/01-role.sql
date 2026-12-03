-- PROPOSED, NOT APPLIED (337, 4.12.2026). A narrow role for the ownership-lease write path. Applying this is a DB/permissions change: ZURIEL's exact approval for this action and commit.
-- The role can EXECUTE four functions and nothing else: no table privilege on work_log, no other table, no storage, no other schema. The functions (02-functions.sql) build the row themselves.
-- How the caller authenticates is left to ZURIEL's existing process (a JWT whose `role` claim is closure_gate_writer, granted through `authenticator`); no password and no key is created or stored here,
-- and the service_role key is NOT used for this path.
create role closure_gate_writer nologin noinherit;
revoke all on all tables in schema public from closure_gate_writer;
revoke all on all sequences in schema public from closure_gate_writer;
grant usage on schema public to closure_gate_writer;
-- grant closure_gate_writer to authenticator;   -- (Supabase) the step that lets a JWT carry this role; done by ZURIEL's process, not in this file
