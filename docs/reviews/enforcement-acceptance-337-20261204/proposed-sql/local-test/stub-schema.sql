-- LOCAL THROWAWAY DATABASE ONLY. A stand-in for the parts of the production schema the lease functions touch (columns, checks, RLS flag and grants read from the live project, read-only, 4.12.2026).
-- The production triggers (trg_work_log_dispatch_*, trg_work_log_zz_gpt_delivery_stop_v17) are NOT reproduced: they could not be exercised here. Rows with to_actor = ZURIEL and dispatch_kind NULL are
-- what the existing passive records use, so they are expected to be inert; confirm that on a Supabase branch database before any approval.
create role authenticated nologin; create role service_role nologin; create role authenticator noinherit nologin;
create table public.work_log (
  id uuid primary key default gen_random_uuid(), session_date date default current_date, topic text not null, numbers text[], what_we_did text, status text, open_threads text,
  created_at timestamptz default now(), archived boolean not null default false, superseded_by_id uuid references public.work_log(id) on delete set null, task_key text, from_actor text, to_actor text,
  assignment_mode text, assignment_scope text, primary_owner text, release_authorization_state text, parent_assignment_id uuid references public.work_log(id), dispatch_kind text, dispatch_state text,
  constraint work_log_assignment_mode_ck check (assignment_mode is null or assignment_mode in ('READ_ONLY','WRITE')),
  constraint work_log_from_actor_ck check (from_actor is null or from_actor in ('GPT','CLAUDE','ZURIEL')),
  constraint work_log_to_actor_ck check (to_actor is null or to_actor in ('GPT','CLAUDE','ZURIEL')),
  constraint work_log_no_self_supersede check (superseded_by_id is null or superseded_by_id <> id));
alter table public.work_log enable row level security;
grant select on public.work_log to authenticated;
