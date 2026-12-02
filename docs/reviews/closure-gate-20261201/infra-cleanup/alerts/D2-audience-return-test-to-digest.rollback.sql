-- PROPOSAL ONLY: NOT APPLIED, NOT RUN AGAINST SUPABASE (prepared 2.12.2026, read-only discovery with SELECT only).
-- Applies to project linswmnnkjxvweumprav ONLY after ZURIEL's exact approval of this exact file (sha256 in 00-README.md), per CLAUDE.md 0.4.
-- Every file carries an md5 guard (aborts, applies nothing) and has a matching *.rollback.sql. All statements are idempotent.
--
-- D2 ROLLBACK — restores the exact previous command of cron job ti-post-37034-daily-watch (read from production 2.12.2026, md5 ae327e8b102b27547f157e34e38c2ed9, 12921 chars).
-- GUARD: the stored command must be the D2 one (b45f26ee40ce7f9d9b1719f7b86288d4) or already the original (ae327e8b102b27547f157e34e38c2ed9). After the restore the md5 is checked again.
begin;
set local lock_timeout = '5s';
set local statement_timeout = '60s';

do $d2r$
declare
  v_job bigint;
  v_cur text;
begin
  select jobid, command into v_job, v_cur from cron.job where jobname = 'ti-post-37034-daily-watch';
  if v_job is null then raise exception 'D2 rollback guard: cron job not found: nothing changed'; end if;
  if md5(v_cur) = 'ae327e8b102b27547f157e34e38c2ed9' then
    raise notice 'D2 rollback: already the original command; nothing to do';
    return;
  end if;
  if md5(v_cur) <> 'b45f26ee40ce7f9d9b1719f7b86288d4' then
    raise exception 'D2 rollback guard: command md5 % is neither the D2 one (b45f26ee40ce7f9d9b1719f7b86288d4) nor the original (ae327e8b102b27547f157e34e38c2ed9): nothing changed', md5(v_cur);
  end if;
  perform cron.alter_job(job_id := v_job, command := $orig_cron55$
DO $watch$
DECLARE
  v_mode text := coalesce(nullif(current_setting('sod.post_watch_mode',true),''),'daily');
  v_now timestamptz := now();
  v_day date;
  v_key text;
  v_report jsonb;
  v_previous jsonb;
  v_body text;
  v_email text;
  v_user uuid;
  v_target text;
  v_notice uuid;
  v_send jsonb;
  v_accepted boolean := false;
  v_enqueued boolean := false;
BEGIN
  -- Existing Traffic Intelligence projection only. Never publishes or changes the post.
  IF v_mode NOT IN ('daily','preview','baseline') THEN RAISE EXCEPTION 'Unsupported post-watch mode'; END IF;
  IF v_mode='daily' THEN
    IF extract(hour from (v_now at time zone 'Asia/Jerusalem'))<>9 THEN RETURN; END IF;
    v_day := (v_now at time zone 'Asia/Jerusalem')::date-1;
    IF v_day<date '2026-09-07' THEN RETURN; END IF;
  ELSE
    v_day := coalesce(nullif(current_setting('sod.post_watch_day',true),'')::date,(v_now at time zone 'Asia/Jerusalem')::date);
    IF v_day<date '2026-09-06' OR v_day>(v_now at time zone 'Asia/Jerusalem')::date THEN RAISE EXCEPTION 'Invalid preview day'; END IF;
  END IF;
  IF NOT pg_try_advisory_xact_lock(hashtextextended('ti-post-37034-daily-watch',0)) THEN RETURN; END IF;
  v_key := 'ti_post_watch:37034:'||v_mode||':'||v_day::text;
  IF v_mode<>'preview' AND EXISTS(select 1 from public.user_notifications where dedupe_key=v_key) THEN RETURN; END IF;
  PERFORM set_config('statement_timeout','30000',true);

  WITH p AS MATERIALIZED (
    select slug,date as published_at,md5(content) as content_hash,
      greatest(date,v_day::timestamp at time zone 'Asia/Jerusalem') as from_ts,
      least(v_now,(v_day+1)::timestamp at time zone 'Asia/Jerusalem') as to_ts
    from public.posts where id=5098 and wp_id=37034
  ), operators AS MATERIALIZED (
    select distinct e.sod_id,e.person_id from public.events e,p
    where e.ts>=p.published_at and e.ts<p.to_ts and e.path='/editor/'||p.slug
  ), pv AS MATERIALIZED (
    select e.*,
      (exists(select 1 from public.analytics_excluded_visitors x where x.visitor_id=e.sod_id)
       or exists(select 1 from operators o where (o.sod_id is not null and o.sod_id=e.sod_id) or (o.person_id is not null and o.person_id=e.person_id))) as excluded
    from public.events e,p
    where e.ts>=p.from_ts and e.ts<p.to_ts and e.event_type='view'
      and trim(trailing '/' from split_part(split_part(e.path,'?',1),'#',1))='/'||p.slug
  ), clean AS MATERIALIZED (
    select c.* from p cross join lateral public.fn_ti_clean_classification(p.from_ts::date,(p.to_ts-interval '1 microsecond')::date) c
  ), legacy AS MATERIALIZED (
    select h.session_id,h.visitor,h.source,h.landing_path,h.suspected_bot from p
    cross join lateral public.fn_human_entrances(p.from_ts::date,(p.to_ts-interval '1 microsecond')::date) h
  ), observed AS MATERIALIZED (
    select pv.*,coalesce(h.visitor,pv.person_id::text,pv.sod_id) as visitor_key,
      case when pv.is_bot then 'bot' else coalesce(c.clean_classification,'unknown') end as classification,
      h.source,h.landing_path
    from pv left join clean c using(session_id) left join legacy h using(session_id)
  ), audience AS MATERIALIZED (
    select * from observed where not excluded
  ), visitors AS MATERIALIZED (
    select visitor_key,array_agg(distinct sod_id) filter(where sod_id is not null) as sod_ids,
      array_agg(distinct person_id) filter(where person_id is not null) as person_ids,
      bool_or(classification='human') as human_today
    from audience where visitor_key is not null group by visitor_key
  ), history AS MATERIALIZED (
    select v.*,z.first_prior,z.last_prior,z.first_post
    from visitors v cross join p
    left join lateral (
      select min(ev.ts) filter(where ev.ts<p.published_at) as first_prior,
        max(ev.ts) filter(where ev.ts<p.published_at) as last_prior,
        min(ev.ts) filter(where ev.ts>=p.published_at and trim(trailing '/' from split_part(split_part(ev.path,'?',1),'#',1))='/'||p.slug) as first_post
      from (
        select e.ts,e.path from public.events e
        where e.sod_id=any(v.sod_ids) and e.ts<p.to_ts and e.event_type='view' and not coalesce(e.is_bot,false) and e.path !~ '^/(editor|admin)(/|$)'
        union all
        select e.ts,e.path from public.events e
        where e.person_id=any(v.person_ids) and e.ts<p.to_ts and e.event_type='view' and not coalesce(e.is_bot,false) and e.path !~ '^/(editor|admin)(/|$)'
      ) ev
    ) z on true
  ), post_actions AS MATERIALIZED (
    select e.session_id,
      coalesce(sum(case when e.event_type='engagement' and e.props->>'engaged_ms' ~ '^[0-9]+([.][0-9]+)?$' then (e.props->>'engaged_ms')::numeric else 0 end),0) as dwell_ms,
      count(*) filter(where e.event_type in ('share','share_story')) as share_actions
    from public.events e,p
    where e.ts>=p.from_ts and e.ts<p.to_ts
      and trim(trailing '/' from split_part(split_part(e.path,'?',1),'#',1))='/'||p.slug
      and e.session_id in (select session_id from audience where classification='human')
    group by e.session_id
  )
  SELECT jsonb_build_object(
    'experiment','post_37034_community_return_observation_v1','owner','traffic_intelligence',
    'post_id',5098,'wp_id',37034,'slug',p.slug,'report_date',v_day,'mode',v_mode,
    'timezone','Asia/Jerusalem','window_start',p.from_ts,'window_end',p.to_ts,'computed_at',v_now,
    'partial_day',p.from_ts>(v_day::timestamp at time zone 'Asia/Jerusalem') or p.to_ts<((v_day+1)::timestamp at time zone 'Asia/Jerusalem'),
    'content_hash',p.content_hash,'classifier_version','clean_traffic_foundation_v1',
    'raw_views',(select count(*) from observed),
    'excluded_views',(select count(*) from observed where excluded),
    'audience_views',(select count(*) from audience),
    'audience_sessions',(select count(distinct session_id) from audience),
    'observed_identifiers',(select count(distinct visitor_key) from audience),
    'human_sessions',(select count(distinct session_id) from audience where classification='human'),
    'human_identifiers',(select count(distinct visitor_key) from audience where classification='human'),
    'unknown_sessions',(select count(distinct session_id) from audience where classification='unknown'),
    'bot_sessions',(select count(distinct session_id) from audience where classification='bot'),
    'views_without_session',(select count(*) from audience where session_id is null),
    'human_known_before_publication',(select count(*) from history where human_today and first_prior is not null),
    'human_known_30_days_before_publication',(select count(*) from history where human_today and first_prior<=p.published_at-interval '30 days'),
    'human_dormant_14_days_before_publication',(select count(*) from history where human_today and last_prior<=p.published_at-interval '14 days'),
    'human_repeat_post_on_later_day',(select count(*) from history where human_today and (first_post at time zone 'Asia/Jerusalem')::date<v_day),
    'post_dwell_15s_human_sessions',(select count(*) from post_actions where dwell_ms>=15000),
    'post_share_actions_human',(select coalesce(sum(share_actions),0) from post_actions),
    'human_arrived_from_another_site_page',(select count(distinct session_id) from audience where classification='human' and trim(trailing '/' from split_part(landing_path,'?',1))<>'/'||p.slug),
    'site_entrance_sources',(select coalesce(jsonb_agg(to_jsonb(s)),'[]'::jsonb) from (select coalesce(source,'unknown_origin') as source,classification,count(distinct session_id) as sessions from audience group by source,classification order by classification,source) s),
    'latest_site_event_in_window',(select max(e.ts) from public.events e where e.ts>=p.from_ts and e.ts<p.to_ts),
    'historical_coverage_begins','2026-07-08T00:56:32.60282Z',
    'promotion_note','User-reported single promotion on 2026-09-06; this monitor never sends community broadcasts.',
    'limitations',jsonb_build_array('Observed identifiers are not guaranteed unique people.','Prior website history is not proof of membership in the old community.','Historical identity continuity may be lost after cookie/device changes.','Direct is not proof of organic or returning traffic.','Canonical classifier is session-based with its existing UTC-date interface; page counts use exact Israel-day timestamps.','Returning/dormant baseline uses views strictly before publication, never the current arrival event.','Changes to the article on 2026-09-07 are a confounder; this is observational, not a controlled A/B test.')
  ) INTO v_report FROM p;

  IF v_report IS NULL THEN RAISE EXCEPTION 'Post identity not found'; END IF;
  IF (v_report->>'raw_views')::bigint<>(v_report->>'audience_views')::bigint+(v_report->>'excluded_views')::bigint THEN RAISE EXCEPTION 'View accounting mismatch'; END IF;
  IF (v_report->>'audience_sessions')::bigint<>(v_report->>'human_sessions')::bigint+(v_report->>'unknown_sessions')::bigint+(v_report->>'bot_sessions')::bigint THEN RAISE EXCEPTION 'Session classification mismatch'; END IF;

  v_body := format(E'מבחן חזרת קהל — עמך ישראל\nתאריך: %s | %s\n\nצפיות בעמוד: %s | ביקורים: %s | מזהים ייחודיים: %s\nביקורים עם ראיה אנושית: %s (%s מזהים); לא מסווגים: %s; בוטים: %s.\n\nמתוך המזהים עם ראיה אנושית: %s נראו לפני הפרסום; %s מוכרים מלפני יותר מ־30 יום; %s לא נצפו ב־14 הימים שלפני הפרסום.\nחזרו לפוסט ביום נוסף: %s מזהים.\nקריאה של 15 שניות לפחות: %s ביקורים; לחיצות שיתוף מתועדות: %s.\n\nהוחרגו %s צפיות של עריכה או מזהים מוחרגים; צפיות גולמיות: %s.\nהיסטוריית הזיהוי מתחילה ב־8.7.2026. זהו סימן לחזרת מבקרים, לא הוכחת חברות בקהילה הישנה. המעקב לא שולח פרסום נוסף לקהילה.',
    to_char(v_day,'DD.MM.YYYY'),case when (v_report->>'partial_day')::boolean then 'יום חלקי; עד '||to_char((v_report->>'window_end')::timestamptz at time zone 'Asia/Jerusalem','HH24:MI') else 'יום מלא, שעון ישראל' end,
    v_report->>'audience_views',v_report->>'audience_sessions',v_report->>'observed_identifiers',
    v_report->>'human_sessions',v_report->>'human_identifiers',v_report->>'unknown_sessions',v_report->>'bot_sessions',
    v_report->>'human_known_before_publication',v_report->>'human_known_30_days_before_publication',v_report->>'human_dormant_14_days_before_publication',
    v_report->>'human_repeat_post_on_later_day',v_report->>'post_dwell_15s_human_sessions',v_report->>'post_share_actions_human',v_report->>'excluded_views',v_report->>'raw_views');
  select payload into v_previous from public.analytics_cache where cache_key='ti_post_watch:37034:daily:'||(v_day-1)::text;
  IF v_previous is not null and not coalesce((v_report->>'partial_day')::boolean,true) and not coalesce((v_previous->>'partial_day')::boolean,true) THEN
    v_body := v_body||format(E'\nלעומת היום הקודם: צפיות %s→%s; מזהים עם ראיה אנושית %s→%s.',v_previous->>'audience_views',v_report->>'audience_views',v_previous->>'human_identifiers',v_report->>'human_identifiers');
  END IF;
  IF v_report->>'latest_site_event_in_window' IS NULL THEN v_body:=E'אזהרת מדידה: לא נמצאו אירועי אתר בחלון. אין לפרש את האפסים כחוסר עניין.\n'||v_body; END IF;
  v_report := v_report||jsonb_build_object('message',v_body);
  insert into public.analytics_cache(cache_key,payload,computed_at) values(v_key,v_report,v_now)
    on conflict(cache_key) do update set payload=excluded.payload,computed_at=excluded.computed_at;
  IF v_mode='preview' THEN RETURN; END IF;

  select a.target,u.id into v_email,v_user from public.admin_notify a join auth.users u on lower(u.email)=lower(a.target)
    where a.channel='email' and a.enabled limit 1;
  IF v_user IS NULL THEN RAISE EXCEPTION 'No uniquely resolved configured admin inbox'; END IF;
  insert into public.user_notifications(user_id,email,kind,title,body,link,source_topic,source_ref,channels_sent,dedupe_key)
    values(v_user,v_email,'post_watch_daily','מבחן חזרת קהל — עמך ישראל',v_body,'/amcha-israel-party-melech-hamashiach','traffic_intelligence','post:37034:'||v_mode||':'||v_day::text,array['in_app'],v_key)
    on conflict(dedupe_key) where dedupe_key is not null do nothing returning id into v_notice;
  IF v_notice IS NULL THEN RETURN; END IF;
  select target into v_target from public.admin_notify where channel='whatsapp' and enabled and target ~ '^[0-9]+@c\.us$' limit 1;
  IF v_target IS NOT NULL THEN
    insert into public.bot_outbox(done_key,bot,chat_id,reply) values ('ti-watch:'||v_key||':'||v_target,'system',v_target,v_body) on conflict (done_key) do nothing;
    v_enqueued:=FOUND;
    v_accepted:=false;
    NULL;
  END IF;
  -- Store acceptance, not an invented delivery receipt; no address/token/raw transport error is retained.
  update public.analytics_cache set payload=payload||jsonb_build_object('notification_id',v_notice,'delivery',jsonb_build_object('in_app_created',true,'whatsapp_target_configured',v_target is not null,'whatsapp_enqueued',v_enqueued,'provider_accepted',false,'http_status',null,'delivery_receipt_confirmed',false)) where cache_key=v_key;
END;
$watch$;
$orig_cron55$);
  select command into v_cur from cron.job where jobid = v_job;
  if md5(v_cur) <> 'ae327e8b102b27547f157e34e38c2ed9' then raise exception 'D2 rollback check failed: restored md5 %: nothing is committed', md5(v_cur); end if;
end
$d2r$;
commit;
