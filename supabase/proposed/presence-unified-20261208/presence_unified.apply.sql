-- PROPOSED — NOT APPLIED (337, 8.12.2026). DB change: requires explicit ZURIEL approval for the exact action and commit (CLAUDE.md §0.4).
-- Purpose: admin_realtime_now / admin_live_visitors read the canonical `events` stream (is_bot=false, verified, canonical classifier)
-- instead of `site_visits`, so a visitor who keeps working inside a page (calculator, cipher) stays present without a route change.
-- Same function names, same argument lists, same admin gate, same payload keys (new keys are added, none removed or renamed).
-- No new table, no new store, no client change. Cache keys move to v3 so an old payload is never served under the new meaning.
-- Rollback: presence_unified.rollback.sql restores the two definitions that are live on 8.12.2026.

create or replace function public.admin_realtime_now(p_minutes integer default 5)
returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare v_key text := 'admin_realtime_now_v3:'||p_minutes; v_payload jsonb; v_on boolean := public._analytics_cache_on();
begin
  if not exists (select 1 from public.users where id = auth.uid() and role = 'admin') then raise exception 'not authorized'; end if;
  if v_on then
    select public.analytics_cache_get_v1(v_key, 'admin_realtime_now') into v_payload;
    if v_payload is not null then return v_payload; end if;
  end if;
  with cls as materialized (
      select session_id, clean_classification from public.fn_ti_clean_classification((now() at time zone 'Asia/Jerusalem')::date - 1, (now() at time zone 'Asia/Jerusalem')::date)),
  recent as materialized (
      select e.sod_id, e.ts, e.surface, e.event_type, e.path, c.clean_classification
      from public.events e left join cls c on c.session_id = e.session_id
      where e.ts >= now() - (greatest(p_minutes, 30) || ' minutes')::interval and e.ts <= now()
        and e.sod_id is not null and not e.is_bot
        and coalesce(e.props->>'_measurement_verified','') = '2'
        and e.surface not in ('performance','arrival')
        and coalesce(c.clean_classification,'unknown') <> 'bot'),
  w as (select * from recent where ts >= now() - (p_minutes || ' minutes')::interval)
  select jsonb_build_object(
    'minutes', p_minutes,
    'source', 'events_canonical_v1',
    'now_visitors', (select count(distinct sod_id) from w),
    'now_views', (select count(*) from w where surface = 'page' and event_type = 'view'),
    'now_events', (select count(*) from w),
    'now_human', (select count(distinct sod_id) from w where clean_classification = 'human'),
    'last30_visitors', (select count(distinct sod_id) from recent where ts >= now() - interval '30 minutes'),
    'in_page_active', (select count(distinct sod_id) from w where surface in ('activity_2029','calculator_2029','calc_outcome_2029','els')),
    'top_paths', coalesce((select jsonb_agg(jsonb_build_object('path', path, 'n', n) order by n desc)
        from (select path, count(distinct sod_id) n from w where path is not null group by path order by n desc limit 5) p), '[]'::jsonb)
  ) into v_payload;
  if v_on then
    insert into public.analytics_cache(cache_key,payload,computed_at) values (v_key,v_payload,now())
    on conflict (cache_key) do update set payload=excluded.payload, computed_at=now();
  end if;
  return v_payload;
end; $function$;

create or replace function public.admin_live_visitors(p_minutes integer default 10)
returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare v_key text := 'admin_live_visitors_v3:'||p_minutes; v_payload jsonb; v_on boolean := public._analytics_cache_on();
begin
  if not exists (select 1 from public.users where id = auth.uid() and role = 'admin') then raise exception 'not authorized'; end if;
  if v_on then
    select public.analytics_cache_get_v1(v_key, 'admin_live_visitors') into v_payload;
    if v_payload is not null then return v_payload; end if;
  end if;
  with cls as materialized (
      select session_id, clean_classification from public.fn_ti_clean_classification((now() at time zone 'Asia/Jerusalem')::date - 1, (now() at time zone 'Asia/Jerusalem')::date)),
  ev as materialized (
      select e.sod_id, e.person_id, e.ts, e.surface, e.event_type, e.path, e.device, e.ref_host, c.clean_classification
      from public.events e left join cls c on c.session_id = e.session_id
      where e.ts >= now() - interval '30 minutes' and e.ts <= now()
        and e.sod_id is not null and not e.is_bot
        and coalesce(e.props->>'_measurement_verified','') = '2'
        and e.surface not in ('performance','arrival')
        and coalesce(c.clean_classification,'unknown') <> 'bot'),
  active as (select sod_id, max(ts) last_ts, min(ts) first_ts, count(*) filter (where surface = 'page' and event_type = 'view') pages, count(*) n_events,
        (array_agg(person_id order by ts desc) filter (where person_id is not null))[1] person_id
      from ev where ts >= now() - (p_minutes || ' minutes')::interval group by sod_id order by max(ts) desc limit 60),
  cur as (select distinct on (sod_id) sod_id, path, device, ref_host, surface, clean_classification from ev order by sod_id, ts desc),
  trail as (select a.sod_id, jsonb_agg(t.path order by t.ts) paths from active a
      join lateral (select path, ts from ev x where x.sod_id = a.sod_id and x.surface = 'page' and x.event_type = 'view' order by ts desc limit 6) t on true group by a.sod_id),
  acct as (select a.sod_id, u.email from active a join public.persons p on p.person_id = a.person_id join public.users u on u.id = p.account_user_id)
  select jsonb_build_object(
    'minutes', p_minutes,
    'source', 'events_canonical_v1',
    'online', (select count(*) from active),
    'returning', (select count(*) from active a where exists (select 1 from public.sod_id_registry r where r.sod_id = a.sod_id and r.first_seen < now() - (p_minutes || ' minutes')::interval)),
    'identified', (select count(*) from acct),
    'visitors', coalesce((select jsonb_agg(jsonb_build_object(
        'v', left(a.sod_id, 10), 'email', ac.email, 'device', c.device, 'path', c.path, 'referrer', c.ref_host, 'pages', a.pages, 'events', a.n_events,
        'surface', c.surface, 'class', c.clean_classification,
        'secs_ago', extract(epoch from (now() - a.last_ts))::int, 'dur', extract(epoch from (a.last_ts - a.first_ts))::int,
        'returning', exists (select 1 from public.sod_id_registry r where r.sod_id = a.sod_id and r.first_seen < now() - (p_minutes || ' minutes')::interval),
        'trail', tr.paths) order by a.last_ts desc)
      from active a left join cur c on c.sod_id = a.sod_id left join acct ac on ac.sod_id = a.sod_id left join trail tr on tr.sod_id = a.sod_id), '[]'::jsonb)
  ) into v_payload;
  if v_on then
    insert into public.analytics_cache(cache_key,payload,computed_at) values (v_key,v_payload,now())
    on conflict (cache_key) do update set payload=excluded.payload, computed_at=now();
  end if;
  return v_payload;
end; $function$;
