-- page_views (traffic_intelligence_law v13 · VIEW TAXONOMY v6 · MUST FOUNDATION (2)) — ZURIEL 29.11.2026: prepare and test only. NOT APPLIED.
-- OWNER-ROUTING: EXTEND_EXISTING traffic_intelligence_law. No new table, store, engine or classifier.
--
-- What changes, for sessions whose first page view is at or after :cutover (a future UTC midnight, set below at approval):
--   * page_views  = page/view events only (surface='page' AND event_type='view'). A post opening that also writes content/view is ONE page.
--   * the "single view" condition of the existing bot rules v2/v3/v4 reads page_views (thresholds unchanged: v4 stays 25).
--   * two separate, separately named measures:
--       moved_page        = the session reached a second page (page_views >= 2)            — "מעבר לדף נוסף"
--       activity_evidence = an action (search, cross_search, use, save, journey, add, open, canonical compute, result select,
--                           ELS search start, share, video play) OR reading with proof (scroll, engaged_ms above the 20 s idle window,
--                           or an engagement_version 2 event with engaged_ms > 0)        — "פעילות", also on a single page
--   * engaged (ZURIEL option ב) = moved_page OR activity_evidence;  bounce = page_views <= 1 AND NOT activity_evidence.
--   * views stays as before (every event_type='view'), for compatibility.
-- What does NOT change: sessions before :cutover are computed by the v13 formula. The hourly refresh completes the final legacy
-- day once after the boundary; already-recorded earlier days stay frozen. The human/bot/unknown classification (fn_ti_clean_classification untouched),
-- the entrance definition, suspected thresholds, /stats (research_pulse_2029 already counts page/view only), GA4, blocking.
--
-- Review the same future UTC midnight in this file and #1589 step 02 before approving either.
\if :{?cutover}
\else
\set cutover 'pending-approval'
\endif
select set_config('pv6.cutover', :'cutover', false);

begin;
do $guard$
declare c timestamptz := current_setting('pv6.cutover')::timestamptz;
begin
  if c <= now() then raise exception 'cutover % must be in the future', c; end if;
  if c <> date_trunc('day', c at time zone 'UTC') at time zone 'UTC' then raise exception 'cutover % must be a UTC midnight', c; end if;
  if md5(pg_get_functiondef('public.fn_human_entrances(date,date)'::regprocedure)) <> 'dc60e1bcf2c74be8279658d8561bc043'
    then raise exception 'fn_human_entrances drifted from the reviewed live definition (dc60e1bc…); refusing'; end if;
  if md5(pg_get_functiondef('public.refresh_traffic_daily_range_v1(date,date)'::regprocedure)) <> 'b299c5feb8f8f39ecc96a9ae238b8cca'
    then raise exception 'refresh_traffic_daily_range_v1 drifted from the reviewed live definition (b299c5fe…); refusing'; end if;
  if (select proacl::text from pg_proc where oid='public.fn_human_entrances(date,date)'::regprocedure) is distinct from '{postgres=X/postgres}'
    then raise exception 'fn_human_entrances ACL is not {postgres=X/postgres}; refusing'; end if;
  if exists (select 1 from information_schema.columns where table_schema='public' and table_name='traffic_daily' and column_name in ('page_views','moved_page','activity'))
    then raise exception 'traffic_daily already has page_views/moved_page/activity; refusing (already applied?)'; end if;
  if exists (select 1 from pg_depend d where d.refobjid='public.fn_human_entrances(date,date)'::regprocedure and d.deptype='n')
    then raise exception 'an object depends on fn_human_entrances; DROP would cascade; refusing'; end if;
end $guard$;

-- traffic_daily: three additive columns. NULL = "not measured under this definition" (every day before the cutover day), never 0.
alter table public.traffic_daily add column page_views integer, add column moved_page integer, add column activity integer;
comment on column public.traffic_daily.views      is 'all view events of net entrances (page/view + content/view + other *_view), kept for compatibility; NOT pages';
comment on column public.traffic_daily.page_views is 'page/view events only (one per page opened) of net entrances; NULL before the page_views cutover';
comment on column public.traffic_daily.moved_page is 'net entrances that reached a second page (page_views >= 2); NULL before the cutover';
comment on column public.traffic_daily.activity   is 'net entrances with activity evidence (action or proven reading), also on one page; NULL before the cutover';
comment on column public.traffic_daily.engaged    is 'before the cutover: entrances with >= 2 view events of any kind (v13 legacy). From the cutover: moved_page OR activity (ZURIEL option ב, 29.11.2026)';
comment on column public.traffic_daily.bounces    is 'before the cutover: 1 view event and no interaction (legacy). From the cutover: page_views <= 1 and no activity evidence';

