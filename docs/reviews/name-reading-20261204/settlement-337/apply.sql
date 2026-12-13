-- Proposed, service-only. No change to the shared gate, its rates or its callers.
begin;
set local lock_timeout = '3s';
alter table public.ai_usage add column name_holds jsonb;

create function public.name_reading_hold_v1(p_ticket uuid, p_gate jsonb, p_network jsonb)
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

create function public.name_reading_finish_v1(p_ticket uuid,p_day date,p_keys text[],p_valid boolean)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare k text; deadline timestamptz;
begin
  if p_valid is null or p_ticket is null or p_day is null or coalesce(cardinality(p_keys),0) not in (1,2)
    then raise exception 'invalid settlement'; end if;
  foreach k in array p_keys loop
    select (name_holds->>p_ticket::text)::timestamptz into deadline
      from public.ai_usage where day=p_day and identity=k and right(k,2)=':n' for update;
    if deadline is null or (p_valid and deadline<=clock_timestamp()) then raise sqlstate 'N1002'; end if;
    update public.ai_usage set name_holds=name_holds-p_ticket::text,
      n=n+case when p_valid then 1 else 0 end, updated_at=now() where day=p_day and identity=k;
  end loop;
  return jsonb_build_object('settled',true,'consumed',p_valid);
exception when sqlstate 'N1002' then return jsonb_build_object('settled',false);
end;
$$;
revoke all on function public.name_reading_hold_v1(uuid,jsonb,jsonb), public.name_reading_finish_v1(uuid,date,text[],boolean) from public, anon, authenticated;
grant execute on function public.name_reading_hold_v1(uuid,jsonb,jsonb), public.name_reading_finish_v1(uuid,date,text[],boolean) to service_role;
commit;
