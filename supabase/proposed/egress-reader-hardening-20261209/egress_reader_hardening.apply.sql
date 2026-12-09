-- PROPOSAL — NOT APPLIED. Egress reader hardening + alert de-duplication (ZURIEL approval 9.12.2026: prepare and test in a temporary environment only).
-- Pins the live definitions read on 9.12.2026 (fn_storage_egress_observed_24h md5 74ed23314e92795b5bf393cb7695a065, fn_health_watch md5 e3250014e79df3850b708aaedfd69e48). Owner, SECURITY DEFINER, search_path and ACL are kept by CREATE OR REPLACE.
-- No cron, threshold, automation, bot-watchdog or data change. Rollback: egress_reader_hardening.rollback.sql.
BEGIN;
DO $guard$
begin
  if md5(pg_get_functiondef('public.fn_storage_egress_observed_24h(timestamptz)'::regprocedure)) <> '74ed23314e92795b5bf393cb7695a065' then
    raise exception 'fn_storage_egress_observed_24h is not the expected definition (md5 %): stop, re-read the live definition', md5(pg_get_functiondef('public.fn_storage_egress_observed_24h(timestamptz)'::regprocedure));
  end if;
  if md5(pg_get_functiondef('public.fn_health_watch()'::regprocedure)) <> 'e3250014e79df3850b708aaedfd69e48' then
    raise exception 'fn_health_watch is not the expected definition (md5 %): stop, re-read the live definition', md5(pg_get_functiondef('public.fn_health_watch()'::regprocedure));
  end if;
end
$guard$;

