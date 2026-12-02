-- PROPOSAL ONLY: NOT APPLIED, NOT RUN AGAINST SUPABASE (prepared 2.12.2026, read-only discovery with SELECT only).
-- Applies to project linswmnnkjxvweumprav ONLY after ZURIEL's exact approval of this exact file (sha256 in 00-README.md), per CLAUDE.md 0.4.
-- Every file carries an md5 guard (aborts, applies nothing) and has a matching *.rollback.sql. All statements are idempotent.
--
-- D1 ROLLBACK — restores the exact previous public.fn_health_watch() (the definition read from production on 2.12.2026, md5 4402aaec222c60339ce551b5fe76c649)
-- and drops the two objects D1 created (public.fn_alert_gate_v1, public.alert_state). The dedupe memory is discarded; the work_log rows
-- written by D1 stay (they are ordinary provenance rows).
-- ORDER: roll back D3 and D2 first (D3's digest reads alert_state). This file refuses to run while fn_admin_daily_digest_v1 exists.
-- GUARD: fn_health_watch() must be the D1 definition (f940e42ed88c52f703c96586ad7e8a8b) or already the original (4402aaec222c60339ce551b5fe76c649).
begin;
set local lock_timeout = '5s';
set local statement_timeout = '60s';

do $d1r_guard$
declare
  v_md5 text;
begin
  select md5(p.prosrc) into v_md5 from pg_proc p where p.oid = to_regprocedure('public.fn_health_watch()');
  if v_md5 is null then raise exception 'D1 rollback guard: public.fn_health_watch() not found: nothing changed'; end if;
  if v_md5 not in ('f940e42ed88c52f703c96586ad7e8a8b', '4402aaec222c60339ce551b5fe76c649') then
    raise exception 'D1 rollback guard: fn_health_watch() md5 % is neither the D1 definition (f940e42ed88c52f703c96586ad7e8a8b) nor the original (4402aaec222c60339ce551b5fe76c649): nothing changed', v_md5;
  end if;
  if to_regprocedure('public.fn_admin_daily_digest_v1(boolean,timestamp with time zone,boolean)') is not null then
    raise exception 'D1 rollback guard: roll back D3 first (fn_admin_daily_digest_v1 reads alert_state): nothing changed';
  end if;
end
$d1r_guard$;

-- the exact original, as read from production (pg_get_functiondef)
CREATE OR REPLACE FUNCTION public.fn_health_watch()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $fn_health_watch_orig$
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

    if v_egress_latest_at is not null and v_egress_latest_at < now() - interval '2 hours' then
      if not exists (
        select 1 from public.work_log
        where topic = '🚨 ניטור Egress/Storage (אוטומטי)'
          and status = 'sensor_stale'
          and created_at > now() - interval '6 hours'
      ) then
        v_msg := format(
          'חיישן Storage Egress לא התעדכן מאז %s. אין לפרש חוסר נתונים כבריאות.',
          to_char(v_egress_latest_at at time zone 'Asia/Jerusalem','DD.MM HH24:MI')
        );
        insert into public.work_log(session_date,topic,what_we_did,status,open_threads)
        values(current_date,'🚨 ניטור Egress/Storage (אוטומטי)',v_msg,'sensor_stale',
          'מקור המדידה: OBSERVED_STORAGE_LOGS; provider Cached Egress billing נשאר UNKNOWN.');
        begin perform public.notify_admin('🚨 סוד1820 — חיישן Egress תקוע' || chr(10) || v_msg); exception when others then null; end;
      end if;
    elsif v_egress_latest_at is not null and (
      v_egress_hour >= 100 * 1024 * 1024
      or v_egress_24h >= 2::bigint * 1024 * 1024 * 1024
      or (v_egress_bot_share >= 0.50 and v_egress_hour >= 50 * 1024 * 1024)
    ) then
      if not exists (
        select 1 from public.work_log
        where topic = '🚨 ניטור Egress/Storage (אוטומטי)'
          and status in ('warn','critical')
          and created_at > now() - interval '1 hour'
      ) then
        v_msg := format(
          'OBSERVED Storage Egress: מדידה אחרונה %s, נצפה %s בכיסוי %s/24 שעות (%s), bot share %s%%. provider Cached Egress billing אינו נמדד כאן.',
          pg_size_pretty(v_egress_hour::bigint),
          pg_size_pretty(v_egress_24h::bigint),
          v_egress#>>'{storage_egress_observed_24h_coverage,observed_hours}',
          v_egress#>>'{storage_egress_observed_24h_coverage,status}',
          round(v_egress_bot_share * 100,1)
        );
        insert into public.work_log(session_date,topic,what_we_did,status,open_threads)
        values(
          current_date,
          '🚨 ניטור Egress/Storage (אוטומטי)',
          v_msg,
          case when v_egress_hour >= 500 * 1024 * 1024 or v_egress_24h >= 5::bigint * 1024 * 1024 * 1024 then 'critical' else 'warn' end,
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
$fn_health_watch_orig$;
revoke all on function public.fn_health_watch() from public, anon, authenticated;
grant execute on function public.fn_health_watch() to service_role;

drop function if exists public.fn_alert_gate_v1(text, text, integer, numeric, text, numeric);
drop table if exists public.alert_state;

do $d1r_check$
begin
  if (select md5(p.prosrc) from pg_proc p where p.oid = to_regprocedure('public.fn_health_watch()')) <> '4402aaec222c60339ce551b5fe76c649' then
    raise exception 'D1 rollback check failed: fn_health_watch() is not the original: nothing is committed';
  end if;
  if to_regclass('public.alert_state') is not null or to_regprocedure('public.fn_alert_gate_v1(text,text,integer,numeric,text,numeric)') is not null then
    raise exception 'D1 rollback check failed: a D1 object remains: nothing is committed';
  end if;
end
$d1r_check$;
commit;
