-- Rollback of page_views_v6 (PROPOSAL.sql): restores the exact live v13 definitions (fixtures, md5 dc60e1bc… and b299c5fe…) and drops
-- the three additive traffic_daily columns only while all three are empty. Legacy columns are untouched (they were computed by the v13 formula for every pre-cutover day).
-- usage (from this folder): psql -v ON_ERROR_STOP=1 -f ROLLBACK.sql
begin;
set local lock_timeout = '5s';
do $g$ begin
  if not exists (select 1 from information_schema.columns where table_schema='public' and table_name='traffic_daily' and column_name='page_views')
    then raise exception 'page_views_v6 is not applied; nothing to roll back'; end if;
  if position('page_views_v6_20261129' in pg_get_functiondef('public.fn_human_entrances(date,date)'::regprocedure)) = 0
    then raise exception 'fn_human_entrances is not the page_views_v6 definition; refusing'; end if;
end $g$;
drop function public.fn_human_entrances(date,date);
CREATE OR REPLACE FUNCTION public.fn_human_entrances(p_from date DEFAULT NULL::date, p_to date DEFAULT NULL::date)
 RETURNS TABLE(session_id text, day date, first_ts timestamp with time zone, landing_path text, source text, device text, country text, visitor text, is_logged_in boolean, views integer, interactions integer, searches integer, engaged boolean, bounce boolean, suspected_bot boolean, classification_reason text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  -- v2_source_fix_20261124 (traffic_intelligence_law v11, implementation only): source falls back to the session's
  -- arrival/source token (the v2 envelope refuses p_via); rule v2 needs collected country evidence (non-v2 landing);
  -- suspected_bot is never NULL, so raw = net + suspected. Pre-15.11 output verified identical (65,989 sessions).
  with base as (
    select e.* from public.events e
    where e.session_id is not null
      and (p_from is null or e.ts::date >= p_from)
      and (p_to   is null or e.ts::date <= p_to)
  ),
  sess as (
    select session_id,
      bool_or(is_bot) any_bot,
      count(*) filter (where event_type='view') views,
      count(*) filter (where event_type in ('search','cross_search','use','save','journey','add','open')) interactions,
      count(*) filter (where event_type in ('search','cross_search')) searches,
      count(*) filter (where surface='page' and event_type='engagement') engagements,
      max(props->>'source') filter (where surface='arrival' and event_type='source') arrival_source
    from base group by session_id
  ),
  ent as (select session_id, views, interactions, searches, engagements, arrival_source from sess where any_bot=false and views>=1),
  land as (
    select distinct on (b.session_id)
      b.session_id, b.ts first_ts,
      -- #1461: measurement v2 stores a privacy LABEL in events.path ('/number/:value') and the
      -- projected public identity in props.measurement.page_path ('/number/104'). Use the
      -- identity when present so entity demand / Metatron / Raziel see v2 landings again.
      -- Verified live 20.11.2026 over 30d: suspected_bot unchanged for 6,207/6,207 sessions.
      coalesce(b.props->'measurement'->>'page_path', b.path) landing_path,
      coalesce(b.via, e2.arrival_source) source, b.device,
      (b.props->>'country') country, coalesce(b.person_id::text, b.sod_id) visitor,
      (b.person_id is not null) is_logged_in,
      coalesce(b.props ? 'measurement', false) landing_v2
    from base b join ent e2 using(session_id)
    where b.event_type='view'
    order by b.session_id, b.ts asc
  ),
  joined as (
    select l.session_id, l.first_ts::date dd, l.first_ts, l.landing_path, l.source, l.device, l.country,
           l.visitor, l.is_logged_in, l.landing_v2, e.views, e.interactions, e.searches,
           (e.views>=2) engaged, (e.views=1 and e.interactions=0) bounce,
           coalesce((
             (l.source='direct' and l.country is null and e.views=1 and e.interactions=0 and not l.landing_v2)
             or
             (l.source='direct' and e.views=1 and e.interactions=0
               and (l.landing_path='/numbers' or l.landing_path like '/number/%'))
             or
             (l.source='google' and not l.is_logged_in and e.views=1 and e.interactions=0 and e.engagements=0
               and count(*) filter (where l.source='google' and not l.is_logged_in and e.views=1 and e.interactions=0 and e.engagements=0)
                     over (partition by date_trunc('hour', l.first_ts), l.landing_path) >= 25)
           ), false) suspected_bot
    from ent e join land l using(session_id)
  )
  select j.session_id, j.dd, j.first_ts, j.landing_path, j.source, j.device, j.country,
         j.visitor, j.is_logged_in, j.views, j.interactions, j.searches, j.engaged, j.bounce,
         j.suspected_bot,
         case
           when j.suspected_bot and j.source='direct' and j.country is null and j.views=1 and j.interactions=0
                and not j.landing_v2
             then 'direct + no_country + single_view + no_interaction (rule v2 preserved)'
           when j.suspected_bot and j.source='direct' and j.views=1 and j.interactions=0
                and (j.landing_path='/numbers' or j.landing_path like '/number/%')
             then 'direct + numeric_landing + single_view + no_interaction (rule v3)'
           when j.suspected_bot and j.source='google'
             then 'google + single_view + no_interaction + no_engagement + hourly_volume_anomaly>=25 (rule v4)'
           else null
         end
  from joined j;
$function$
revoke all on function public.fn_human_entrances(date,date) from public, anon, authenticated, service_role;
CREATE OR REPLACE FUNCTION public.refresh_traffic_daily_range_v1(p_from date, p_to date)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  n int;
begin
  if p_from is null or p_to is null or p_from > p_to then
    raise exception 'invalid traffic refresh range';
  end if;

  insert into public.traffic_daily(day,entrances,engaged,bounces,views,visitors,searches,bots,suspected,updated_at)
  select agg.d, agg.entrances, agg.engaged, agg.bounces, agg.views, agg.visitors, agg.searches,
         coalesce(bt.bots,0), agg.suspected, now()
  from (
    select h.day d,
      count(*) filter (where not h.suspected_bot) entrances,
      count(*) filter (where h.engaged and not h.suspected_bot) engaged,
      count(*) filter (where h.bounce and not h.suspected_bot) bounces,
      coalesce(sum(h.views) filter (where not h.suspected_bot),0) views,
      count(distinct h.visitor) filter (where not h.suspected_bot) visitors,
      coalesce(sum(h.searches) filter (where not h.suspected_bot),0) searches,
      count(*) filter (where h.suspected_bot) suspected
    from public.fn_human_entrances(p_from-1,p_to+1) h
    where h.day between p_from and p_to
    group by h.day
  ) agg
  left join (
    select ev.ts::date d, count(distinct ev.session_id) bots
    from public.events ev
    where ev.is_bot and ev.ts::date between p_from and p_to
    group by ev.ts::date
  ) bt on bt.d=agg.d
  on conflict(day) do update set
    entrances=excluded.entrances, engaged=excluded.engaged, bounces=excluded.bounces,
    views=excluded.views, visitors=excluded.visitors, searches=excluded.searches,
    bots=excluded.bots, suspected=excluded.suspected, updated_at=now();

  get diagnostics n=row_count;
  return n;
end;
$function$
lock table public.traffic_daily in access exclusive mode;
do $history$
begin
  if not exists (select 1 from public.traffic_daily
    where page_views is not null or moved_page is not null or activity is not null) then
    alter table public.traffic_daily drop column page_views, drop column moved_page, drop column activity;
  else
    raise notice 'page_views_v6 summaries retained; the restored writer leaves these values frozen';
  end if;
end $history$;
comment on column public.traffic_daily.views is null;
comment on column public.traffic_daily.engaged is null;
comment on column public.traffic_daily.bounces is null;
do $v$ begin
  if md5(pg_get_functiondef('public.fn_human_entrances(date,date)'::regprocedure)) <> 'dc60e1bcf2c74be8279658d8561bc043' then raise exception 'rollback md5 mismatch (fn_human_entrances)'; end if;
  if md5(pg_get_functiondef('public.refresh_traffic_daily_range_v1(date,date)'::regprocedure)) <> 'b299c5feb8f8f39ecc96a9ae238b8cca' then raise exception 'rollback md5 mismatch (refresh)'; end if;
  if (select proacl::text from pg_proc where oid='public.fn_human_entrances(date,date)'::regprocedure) is distinct from '{postgres=X/postgres}' then raise exception 'rollback ACL mismatch'; end if;
end $v$;
commit;

