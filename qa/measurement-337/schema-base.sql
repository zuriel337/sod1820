-- QA only. Verify that the SQL editor's project is znxijmnxtwsiqojperhj.
-- The production schema has events and ingest_event already. This bundle
-- aborts rather than replacing either object if the editor points there.
begin;
set local lock_timeout = '5s';
do $guard$
begin
  if to_regclass('public.events') is not null
    or to_regprocedure('public.ingest_event(text,text,text,text,text,text,text,text,text,text,smallint,jsonb,jsonb,boolean)') is not null then
    raise exception 'QA bootstrap refuses to replace an existing events table or ingest_event';
  end if;
end;
$guard$;
create table public.events (
  event_id uuid not null, ts timestamptz not null, sod_id text, person_id uuid,
  session_id text, surface text, event_type text, path text, ref_host text,
  via text, app_context text, device text, journey_id text, depth_reached smallint,
  utm jsonb, is_bot boolean not null default false, props jsonb,
  ingest_at timestamptz not null default now()
);
alter table public.events enable row level security;
revoke all on public.events from public, anon, authenticated, service_role;
