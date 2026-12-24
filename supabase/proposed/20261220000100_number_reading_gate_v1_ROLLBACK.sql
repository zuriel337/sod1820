-- ROLLBACK for 20261220000100_number_reading_gate_v1_PROPOSAL.sql — NOT APPLIED. Restores name_reading_hold_v1 to the version live today (name family only)
-- and removes the number flag. Refuses while a number-family hold is in flight (the same rule as the name settlement rollback).
begin;
set local lock_timeout = '3s';
do $$ begin
  if exists (select 1 from public.ai_usage u where u.identity ~ '~numl?:n$' and u.name_holds is not null
             and exists (select 1 from jsonb_each_text(u.name_holds) h where h.value::timestamptz > clock_timestamp())) then
    raise exception 'number hold in flight';
  end if;
end $$;

create or replace function public.name_reading_hold_v1(p_ticket uuid, p_gate jsonb, p_network jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  d date := (now() at time zone 'Asia/Jerusalem')::date;
  g jsonb; k text; a jsonb; primary_gate jsonb; held jsonb; pending int; spent int;
begin
  if p_ticket is null or p_gate is null or
     (p_gate->>'p_flag_key') is distinct from 'lock_name_reading' or
     coalesce(p_gate->>'p_capability','') not in ('ai-analyze:name_lab','ai-analyze:name_destiny','ai-analyze:name_domain') or
     coalesce(p_gate->>'p_budget_tier','') not in ('user','anon') or
     ((p_gate->>'p_identity' like 'v:%') is distinct from (p_network is not null)) or
     (p_network is not null and coalesce(p_network->>'p_identity','') not like 'ip:%:n')
  then raise exception 'invalid name gate'; end if;

  -- One transaction, visitor before network. A denial rolls back BOTH rows.
  foreach g in array array[p_gate,p_network] loop
    continue when g is null;
    k := g->>'p_identity';
    if k is null or k !~ '^(v|u|ip):.+:n$' or coalesce((g->>'p_budget_limit_override')::int,0)<1
      then raise exception 'invalid name scope'; end if;
    insert into public.ai_usage(day,identity,tier,n) values(d,k,g->>'p_budget_tier',0)
      on conflict (day,identity) do nothing;
    select n,name_holds into strict spent,held from public.ai_usage where day=d and identity=k for update;
    select coalesce(jsonb_object_agg(key,value),'{}'), count(*) into held,pending
      from jsonb_each_text(held) where value::timestamptz>clock_timestamp();
    if held ? p_ticket::text then raise exception 'duplicate hold'; end if;
    -- The existing gate checks its normal counter including concurrent holds.
    -- No other transaction sees the provisional value.
    update public.ai_usage set n=spent+pending where day=d and identity=k;
    a := public.fn_capability_execution_gate_v1(p_gate->>'p_capability',g->>'p_flag_key','public',
      g->>'p_user_ref',g->>'p_visitor',k,'ai_quota',g->>'p_budget_tier',(g->>'p_budget_limit_override')::int);
    if (a->>'allowed') is distinct from 'true' then raise sqlstate 'N1001'; end if;
    primary_gate := coalesce(primary_gate,a);
    update public.ai_usage set n=spent,
      name_holds=held||jsonb_build_object(p_ticket::text,clock_timestamp()+interval '10 minutes')
      where day=d and identity=k;
  end loop;
  return primary_gate || jsonb_build_object('hold_day',d);
exception when sqlstate 'N1001' then return a;
end;
$$;

delete from public.site_flags where key = 'lock_number_reading';
revoke all on function public.name_reading_hold_v1(uuid,jsonb,jsonb) from public, anon, authenticated;
grant execute on function public.name_reading_hold_v1(uuid,jsonb,jsonb) to service_role;
do $check$ begin
  if (select md5(pg_get_functiondef('public.name_reading_hold_v1(uuid,jsonb,jsonb)'::regprocedure))) <> '4e7e2ccd092bddb2b5280a5c576e544e'
  then raise exception 'rollback did not restore the exact live function'; end if;
end $check$;
commit;
