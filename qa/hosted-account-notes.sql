-- QA only. Open the SQL editor for project znxijmnxtwsiqojperhj.
-- This transaction is additive and refuses to replace an existing table.
begin;
set local lock_timeout = '5s';
do $guard$
begin
  if to_regprocedure('public.qa_337_page_view_receipt(uuid,uuid)') is null
    or not exists (
      select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and c.relname = 'events' and c.relkind = 'r' and c.relrowsecurity
    ) then raise exception 'expected the isolated hosted QA measurement fixture';
  end if;
  if to_regclass('public.user_notes') is not null then
    raise exception 'hosted QA user_notes already exists; verify it without reapplying';
  end if;
end;
$guard$;
create table public.user_notes (
  user_id uuid primary key references auth.users(id) on delete cascade,
  content text not null default '',
  updated_at timestamptz not null default now()
);
alter table public.user_notes enable row level security;
revoke all on public.user_notes from public, anon, authenticated, service_role;
grant select, insert, update on public.user_notes to authenticated;
create policy un_select on public.user_notes for select to authenticated using ((select auth.uid()) = user_id);
create policy un_insert on public.user_notes for insert to authenticated with check ((select auth.uid()) = user_id);
create policy un_update on public.user_notes for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
notify pgrst, 'reload schema';
commit;
