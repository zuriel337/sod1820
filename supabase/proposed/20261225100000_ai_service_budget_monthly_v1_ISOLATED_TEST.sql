-- Disposable local PostgreSQL only. Run from this directory on an EMPTY database: psql -v ON_ERROR_STOP=1 -f <this file>
\set ON_ERROR_STOP on
create role service_role;
create table public.ai_usage(day date not null, identity text not null, tier text, n integer not null default 0,
  name_holds jsonb, updated_at timestamptz default now(), primary key (day, identity));
create table public.api_pricing(model text, usd_per_m_input numeric, usd_per_m_output numeric, usd_to_ils numeric, valid_from date, valid_until date);
insert into public.api_pricing values ('claude-haiku-4-5', 1, 5, 3.01, '2026-01-01', null);

\i 20261225100000_ai_service_budget_monthly_v1_ROLLBACK.sql
do $t$ begin
  assert md5(pg_get_functiondef('public.ai_service_budget_hold_v1(uuid,text,integer,integer)'::regprocedure)) = '5e80ec28bc8ee8dc368fdd1a2303cf8f', 'hold is not the live definition';
  assert md5(pg_get_functiondef('public.ai_service_budget_settle_v1(uuid,date,text,text,integer,integer)'::regprocedure)) = 'cf800a67182aad198f5d043bc87d15a7', 'settle is not the live definition';
  assert md5(pg_get_functiondef('public.ai_service_budget_status_v1()'::regprocedure)) = 'cc68054602ae976be9f3a7f6badec952', 'status is not the live definition';
end $t$;

\i 20261225100000_ai_service_budget_monthly_v1_PROPOSAL.sql
\i 20261225100000_ai_service_budget_monthly_v1_PROPOSAL.sql

do $t$
declare t uuid := gen_random_uuid(); r jsonb; s jsonb;
  d date := (now() at time zone 'Asia/Jerusalem')::date; m date := date_trunc('month', now() at time zone 'Asia/Jerusalem')::date;
begin
  r := public.ai_service_budget_hold_v1(t, 'claude-haiku-4-5', 3500, 3200);
  assert (r->>'allowed')::boolean, 'a normal call is allowed: ' || r::text;
  r := public.ai_service_budget_settle_v1(t, d, 'claude-haiku-4-5', 'ok', 3500, 2000);
  assert (r->>'settled')::boolean, 'settled';
  s := public.ai_service_budget_status_v1();
  assert (s->>'day_spent_agorot')::int = (r->>'charged')::int and (s->>'trial_spent_agorot')::int = (r->>'charged')::int, 'day and month charged once: ' || s::text;
  -- the day cap still closes
  update public.ai_usage set n = 1000 where day = d and identity = 'svc:ai:d';
  assert public.ai_service_budget_hold_v1(gen_random_uuid(), 'claude-haiku-4-5', 3500, 3200)->>'error' = 'service_budget_day';
  -- the month cap closes, with the code the live server already knows
  update public.ai_usage set n = 0 where day = d and identity = 'svc:ai:d';
  update public.ai_usage set n = 30000 where day = m and identity = 'svc:ai:m';
  assert public.ai_service_budget_hold_v1(gen_random_uuid(), 'claude-haiku-4-5', 3500, 3200)->>'error' = 'service_budget_trial';
  -- an unpriced model still fails closed
  assert public.ai_service_budget_hold_v1(gen_random_uuid(), 'no-such-model', 10, 10)->>'error' = 'service_budget_unpriced';
end $t$;

\i 20261225100000_ai_service_budget_monthly_v1_ROLLBACK.sql
do $t$ begin
  assert md5(pg_get_functiondef('public.ai_service_budget_hold_v1(uuid,text,integer,integer)'::regprocedure)) = '5e80ec28bc8ee8dc368fdd1a2303cf8f', 'rollback restores hold';
  assert md5(pg_get_functiondef('public.ai_service_budget_settle_v1(uuid,date,text,text,integer,integer)'::regprocedure)) = 'cf800a67182aad198f5d043bc87d15a7', 'rollback restores settle';
  assert md5(pg_get_functiondef('public.ai_service_budget_status_v1()'::regprocedure)) = 'cc68054602ae976be9f3a7f6badec952', 'rollback restores status';
end $t$;

-- a changed function stops the proposal
create or replace function public.ai_service_budget_status_v1() returns jsonb language sql stable security definer set search_path to '' as $$ select '{}'::jsonb $$;
\set ON_ERROR_STOP off
\i 20261225100000_ai_service_budget_monthly_v1_PROPOSAL.sql
rollback;
\set ON_ERROR_STOP on
do $t$ begin
  assert md5(pg_get_functiondef('public.ai_service_budget_hold_v1(uuid,text,integer,integer)'::regprocedure)) = '5e80ec28bc8ee8dc368fdd1a2303cf8f', 'drift refused without a change';
end $t$;
select 'ALL CHECKS PASSED' as result;
