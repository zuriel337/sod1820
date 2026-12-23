-- PROPOSAL — NOT APPLIED. Needs ZURIEL's explicit approval (CLAUDE.md §0.4: DB / SQL / flags). Task 337, 20.12.2026.
-- Number-page AI readings (number-ai-v1) use the SAME hold / finish / ai_usage mechanism as the name readings. Nothing new is counted:
--   * name_reading_hold_v1 learns ONE more (flag, capability, key) family: lock_number_reading + ai-analyze:number + keys ending "~num:n" / "~numl:n";
--   * name_reading_finish_v1 is untouched (every key already ends with ":n");
--   * the new flag is created CLOSED (enabled = true means locked), so applying this changes nothing for any visitor until ZURIEL opens the flag.
-- The two families can never touch each other's keys: a name gate with a number key, or a number gate with a name key, is refused.
begin;
set local lock_timeout = '3s';
-- Stop unless the live function is exactly the one this proposal was written and tested against (23.12.2026).
do $guard$ begin
  if (select md5(pg_get_functiondef('public.name_reading_hold_v1(uuid,jsonb,jsonb)'::regprocedure))) <> '4e7e2ccd092bddb2b5280a5c576e544e'
  then raise exception 'name_reading_hold_v1 is not the expected live version'; end if;
end $guard$;

create or replace function public.name_reading_hold_v1(p_ticket uuid, p_gate jsonb, p_network jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  d date := (now() at time zone 'Asia/Jerusalem')::date;
  g jsonb; k text; a jsonb; primary_gate jsonb; held jsonb; pending int; spent int;
  is_number boolean;
begin
  is_number := (p_gate->>'p_flag_key') is not distinct from 'lock_number_reading';
  if p_ticket is null or p_gate is null or
     not (
       ((p_gate->>'p_flag_key') is not distinct from 'lock_name_reading' and
        coalesce(p_gate->>'p_capability','') in ('ai-analyze:name_lab','ai-analyze:name_destiny','ai-analyze:name_domain'))
       or
       (is_number and coalesce(p_gate->>'p_capability','') = 'ai-analyze:number')
     ) or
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
    -- A key belongs to exactly one family: number keys carry "~num:n" / "~numl:n", name keys never do.
    if (k ~ '~numl?:n$') is distinct from is_number then raise exception 'invalid name scope'; end if;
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

-- The new availability flag, created CLOSED. A missing flag already fails closed ("unknown_flag"); the row exists so ZURIEL can open it with one update.
insert into public.site_flags(key, enabled, mode, message)
select 'lock_number_reading', true, 'all', 'ניתוח ה־AI בדף המספר בבדיקה ופתוח כרגע למנהל בלבד.'
where not exists (select 1 from public.site_flags where key = 'lock_number_reading');

revoke all on function public.name_reading_hold_v1(uuid,jsonb,jsonb) from public, anon, authenticated;
grant execute on function public.name_reading_hold_v1(uuid,jsonb,jsonb) to service_role;
commit;