CREATE OR REPLACE FUNCTION public.fn_storage_egress_observed_24h(p_at timestamp with time zone DEFAULT now())
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO 'public', 'pg_temp'
AS $function$
with bounds as (
  select date_trunc('hour', p_at at time zone 'UTC') at time zone 'UTC' as until
), hours as (
  select h as window_start, h + interval '1 hour' as window_end
  from bounds, lateral generate_series(until - interval '24 hours', until - interval '1 hour', interval '1 hour') h
), parsed as materialized (
  select c.cache_key, c.computed_at, c.payload,
    case when c.payload->>'window_start' ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:00:00Z$'
      and pg_input_is_valid(c.payload->>'window_start', 'timestamp with time zone')
      then (c.payload->>'window_start')::timestamptz end as window_start
  from public.analytics_cache c
  where c.cache_key like 'infra_egress_hour:%'
    and c.producer = 'traffic_intelligence_law' and c.producer_version = 'v11'
    and c.payload->>'basis' = 'OBSERVED_STORAGE_LOGS'
    and c.invalidated_at is null
), candidates as materialized (
  select p.*, p.window_start + interval '1 hour' as window_end,
    row_number() over (partition by p.window_start order by p.computed_at desc nulls last, p.cache_key desc) as revision
  from parsed p cross join bounds
  where p.payload->>'window_start' = to_char(p.window_start at time zone 'UTC', 'YYYY-MM-DD"T"HH24:00:00"Z"')
    and p.payload->>'window_end' = to_char((p.window_start + interval '1 hour') at time zone 'UTC', 'YYYY-MM-DD"T"HH24:00:00"Z"')
    and p.window_start + interval '1 hour' <= until
), all_observations as materialized (
  select *,
    case when jsonb_typeof(payload->'storage_get_bytes') = 'number'
      and payload->>'storage_get_bytes' ~ '^[0-9]{1,30}$'
      and coalesce(payload#>>'{coverage,source_status}', 'AVAILABLE') = 'AVAILABLE'
      then (payload->>'storage_get_bytes')::numeric end as bytes,
    case when payload#>>'{traffic_classes,bot_share}' ~ '^(0(\.[0-9]+)?|1(\.0+)?)$'
      then (payload#>>'{traffic_classes,bot_share}')::numeric end as bot_share,
    -- A row whose coverage is not stated (no missing_or_invalid_content_length_requests) cannot prove a complete hour: it is counted as partial, never as complete.
    coalesce(payload#>>'{coverage,missing_or_invalid_content_length_requests}', 'NOT_STATED') <> '0' as partial_hour,
    payload#>>'{coverage,source_status}' is null as coverage_unstated
  from candidates where revision = 1
), observations as materialized (
  -- Only the day total/history is window-limited. Sensor age must survive an outage >24h.
  select o.* from all_observations o join hours h using (window_start, window_end)
), totals as (
  select count(bytes)::int as observed_hours, sum(bytes) as observed_bytes,
    count(*) filter (where bytes is not null and partial_hour)::int as partial_hours,
    count(*) filter (where bytes is not null and coverage_unstated)::int as unverified_hours
  from observations
), coverage as (
  select *, case when observed_hours = 0 then 'NO_DATA'
    when observed_hours = 24 and partial_hours = 0 then 'COMPLETE' else 'PARTIAL' end as status
  from totals
), latest as (
  select * from all_observations where bytes is not null order by window_end desc limit 1
)
select jsonb_build_object(
  'storage_egress_observed_basis', 'OBSERVED_STORAGE_LOGS',
  'storage_egress_observed_latest', (select payload from latest),
  'storage_egress_observed_latest_at', (select window_end from latest),
  'storage_egress_observed_latest_computed_at', (select computed_at from latest),
  -- Keep the old full-day field truthful for consumers that have not adopted coverage.
  'storage_egress_observed_24h_bytes', case when status = 'COMPLETE' then observed_bytes end,
  'storage_egress_observed_24h_observed_bytes', observed_bytes,
  'storage_egress_observed_24h_coverage', jsonb_build_object(
    'window_start', until - interval '24 hours', 'window_end', until,
    'observed_hours', observed_hours, 'required_hours', 24,
    'missing_hours', 24 - observed_hours, 'partial_hours', partial_hours, 'unverified_hours', unverified_hours, 'status', status,
    'missing_windows', (select coalesce(jsonb_agg(h.window_start order by h.window_start), '[]'::jsonb)
      from hours h where not exists (select 1 from observations o where o.window_start=h.window_start and o.bytes is not null))
  ),
  'storage_egress_observed_history_24h', (select coalesce(jsonb_agg(jsonb_build_object(
    'at', window_end, 'window_start', window_start, 'window_end', window_end,
    'bytes', bytes, 'bot_share', bot_share,
    'largest_get_bytes', payload#>'{risk,largest_observed_single_get_bytes}',
    'burst_files', payload#>'{risk,simultaneous_mp4_burst_files}'
  ) order by window_start), '[]'::jsonb) from observations where bytes is not null),
  'storage_egress_guard', jsonb_build_object(
    'warn_hour_bytes', 100 * 1024 * 1024, 'critical_hour_bytes', 500 * 1024 * 1024,
    'warn_24h_bytes', 2::bigint * 1024 * 1024 * 1024, 'critical_24h_bytes', 5::bigint * 1024 * 1024 * 1024,
    'warn_bot_share', 0.50,
    'state', case
      when (select window_end from latest) < p_at - interval '2 hours' then 'STALE'
      when observed_hours = 0 then 'NO_HOURLY_DATA'
      when (select bytes from latest) >= 500 * 1024 * 1024 or observed_bytes >= 5::bigint * 1024 * 1024 * 1024 then 'CRITICAL'
      when (select bytes from latest) >= 100 * 1024 * 1024 or observed_bytes >= 2::bigint * 1024 * 1024 * 1024
        or (select bot_share >= 0.50 and bytes >= 50 * 1024 * 1024 from latest) then 'WARN'
      when status <> 'COMPLETE' then 'PARTIAL' else 'OK' end
  )
)
from coverage cross join bounds;
$function$
;

CREATE OR REPLACE FUNCTION public.fn_health_watch()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_conns int;
  v_max int;
  v_longest numeric;
  v_idletx int;
  v_dbsize bigint;
  v_msg text;
  v_reasons text[] := '{}';
  v_wa jsonb;
  v_wa_state text;
  v_wa_stale text;
  v_egress jsonb;
  v_egress_latest_at timestamptz;
  v_egress_hour numeric := 0;
  v_egress_24h numeric := 0;
  v_egress_bot_share numeric := 0;
  v_cov jsonb;
  v_fresh boolean := false;
  v_gap_hours int;
  v_unverified_hours int;
  v_level text;
begin
  select count(*) into v_conns
  from pg_stat_activity
  where backend_type = 'client backend';

  select setting::int into v_max
  from pg_settings
  where name = 'max_connections';

  select coalesce(max(extract(epoch from (now() - query_start))), 0)
  into v_longest
  from pg_stat_activity
  where state = 'active'
    and backend_type = 'client backend'
    and query not ilike '%pg_stat_activity%';

  select count(*) into v_idletx
  from pg_stat_activity
  where state = 'idle in transaction';

  select pg_database_size(current_database()) into v_dbsize;

  if v_conns > v_max * 0.8 then
    v_reasons := v_reasons || format('חיבורים %s/%s (>80%%)', v_conns, v_max);
  end if;
  if v_longest > 30 then
    v_reasons := v_reasons || format('שאילתה תקועה %ss', round(v_longest));
  end if;
  if v_idletx > 5 then
    v_reasons := v_reasons || format('idle-in-tx %s', v_idletx);
  end if;

  if array_length(v_reasons, 1) is not null then
    v_msg := '⚠️ עומס-תשתית זוהה: '
      || array_to_string(v_reasons, ' · ')
      || format(' | חיבורים %s/%s, DB %s (מידע בלבד)', v_conns, v_max, pg_size_pretty(v_dbsize));

    if not exists (
      select 1
      from public.work_log
      where topic = '🚨 ניטור בריאות תשתית (אוטומטי)'
        and created_at > now() - interval '1 hour'
    ) then
      insert into public.work_log (
        session_date, topic, what_we_did, status, open_threads
      )
      values (
        current_date,
        '🚨 ניטור בריאות תשתית (אוטומטי)',
        v_msg,
        'alert',
        'נבדק כל 15 דקות ע"י fn_health_watch. גודל DB מוצג כמידע בלבד; פעל לפי סיבת הלחץ המפורשת.'
      );

      begin
        perform public.notify_admin(
          '🚨 סוד1820 — התראת-תשתית'
          || chr(10)
          || v_msg
          || chr(10)
          || '(נרשם ביומן. בדוק את סיבת הלחץ המפורשת.)'
        );
      exception when others then
        null;
      end;
    end if;
  end if;

  -- Storage egress observation guard. Provider billed Cached Egress remains UNKNOWN; this reads
  -- only hourly OBSERVED_STORAGE_LOGS snapshots written into the existing analytics_cache.
  begin
    v_egress := public.fn_storage_egress_observed_24h();
    v_egress_latest_at := (v_egress->>'storage_egress_observed_latest_at')::timestamptz;
    v_egress_hour := (v_egress#>>'{storage_egress_observed_latest,storage_get_bytes}')::numeric;
    v_egress_24h := (v_egress->>'storage_egress_observed_24h_observed_bytes')::numeric;
    v_egress_bot_share := (v_egress#>>'{storage_egress_observed_history_24h,-1,bot_share}')::numeric;
    v_cov := v_egress->'storage_egress_observed_24h_coverage';
    v_fresh := v_egress_latest_at is not null and v_egress_latest_at >= now() - interval '2 hours';
    v_gap_hours := coalesce((v_cov->>'missing_hours')::int, 0);
    v_unverified_hours := coalesce((v_cov->>'unverified_hours')::int, 0);

    if v_egress_latest_at is not null and not v_fresh then
      -- One alert per event: the same last good window alerts once, then at most one daily reminder; a different last window (the sensor came back and stopped again) alerts at once.
      v_msg := format(
        'חיישן Storage Egress לא התעדכן מאז %s. אין לפרש חוסר נתונים כבריאות.',
        to_char(v_egress_latest_at at time zone 'Asia/Jerusalem','DD.MM HH24:MI')
      );
      if not exists (
        select 1 from public.work_log
        where topic = '🚨 ניטור Egress/Storage (אוטומטי)'
          and status = 'sensor_stale'
          and created_at > now() - interval '24 hours'
          and what_we_did = v_msg
      ) then
        insert into public.work_log(session_date,topic,what_we_did,status,open_threads)
        values(current_date,'🚨 ניטור Egress/Storage (אוטומטי)',v_msg,'sensor_stale',
          'מקור המדידה: OBSERVED_STORAGE_LOGS; provider Cached Egress billing נשאר UNKNOWN.');
        begin perform public.notify_admin('🚨 סוד1820 — חיישן Egress תקוע' || chr(10) || v_msg); exception when others then null; end;
      end if;
    end if;

    -- Collector health (not only the reader): a fresh latest hour hides a collector that skips hours. Six or more missing hours of 24, or six or more hours
    -- without a stated coverage, is reported once a day; no observation at all counts as 24 missing hours. Missing data is never a healthy state.
    -- When the sensor is stale, sensor_stale above already reports it.
    if (v_egress_latest_at is null or v_fresh) and (v_gap_hours >= 6 or v_unverified_hours >= 6) then
      v_msg := format(
        'איסוף Egress השעתי חלקי: %s שעות חסרות ו־%s שעות בלי כיסוי מוצהר מתוך 24 (סטטוס %s). חוסר מדידה אינו מצב תקין.',
        v_gap_hours, v_unverified_hours, coalesce(v_cov->>'status', 'UNKNOWN')
      );
      if not exists (
        select 1 from public.work_log
        where topic = '🚨 ניטור Egress/Storage (אוטומטי)'
          and status = 'sensor_gaps'
          and created_at > now() - interval '24 hours'
      ) then
        insert into public.work_log(session_date,topic,what_we_did,status,open_threads)
        values(current_date,'🚨 ניטור Egress/Storage (אוטומטי)',v_msg,'sensor_gaps',
          'מקור המדידה: OBSERVED_STORAGE_LOGS; האוסף השעתי החיצוני (SOD1820 Egress Watch) מדלג על שעות או אינו מצהיר כיסוי.');
        begin perform public.notify_admin('🚨 סוד1820 — איסוף Egress חלקי' || chr(10) || v_msg); exception when others then null; end;
      end if;
    end if;

    -- Thresholds. The latest-hour and bot-share conditions need a fresh sensor (an old hour is not a current spike). The 24h observed total stays a valid
    -- lower bound while the sensor is stale or has gaps, so it is evaluated in every state: a stale sensor can no longer swallow an escalation.
    if v_egress_latest_at is not null and (
      (v_fresh and (
        v_egress_hour >= 100 * 1024 * 1024
        or (v_egress_bot_share >= 0.50 and v_egress_hour >= 50 * 1024 * 1024)
      ))
      or v_egress_24h >= 2::bigint * 1024 * 1024 * 1024
    ) then
      -- One alert per event: a warning repeats at most every 6 hours (a critical one already covers it); a critical one repeats at most hourly; an escalation warn -> critical alerts at once.
      v_level := case when (v_fresh and v_egress_hour >= 500 * 1024 * 1024) or v_egress_24h >= 5::bigint * 1024 * 1024 * 1024 then 'critical' else 'warn' end;
      if not exists (
        select 1 from public.work_log
        where topic = '🚨 ניטור Egress/Storage (אוטומטי)'
          and ((v_level = 'warn' and status in ('warn','critical') and created_at > now() - interval '6 hours')
            or (v_level = 'critical' and status = 'critical' and created_at > now() - interval '1 hour'))
      ) then
        v_msg := format(
          'OBSERVED Storage Egress: מדידה אחרונה %s, נצפה %s בכיסוי %s/24 שעות (%s), bot share %s%%. provider Cached Egress billing אינו נמדד כאן.',
          pg_size_pretty(v_egress_hour::bigint),
          pg_size_pretty(v_egress_24h::bigint),
          v_egress#>>'{storage_egress_observed_24h_coverage,observed_hours}',
          v_egress#>>'{storage_egress_observed_24h_coverage,status}',
          round(coalesce(v_egress_bot_share, 0) * 100,1)
        ) || case when v_fresh then '' else ' (החיישן תקוע: המדידה האחרונה ישנה; הסף נבדק על סכום 24 השעות שנצפה, כחסם תחתון)' end;
        insert into public.work_log(session_date,topic,what_we_did,status,open_threads)
        values(
          current_date,
          '🚨 ניטור Egress/Storage (אוטומטי)',
          v_msg,
          v_level,
          'בדוק /2029/control → Media / Egress. בסיס: OBSERVED_STORAGE_LOGS, לא חשבונית provider.'
        );
        begin perform public.notify_admin('🚨 סוד1820 — חריגת Storage Egress' || chr(10) || v_msg); exception when others then null; end;
      end if;
    end if;
  exception when others then
    null;
  end;

  -- Bounded Green API/channel probe inside the existing health owner.
  -- health-watch now runs every 15m; this modulo gate yields two probes/hour.
  if mod(extract(minute from now())::int, 10) = 0 then
    -- No provider HTTP from Postgres: heartbeat = a recent successful wa-channel-ingest poll.
    -- Fail closed: zero enabled sources, or none fresh, is reported as not-authorized.
    begin
      select case when exists (
        select 1 from public.channel_ingest_sources
        where enabled
          and last_run_at is not null
          and last_run_at >= now() - make_interval(mins => greatest(20, coalesce(poll_every_min,5) * 3))
      ) then 'authorized' else 'no_fresh_ingest' end
      into v_wa_state;
    exception when others then
      v_wa_state := 'probe_error';
    end;

    if v_wa_state <> 'authorized' then
      v_msg := format(
        'WhatsApp/WhatsApp ingest ללא heartbeat תקין (מצב=%s). חיבור Green API נבדק רק ע"י wa-channel-ingest.',
        v_wa_state
      );

      if not exists (
        select 1
        from public.work_log
        where topic = '🚨 ניטור ערוצי WhatsApp (אוטומטי)'
          and created_at > now() - interval '1 hour'
      ) then
        insert into public.work_log (
          session_date, topic, what_we_did, status, open_threads
        )
        values (
          current_date,
          '🚨 ניטור ערוצי WhatsApp (אוטומטי)',
          v_msg,
          'alert',
          'יש לחבר מחדש את Green API. לאחר החיבור wa-channel-ingest מבצע recovery oldest-first לפני חזרה ל-live polling.'
        );

        begin
          perform public.notify_admin('🚨 סוד1820 — WhatsApp מנותק' || chr(10) || v_msg);
        exception when others then
          null;
        end;
      end if;
    else
      select string_agg(
        format(
          '%s · last_success=%s · poll=%sm',
          coalesce(display_name,label,channel),
          coalesce(to_char(last_run_at at time zone 'Asia/Jerusalem','DD.MM HH24:MI'),'never'),
          coalesce(poll_every_min,5)
        ),
        ' | '
        order by priority, channel
      )
      into v_wa_stale
      from public.channel_ingest_sources
      where enabled
        and (
          last_run_at is null
          or last_run_at < now() - make_interval(mins => greatest(20, coalesce(poll_every_min,5) * 3))
        );

      if v_wa_stale is not null and not exists (
        select 1
        from public.work_log
        where topic = '🚨 ניטור ערוצי WhatsApp (אוטומטי)'
          and created_at > now() - interval '1 hour'
      ) then
        v_msg := 'Green API מחובר, אבל יש ערוצי ingest ללא poll מוצלח/עם recovery פתוח: ' || v_wa_stale;

        insert into public.work_log (
          session_date, topic, what_we_did, status, open_threads
        )
        values (
          current_date,
          '🚨 ניטור ערוצי WhatsApp (אוטומטי)',
          v_msg,
          'alert',
          'בדוק wa-channel-ingest debug trace. last_run_at מתקדם רק אחרי poll תקין; recovery משאיר אותו ישן בכוונה עד סגירת הפער.'
        );

        begin
          perform public.notify_admin('🚨 סוד1820 — WhatsApp ingest תקוע' || chr(10) || v_msg);
        exception when others then
          null;
        end;
      end if;
    end if;
  end if;

  -- Web Vitals watch (ZURIEL 17.11.2026, System Suggestions): once an hour on this 15-minute path. Regressions and measurement gaps
  -- become de-duplicated suggestions; its heartbeat (analytics_cache speed_watch:latest) shows a stopped watch as stale.
  if extract(minute from now()) < 15 then
    begin
      perform public.fn_web_vitals_watch();
    exception when others then
      null;
    end;
  end if;

  -- Post document freshness (ZURIEL 17.11.2026): confirm every CDN purge of a changed Post, retry a failure once, report it.
  begin
    perform public.fn_post_document_freshness_watch();
  exception when others then
    null;
  end;

  -- G3_RELIABILITY_PRECLOSE: incident + dead-man + heartbeat, on the same 15-minute path.
  begin
    perform public.fn_reliability_watch();
  exception when others then
    null;
  end;
end;
$function$
;

DO $post$ begin if md5(pg_get_functiondef('public.fn_storage_egress_observed_24h(timestamptz)'::regprocedure)) <> '467199ff81d8a14ee93b06ed5170e12c' or md5(pg_get_functiondef('public.fn_health_watch()'::regprocedure)) <> '45a4b460eb92befd7021faab9f49fdd8' then raise exception 'post-apply fingerprint mismatch'; end if; end $post$;
COMMIT;
