-- ROLLBACK for presence_community_d15.apply.sql: restores the D13 admin_realtime_now (live md5 f39fa6b96c036cb03b99e21fbb056835 after D13, 9.12.2026).
begin;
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

do $post$ begin if md5(pg_get_functiondef('public.admin_realtime_now(integer)'::regprocedure)) <> 'f39fa6b96c036cb03b99e21fbb056835' then raise exception 'rollback fingerprint mismatch (compare semantically before accepting)'; end if; end $post$;
commit;