drop function public.fn_human_entrances(date,date);
do $create$
declare c text := quote_literal(current_setting('pv6.cutover'));
begin
execute replace($fn$
CREATE FUNCTION public.fn_human_entrances(p_from date DEFAULT NULL::date, p_to date DEFAULT NULL::date)
 RETURNS TABLE(session_id text, day date, first_ts timestamp with time zone, landing_path text, source text, device text, country text, visitor text, is_logged_in boolean, views integer, interactions integer, searches integer, engaged boolean, bounce boolean, suspected_bot boolean, classification_reason text, page_views integer, moved_page boolean, activity_evidence boolean, activity_reason text, definition_version text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  -- page_views_v6 (ZURIEL 29.11.2026, traffic_intelligence_law v13 VIEW TAXONOMY): sessions whose first page view is at or after the
  -- cutover use page/view-only page_views for engaged/bounce and for the single-view condition of rules v2/v3/v4; earlier sessions keep
  -- the exact v13 formula (historical traffic_daily rows recompute to the values recorded). views keeps every view event (compatibility).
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
      count(*) filter (where surface='page' and event_type='view'
        and props->'_measurement_verified' = '2'::jsonb
        and props->'page_views_version' = '6'::jsonb) page_views,
      count(*) filter (where surface='page' and event_type='view') all_page_views,
      count(*) filter (where event_type in ('search','cross_search','use','save','journey','add','open')) interactions,
      count(*) filter (where event_type in ('search','cross_search')) searches,
      count(*) filter (where surface='page' and event_type='engagement') engagements,
      count(*) filter (where event_type in ('search','cross_search','use','save','journey','add','open')
                          or (surface,event_type) in (('activity_2029','compute'),('activity_2029','select'),('calculator_2029','result_selected'),
                                                      ('els','operation_started'),('share','share'),('video_2029','play_requested'))) actions,
      bool_or(surface='page' and event_type='engagement'
        and props->'_measurement_verified' = '2'::jsonb
        and props->'engagement_version' = '2'::jsonb
        and (case when props->>'engaged_ms' ~ '^[0-9]+(\.[0-9]+)?$'
                  then (props->>'engaged_ms')::numeric > 0 else false end)) reading_proof,
      max(props->>'source') filter (where surface='arrival' and event_type='source') arrival_source
    from base group by session_id
  ),
  ent as (select session_id, views, page_views, all_page_views, interactions, searches, engagements, actions, coalesce(reading_proof,false) reading_proof, arrival_source
          from sess where any_bot=false and views>=1),
  land as (
    select distinct on (b.session_id)
      b.session_id, b.ts first_ts,
      coalesce(b.props->'measurement'->>'page_path', b.path) landing_path,
      coalesce(b.via, e2.arrival_source) source, b.device,
      (b.props->>'country') country, coalesce(b.person_id::text, b.sod_id) visitor,
      (b.person_id is not null) is_logged_in,
      coalesce(b.props ? 'measurement', false) landing_v2
    from base b join ent e2 using(session_id)
    where b.event_type='view'
    order by b.session_id, b.ts asc
  ),
  first_page as (
    select distinct on (session_id) session_id, ts, props, via, device, person_id, sod_id
    from base
    where surface='page' and event_type='view'
    order by session_id, ts, event_id
  ),
  eligible as (
    select f.*
    from first_page f join ent e using(session_id)
    where f.ts >= @@CUTOVER@@::timestamptz
      and f.props->'_measurement_verified' = '2'::jsonb
      and f.props->'page_views_version' = '6'::jsonb
      and e.all_page_views = e.page_views
      and not exists (
        select 1 from public.events prior
        where prior.ts < @@CUTOVER@@::timestamptz and prior.session_id = f.session_id
      )
  ),
  pre as (
    select l.session_id, coalesce(f.ts,l.first_ts) first_ts,
           case when f.ts is not null then f.props->'measurement'->>'page_path' else l.landing_path end landing_path,
           case when f.ts is not null then coalesce(f.via,e.arrival_source) else l.source end source,
           case when f.ts is not null then f.device else l.device end device,
           case when f.ts is not null then f.props->>'country' else l.country end country,
           case when f.ts is not null then coalesce(f.person_id::text,f.sod_id) else l.visitor end visitor,
           case when f.ts is not null then f.person_id is not null else l.is_logged_in end is_logged_in,
           f.ts is not null or l.landing_v2 landing_v2,
           e.views, e.page_views, e.interactions, e.searches, e.engagements, e.actions, e.reading_proof,
           f.ts is not null nd
    from ent e join land l using(session_id)
    left join eligible f using(session_id)
  ),
  joined as (
    select p.session_id, p.first_ts::date dd, p.first_ts, p.landing_path, p.source, p.device, p.country,
           p.visitor, p.is_logged_in, p.landing_v2, p.views, p.interactions, p.searches, p.page_views, p.nd,
           case when p.nd then p.page_views else p.views end v1,
           case when p.nd then p.page_views>=2 end moved_page,
           case when p.nd then (p.actions>0 or p.reading_proof) end activity_evidence,
           case when p.nd then nullif(concat_ws('+', case when p.actions>0 then 'action' end, case when p.reading_proof then 'reading' end),'') end activity_reason,
           case when p.nd then (p.page_views>=2 or p.actions>0 or p.reading_proof) else p.views>=2 end engaged,
           case when p.nd then (p.page_views<=1 and not (p.actions>0 or p.reading_proof)) else (p.views=1 and p.interactions=0) end bounce,
           p.engagements
    from pre p
  ),
  ruled as (
    select j.*,
           coalesce((
             (j.source='direct' and j.country is null and j.v1=1 and j.interactions=0 and not j.landing_v2)
             or
             (j.source='direct' and j.v1=1 and j.interactions=0
               and (j.landing_path='/numbers' or j.landing_path like '/number/%'))
             or
             (j.source='google' and not j.is_logged_in and j.v1=1 and j.interactions=0 and j.engagements=0
               and count(*) filter (where j.source='google' and not j.is_logged_in and j.v1=1 and j.interactions=0 and j.engagements=0)
                     over (partition by date_trunc('hour', j.first_ts), j.landing_path) >= 25)
           ), false) suspected_bot
    from joined j
  )
  select j.session_id, j.dd, j.first_ts, j.landing_path, j.source, j.device, j.country,
         j.visitor, j.is_logged_in, j.views, j.interactions, j.searches, j.engaged, j.bounce,
         j.suspected_bot,
         case
           when j.suspected_bot and j.source='direct' and j.country is null and j.v1=1 and j.interactions=0
                and not j.landing_v2
             then 'direct + no_country + single_view + no_interaction (rule v2 preserved)'
           when j.suspected_bot and j.source='direct' and j.v1=1 and j.interactions=0
                and (j.landing_path='/numbers' or j.landing_path like '/number/%')
             then 'direct + numeric_landing + single_view + no_interaction (rule v3)'
           when j.suspected_bot and j.source='google'
             then 'google + single_view + no_interaction + no_engagement + hourly_volume_anomaly>=25 (rule v4)'
           else null
         end,
         case when j.nd then j.page_views::integer end, j.moved_page, j.activity_evidence, j.activity_reason,
         case when j.nd then 'page_views_v6_20261129' else 'v13_legacy' end
  from ruled j;
$function$ $fn$, '@@CUTOVER@@', c);
end $create$;
revoke all on function public.fn_human_entrances(date,date) from public, anon, authenticated, service_role;

