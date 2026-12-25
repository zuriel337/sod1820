-- ROLLBACK of 20261225100000_ai_service_budget_monthly_v1: restores the three functions exactly as they were on 25.12.2026
-- (the 31-day window 18.12.2026 .. 17.1.2027). CREATE OR REPLACE keeps owner and grants. NOT APPLIED by any tool here.
begin;

CREATE OR REPLACE FUNCTION public.ai_service_budget_hold_v1(p_ticket uuid, p_model text, p_input_chars integer, p_max_tokens integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  d date := (now() at time zone 'Asia/Jerusalem')::date;
  t0 constant date := date '2026-12-18';
  tdays constant integer := 31;          -- trial window: 2026-12-18 .. 2027-01-17 (Israeli days)
  cap_d constant integer := 1000;        -- agorot = 10 ILS / day
  cap_t constant integer := 30000;       -- agorot = 300 ILS / trial
  cap_call constant integer := 250;      -- agorot, max reservation for ONE provider call
  pr record; reserve integer; ids text[] := array['svc:ai:d','svc:ai:t']; days date[]; caps integer[] := array[cap_d, cap_t];
  i integer; spent integer; held jsonb; live jsonb; pend integer; ex record; err text;
begin
  if p_ticket is null or p_model is null or p_input_chars is null or p_input_chars < 0 or p_max_tokens is null or p_max_tokens < 1
    then raise exception 'invalid budget hold'; end if;
  if d < t0 or d >= t0 + tdays then return jsonb_build_object('allowed', false, 'error', 'service_budget_trial'); end if;
  select usd_per_m_input, usd_per_m_output, usd_to_ils into pr from public.api_pricing
    where model = p_model and valid_from <= d and (valid_until is null or valid_until >= d) order by valid_from desc limit 1;
  if not found then return jsonb_build_object('allowed', false, 'error', 'service_budget_unpriced'); end if;
  -- worst case: 1 input token per character, full max_tokens output; minimum 1 agora
  reserve := greatest(1, ceil(((p_input_chars::numeric * pr.usd_per_m_input + p_max_tokens::numeric * pr.usd_per_m_output) / 1000000) * pr.usd_to_ils * 100)::integer);
  if reserve > cap_call then return jsonb_build_object('allowed', false, 'error', 'service_budget_call_too_large', 'reserve', reserve); end if;
  days := array[d, t0];
  for i in 1..2 loop
    insert into public.ai_usage(day, identity, tier, n) values (days[i], ids[i], 'svc', 0) on conflict (day, identity) do nothing;
  end loop;
  for i in 1..2 loop
    select n, coalesce(name_holds, '{}'::jsonb) into strict spent, held from public.ai_usage where day = days[i] and identity = ids[i] for update;
    -- abandoned reservations (> 15 min, never settled) are charged at their reserve: the cap can only be conservative
    live := '{}'::jsonb;
    for ex in select key, value from jsonb_each(held) loop
      if (ex.value->>'e')::timestamptz > clock_timestamp() then live := live || jsonb_build_object(ex.key, ex.value);
      else spent := spent + coalesce((ex.value->>'c')::integer, 0); end if;
    end loop;
    select coalesce(sum((v->>'c')::integer), 0) into pend from jsonb_each(live) as j(k, v);
    update public.ai_usage set n = spent, name_holds = live, updated_at = now() where day = days[i] and identity = ids[i];
    if spent + pend + reserve > caps[i] then err := coalesce(err, case when i = 1 then 'service_budget_day' else 'service_budget_trial' end); end if;
  end loop;
  if err is not null then return jsonb_build_object('allowed', false, 'error', err); end if;
  for i in 1..2 loop
    update public.ai_usage set name_holds = name_holds || jsonb_build_object(p_ticket::text, jsonb_build_object('e', clock_timestamp() + interval '15 minutes', 'c', reserve))
      where day = days[i] and identity = ids[i];
  end loop;
  return jsonb_build_object('allowed', true, 'day', d, 'reserve', reserve);
end;
$function$;

CREATE OR REPLACE FUNCTION public.ai_service_budget_settle_v1(p_ticket uuid, p_day date, p_model text, p_outcome text, p_in integer DEFAULT NULL::integer, p_out integer DEFAULT NULL::integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  t0 constant date := date '2026-12-18';
  ids text[] := array['svc:ai:d','svc:ai:t']; days date[]; i integer; h jsonb; held jsonb; reserve integer; charge integer; pr record; settled boolean := false;
begin
  if p_ticket is null or p_day is null or p_outcome not in ('ok','not_billed','unknown') then raise exception 'invalid budget settle'; end if;
  days := array[p_day, t0];
  for i in 1..2 loop
    select coalesce(name_holds, '{}'::jsonb) into held from public.ai_usage where day = days[i] and identity = ids[i] for update;
    continue when held is null or not (held ? p_ticket::text);
    h := held -> p_ticket::text; reserve := coalesce((h->>'c')::integer, 0);
    if p_outcome = 'not_billed' then charge := 0;
    elsif p_outcome = 'ok' and p_in is not null and p_out is not null then
      select usd_per_m_input, usd_per_m_output, usd_to_ils into pr from public.api_pricing
        where model = p_model and valid_from <= p_day and (valid_until is null or valid_until >= p_day) order by valid_from desc limit 1;
      charge := case when found then ceil(((greatest(p_in,0)::numeric * pr.usd_per_m_input + greatest(p_out,0)::numeric * pr.usd_per_m_output) / 1000000) * pr.usd_to_ils * 100)::integer else reserve end;
    else charge := reserve; end if;   -- unknown outcome / no usage: charge the full reservation
    update public.ai_usage set n = n + charge, name_holds = name_holds - p_ticket::text, updated_at = now() where day = days[i] and identity = ids[i];
    settled := true;
  end loop;
  return jsonb_build_object('settled', settled, 'charged', charge);
end;
$function$;

CREATE OR REPLACE FUNCTION public.ai_service_budget_status_v1()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select jsonb_build_object(
    'day', (now() at time zone 'Asia/Jerusalem')::date,
    'day_spent_agorot', coalesce((select n from public.ai_usage where day = (now() at time zone 'Asia/Jerusalem')::date and identity = 'svc:ai:d'), 0),
    'trial_spent_agorot', coalesce((select n from public.ai_usage where day = date '2026-12-18' and identity = 'svc:ai:t'), 0),
    'cap_day_agorot', 1000, 'cap_trial_agorot', 30000);
$function$;

commit;
