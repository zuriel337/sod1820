-- ROLLBACK for presence_unified.apply.sql — restores the two definitions live on 8.12.2026 (read from pg_get_functiondef). NOT APPLIED.
create or replace function public.admin_realtime_now(p_minutes integer default 5)
returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare v_key text := 'admin_realtime_now_v2:'||p_minutes; v_payload jsonb; v_on boolean := public._analytics_cache_on();
begin
  if not exists (select 1 from public.users where id = auth.uid() and role = 'admin') then raise exception 'not authorized'; end if;
  if v_on then
    select public.analytics_cache_get_v1(v_key, 'admin_realtime_now') into v_payload;
    if v_payload is not null then return v_payload; end if;
  end if;
  with bots as (select left(visitor, 9) as sig from site_visits
      where ts >= now() - interval '24 hours' and visitor is not null group by 1 having count(distinct visitor) >= 2),
  recent as (select * from site_visits where ts >= now() - (p_minutes || ' minutes')::interval and visitor is not null
      and left(visitor, 9) not in (select sig from bots))
  select jsonb_build_object(
    'minutes', p_minutes,
    'now_visitors', (select count(distinct visitor) from recent),
    'now_views', (select count(*) from recent),
    'last30_visitors', (select count(distinct visitor) from site_visits s where s.ts >= now() - interval '30 minutes'
        and s.visitor is not null and left(s.visitor, 9) not in (select sig from bots)),
    'top_paths', coalesce((select jsonb_agg(jsonb_build_object('path', path, 'n', n) order by n desc)
      from (select path, count(distinct visitor) as n from recent group by path order by n desc limit 5) p), '[]'::jsonb)
  ) into v_payload;
  if v_on then
    insert into public.analytics_cache(cache_key,payload,computed_at) values (v_key,v_payload,now())
    on conflict (cache_key) do update set payload=excluded.payload, computed_at=now();
  end if;
  return v_payload;
end; $function$;

create or replace function public.admin_live_visitors(p_minutes integer default 10)
returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare v_key text := 'admin_live_visitors_v2:'||p_minutes; v_payload jsonb; v_on boolean := public._analytics_cache_on();
begin
  if not exists (select 1 from public.users where id = auth.uid() and role = 'admin') then raise exception 'not authorized'; end if;
  if v_on then
    select public.analytics_cache_get_v1(v_key, 'admin_live_visitors') into v_payload;
    if v_payload is not null then return v_payload; end if;
  end if;
  with bots as (select left(visitor, 9) as sig from site_visits
      where ts >= now() - interval '24 hours' and visitor is not null group by 1 having count(distinct visitor) >= 2),
  idmap as (select visitor, email from visitor_identity where email is not null),
  active as (select visitor, max(ts) as last_ts, min(ts) as first_ts, count(*) as pages from site_visits
      where ts >= now() - (p_minutes || ' minutes')::interval and visitor is not null and left(visitor, 9) not in (select sig from bots)
      group by visitor order by max(ts) desc limit 60),
  cur as (select distinct on (visitor) visitor, path, referrer, device from site_visits
      where ts >= now() - (p_minutes || ' minutes')::interval and visitor is not null order by visitor, ts desc),
  trail as (select a.visitor, jsonb_agg(t.path order by t.ts) as paths from active a
      join lateral (select path, ts from site_visits s where s.visitor = a.visitor and s.ts >= now() - interval '30 minutes'
        order by ts desc limit 6) t on true group by a.visitor)
  select jsonb_build_object(
    'minutes', p_minutes,
    'online', (select count(*) from active),
    'returning', (select count(*) from active a where exists (select 1 from site_visits s where s.visitor = a.visitor
        and s.ts < now() - (p_minutes || ' minutes')::interval and s.ts >= now() - interval '30 days')),
    'identified', (select count(*) from active a where exists (select 1 from idmap im where im.visitor = a.visitor)),
    'visitors', coalesce((select jsonb_agg(jsonb_build_object(
        'v', left(a.visitor, 10), 'email', im.email, 'device', c.device, 'path', c.path, 'referrer', c.referrer, 'pages', a.pages,
        'secs_ago', extract(epoch from (now() - a.last_ts))::int, 'dur', extract(epoch from (a.last_ts - a.first_ts))::int,
        'returning', exists (select 1 from site_visits s where s.visitor = a.visitor
            and s.ts < now() - (p_minutes || ' minutes')::interval and s.ts >= now() - interval '30 days'),
        'trail', tr.paths) order by a.last_ts desc)
      from active a left join cur c on c.visitor = a.visitor left join idmap im on im.visitor = a.visitor left join trail tr on tr.visitor = a.visitor
    ), '[]'::jsonb)
  ) into v_payload;
  if v_on then
    insert into public.analytics_cache(cache_key,payload,computed_at) values (v_key,v_payload,now())
    on conflict (cache_key) do update set payload=excluded.payload, computed_at=now();
  end if;
  return v_payload;
end; $function$;