do $create2$
declare c text := quote_literal(current_setting('pv6.cutover'));
begin
execute replace($fn$
CREATE OR REPLACE FUNCTION public.refresh_traffic_daily_range_v1(p_from date, p_to date)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
 SET timezone TO 'UTC'
AS $function$
declare
  cutover constant timestamptz := @@CUTOVER@@::timestamptz;
  cutover_day constant date := cutover::date;
  last_legacy_day constant date := cutover_day - 1;
  finalize_legacy_day boolean;
  n int;
begin
  if p_from is null or p_to is null or p_from > p_to then
    raise exception 'invalid traffic refresh range';
  end if;

  -- The existing hourly job runs at :25 UTC. Its first run after midnight completes
  -- this one legacy day; updated_at is the existing marker that the row was sealed.
  finalize_legacy_day := last_legacy_day between p_from and p_to
    and now() >= cutover + interval '25 minutes'
    and not exists (select 1 from public.traffic_daily d
      where d.day = last_legacy_day and d.updated_at >= cutover);

  insert into public.traffic_daily(day,entrances,engaged,bounces,views,visitors,searches,bots,suspected,page_views,moved_page,activity,updated_at)
  select agg.d, agg.entrances, agg.engaged, agg.bounces, agg.views, agg.visitors, agg.searches,
         coalesce(bt.bots,0), agg.suspected,
         case when agg.d >= cutover_day then agg.page_views end,
         case when agg.d >= cutover_day then agg.moved_page end,
         case when agg.d >= cutover_day then agg.activity end,
         now()
  from (
    select h.day d,
      count(*) filter (where not h.suspected_bot) entrances,
      count(*) filter (where h.engaged and not h.suspected_bot) engaged,
      count(*) filter (where h.bounce and not h.suspected_bot) bounces,
      coalesce(sum(h.views) filter (where not h.suspected_bot),0) views,
      count(distinct h.visitor) filter (where not h.suspected_bot) visitors,
      coalesce(sum(h.searches) filter (where not h.suspected_bot),0) searches,
      count(*) filter (where h.suspected_bot) suspected,
      coalesce(sum(h.page_views) filter (where not h.suspected_bot),0) page_views,
      count(*) filter (where h.moved_page and not h.suspected_bot) moved_page,
      count(*) filter (where h.activity_evidence and not h.suspected_bot) activity
    from (
      select regular.*
      from public.fn_human_entrances(p_from-1,p_to+1) regular
      where regular.day between p_from and p_to
        and (regular.day <> last_legacy_day or now() < cutover)
        and (regular.day < cutover_day or regular.definition_version='page_views_v6_20261129')
      union all
      -- Keep the preceding date for visits that arrived earlier, with no event
      -- at or after the cutover available to the legacy session calculation.
      select final.*
      from public.fn_human_entrances(last_legacy_day-1,last_legacy_day) final
      where finalize_legacy_day and final.day = last_legacy_day
    ) h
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
    bots=excluded.bots, suspected=excluded.suspected,
    page_views=excluded.page_views, moved_page=excluded.moved_page, activity=excluded.activity, updated_at=now()
  where traffic_daily.day >= cutover_day
     or (finalize_legacy_day and traffic_daily.day = last_legacy_day
         and (traffic_daily.updated_at is null or traffic_daily.updated_at < cutover));

  get diagnostics n=row_count;
  return n;
end;
$function$ $fn$, '@@CUTOVER@@', c);
end $create2$;

do $verify$
begin
  if (select proacl::text from pg_proc where oid='public.fn_human_entrances(date,date)'::regprocedure) is distinct from '{postgres=X/postgres}'
    then raise exception 'ACL after create is not {postgres=X/postgres}'; end if;
  if (select pg_get_userbyid(proowner) from pg_proc where oid='public.fn_human_entrances(date,date)'::regprocedure) <> 'postgres'
    then raise exception 'owner is not postgres'; end if;
  if not (select prosecdef from pg_proc where oid='public.fn_human_entrances(date,date)'::regprocedure) then raise exception 'not SECURITY DEFINER'; end if;
  perform 1 from public.fn_human_entrances(current_date, current_date) limit 1;   -- compiles and runs
  raise notice 'page_views_v6 applied: fn_human_entrances md5 %, refresh md5 %, cutover %',
    md5(pg_get_functiondef('public.fn_human_entrances(date,date)'::regprocedure)),
    md5(pg_get_functiondef('public.refresh_traffic_daily_range_v1(date,date)'::regprocedure)), current_setting('pv6.cutover');
end $verify$;
commit;
