-- APPLIED to the live database on 25.12.2026 with ZURIEL's approval (migration ai_service_budget_monthly_v1). Kept as the record of what ran.
-- Today the AI service budget is a 31-day window: from 18.1.2027 every paid AI call is refused (service_budget_trial).
-- This replaces the window by a calendar-month cap with no end date. Unchanged: 10 ILS per day, 250 agorot per single call,
-- prices from api_pricing, fail-closed, grants. The period cap stays 300 ILS, now per Israeli calendar month.
-- Return keys and error codes are unchanged, so no server or site deploy is needed. The month's counter starts at zero.
-- Rollback: ..._ROLLBACK.sql (the exact functions of 25.12.2026).
begin;

do $guard$
declare f record; got text;
begin
  for f in select * from (values
    ('public.ai_service_budget_hold_v1(uuid,text,integer,integer)', '5e80ec28bc8ee8dc368fdd1a2303cf8f', '26e7f428dc56099a39f17364647c0f77'),
    ('public.ai_service_budget_settle_v1(uuid,date,text,text,integer,integer)', 'cf800a67182aad198f5d043bc87d15a7', '5b161561c1ec6f83ede940620348d6be'),
    ('public.ai_service_budget_status_v1()', 'cc68054602ae976be9f3a7f6badec952', '61600adb51c3e9b02551d1f2e4fbc7d5')) as v(sig, before_md5, after_md5)
  loop
    got := md5(pg_get_functiondef(f.sig::regprocedure));
    if got not in (f.before_md5, f.after_md5) then
      raise exception 'ai budget monthly: % differs from the reviewed definition (md5 %), nothing changed', f.sig, got;
    end if;
  end loop;
end $guard$;

CREATE OR REPLACE FUNCTION public.ai_service_budget_hold_v1(p_ticket uuid, p_model text, p_input_chars integer, p_max_tokens integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  d date := (now() at time zone 'Asia/Jerusalem')::date;
  m date;                                -- first day of the Israeli calendar month; no end date
  cap_d constant integer := 1000;        -- agorot = 10 ILS / day
  cap_t constant integer := 30000;       -- agorot = 300 ILS / calendar month
  cap_call constant integer := 250;      -- agorot, max reservation for ONE provider call
  pr record; reserve integer; ids text[] := array['svc:ai:d','svc:ai:m']; days date[]; caps integer[] := array[cap_d, cap_t];
  i integer; spent integer; held jsonb; live jsonb; pend integer; ex record; err text;
begin
  if p_ticket is null or p_model is null or p_input_chars is null or p_input_chars < 0 or p_max_tokens is null or p_max_tokens < 1
    then raise exception 'invalid budget hold'; end if;
  m := date_trunc('month', d)::date;
  select usd_per_m_input, usd_per_m_output, usd_to_ils into pr from public.api_pricing
    where model = p_model and valid_from <= d and (valid_until is null or valid_until >= d) order by valid_from desc limit 1;
  if not found then return jsonb_build_object('allowed', false, 'error', 'service_budget_unpriced'); end if;
  -- worst case: 1 input token per character, full max_tokens output; minimum 1 agora
  reserve := greatest(1, ceil(((p_input_chars::numeric * pr.usd_per_m_input + p_max_tokens::numeric * pr.usd_per_m_output) / 1000000) * pr.usd_to_ils * 100)::integer);
  if reserve > cap_call then return jsonb_build_object('allowed', false, 'error', 'service_budget_call_too_large', 'reserve', reserve); end if;
  days := array[d, m];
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
  ids text[] := array['svc:ai:d','svc:ai:m']; days date[]; i integer; h jsonb; held jsonb; reserve integer; charge integer; pr record; settled boolean := false;
begin
  if p_ticket is null or p_day is null or p_outcome not in ('ok','not_billed','unknown') then raise exception 'invalid budget settle'; end if;
  days := array[p_day, date_trunc('month', p_day)::date];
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
    'trial_spent_agorot', coalesce((select n from public.ai_usage where day = date_trunc('month', now() at time zone 'Asia/Jerusalem')::date and identity = 'svc:ai:m'), 0),
    'cap_day_agorot', 1000, 'cap_trial_agorot', 30000);
$function$;

commit;
