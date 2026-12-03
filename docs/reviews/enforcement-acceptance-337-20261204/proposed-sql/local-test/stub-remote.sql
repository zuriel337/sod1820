-- LOCAL TEST SEAM ONLY: replaces the default (refusing) closure_remote_head with one that reads fixtures. It stands for "the repository answered"; the real verifier is 04-remote-verifier.sql
-- and is exercised only on a Supabase branch database. A branch with no fixture row is "cannot tell" (REMOTE_UNVERIFIABLE), exactly like an unreachable remote.
create table public.test_remote_heads (branch text primary key, exists_ boolean not null, committed_at timestamptz);
create or replace function public.closure_remote_head(p_branch text) returns jsonb language plpgsql volatile security definer set search_path = pg_catalog, pg_temp as $$
declare r public.test_remote_heads;
begin
  select * into r from public.test_remote_heads where branch = p_branch;
  if not found then raise exception 'REMOTE_UNVERIFIABLE: no answer for %', p_branch; end if;
  return jsonb_build_object('exists', r.exists_, 'sha', 'f' || left(md5(p_branch), 39), 'committed_at', r.committed_at);
end $$;
revoke all on function public.closure_remote_head(text) from public;
