-- PROPOSAL ONLY: NOT APPLIED, NOT RUN AGAINST SUPABASE (prepared 2.12.2026, read-only discovery with SELECT only).
-- Applies to project linswmnnkjxvweumprav ONLY after ZURIEL's exact approval of this exact file (sha256 in 00-README.md), per CLAUDE.md 0.4.
-- Every file carries an md5 guard (aborts, applies nothing) and has a matching *.rollback.sql. All statements are idempotent.
--
-- D1 — health-watch Egress dedupe  (ZURIEL goal 2.12.2026: immediate only for critical failures and escalation; repeats -> one daily digest)
--   * public.alert_state          NEW small table: dedupe memory (one row per condition) + digest counters. RLS on, no policy, no client grants.
--   * public.fn_alert_gate_v1()   NEW helper: decides FIRST / ESCALATION (message) vs REPEAT / REOPEN / RECOVERED (no message).
--   * public.fn_health_watch()    REPLACED: ONLY the "Storage egress observation guard" block changes (see D1-diff-vs-original.diff);
--                                 the infra-load, WhatsApp-ingest, web-vitals, post-freshness and reliability parts are byte-identical.
-- Behaviour change (the whole point): "חיישן Egress תקוע" and "חריגת Storage Egress" are sent once per episode (24h window per key),
-- again only on escalation (level warn->critical, or a score >= 2x the last alerted), and never for repeats; recovery is not a message.
-- notify_admin is unchanged. Thresholds and texts are unchanged. No cron change. No data in other tables is touched.
-- GUARD: aborts unless fn_health_watch() md5(prosrc) = 4402aaec222c60339ce551b5fe76c649 (read 2.12.2026) [or f940e42ed88c52f703c96586ad7e8a8b = already applied -> re-run is a no-op],
--        and notify_admin / fn_storage_egress_observed_24h still have the md5 this was written against.
-- ROLLBACK: D1-health-watch-dedupe.rollback.sql restores the exact previous function and drops the two NEW objects.
begin;
set local lock_timeout = '5s';
set local statement_timeout = '60s';

do $d1_guard$
declare
  v_md5 text;
begin
  select md5(p.prosrc) into v_md5 from pg_proc p where p.oid = to_regprocedure('public.fn_health_watch()');
  if v_md5 is null then raise exception 'D1 guard: public.fn_health_watch() not found: nothing applied'; end if;
  if v_md5 not in ('4402aaec222c60339ce551b5fe76c649', 'f940e42ed88c52f703c96586ad7e8a8b') then
    raise exception 'D1 guard: fn_health_watch() md5 % is neither the definition read on 2.12.2026 (4402aaec222c60339ce551b5fe76c649) nor the proposed one (f940e42ed88c52f703c96586ad7e8a8b): nothing applied', v_md5;
  end if;
  if (select md5(p.prosrc) from pg_proc p where p.oid = to_regprocedure('public.notify_admin(text,text)')) is distinct from '3995293fe278f5aa5a65cd622d337699' then
    raise exception 'D1 guard: notify_admin(text,text) changed since it was read (3995293fe278f5aa5a65cd622d337699): nothing applied';
  end if;
  if (select md5(p.prosrc) from pg_proc p where p.oid = to_regprocedure('public.fn_storage_egress_observed_24h(timestamp with time zone)')) is distinct from '13413b91c9df0cf6672a758cdada40cf' then
    raise exception 'D1 guard: fn_storage_egress_observed_24h changed since it was read (13413b91c9df0cf6672a758cdada40cf): nothing applied';
  end if;
  if to_regclass('public.work_log') is null or to_regclass('public.admin_notify') is null or to_regclass('public.bot_outbox') is null then
    raise exception 'D1 guard: work_log / admin_notify / bot_outbox missing: nothing applied';
  end if;
end
$d1_guard$;

-- 1. dedupe memory (one row per condition; plus one 'digest:daily' meta row written by D3)
create table if not exists public.alert_state (
  dedupe_key              text primary key,
  category                text not null,
  state                   text not null default 'open' check (state in ('open','recovered','meta')),
  level                   smallint not null default 1 check (level between 0 and 2),   -- 0 none, 1 warn, 2 critical
  score                   numeric,                                                      -- severity in threshold units (1 = at threshold)
  detail                  text,                                                         -- latest human summary; counts and sizes only
  first_seen_at           timestamptz not null default now(),
  episode_started_at      timestamptz not null default now(),
  last_seen_at            timestamptz not null default now(),
  occurrences             integer not null default 1,                                   -- 15-minute ticks seen in the current episode
  last_immediate_at       timestamptz,
  last_immediate_kind     text check (last_immediate_kind in ('FIRST','ESCALATION')),
  last_immediate_level    smallint,
  last_immediate_score    numeric,
  peak_level              smallint,
  peak_score              numeric,
  reopen_count            integer not null default 0,
  clear_ticks             smallint not null default 0,
  suppressed_since_digest integer not null default 0,
  recovered_at            timestamptz,
  last_recovered_hours    numeric,
  recovered_note_pending  boolean not null default false,
  last_digest_at          timestamptz,                                                  -- only used by the single 'digest:daily' meta row
  payload                 jsonb not null default '{}'::jsonb,
  updated_at              timestamptz not null default now()
);
alter table public.alert_state enable row level security;
revoke all on table public.alert_state from public, anon, authenticated;
comment on table public.alert_state is 'Alert dedupe memory (ZURIEL 2.12.2026): one row per condition (dedupe_key) with level, episode, last immediate alert and digest counters. Written only by fn_alert_gate_v1 / fn_admin_daily_digest_v1; no client access.';

-- 2. the gate
create or replace function public.fn_alert_gate_v1(
  p_key text,
  p_category text,
  p_level integer,
  p_score numeric default null,
  p_detail text default null,
  p_factor numeric default 2.0
)
returns text
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $gate$
-- Alert dedupe gate (ZURIEL 2.12.2026). One condition = one dedupe key. p_level: 0 = condition absent, 1 = warn, 2 = critical.
-- Returns what the CALLER must do:
--   FIRST        new episode and no immediate alert for this key in the last 24h  -> send ONE immediate message
--   ESCALATION   worse than the last alerted state (higher level, or score >= p_factor x the last alerted score) -> send ONE immediate message
--   REPEAT       same or lower than the last alert while the episode is open        -> NO message (counted for the daily digest)
--   REOPEN       came back within 24h of the last immediate alert, not worse        -> NO message (counted for the daily digest)
--   CLEAR_PENDING condition absent, waiting for a 2nd clear tick                    -> nothing
--   RECOVERED    2 consecutive clear ticks                                          -> record only; the digest reports it once
--   NONE         nothing to do
declare
  s public.alert_state%rowtype;
  v_now timestamptz := now();
  v_worse boolean;
begin
  if p_key is null or btrim(p_key) = '' or p_level is null or p_level < 0 or p_level > 2 then
    raise exception 'fn_alert_gate_v1: bad arguments';
  end if;

  select * into s from public.alert_state where dedupe_key = p_key for update;

  if not found then
    if p_level = 0 then return 'NONE'; end if;
    insert into public.alert_state (dedupe_key, category, state, level, score, detail, first_seen_at, episode_started_at, last_seen_at,
                                    occurrences, last_immediate_at, last_immediate_kind, last_immediate_level, last_immediate_score,
                                    peak_level, peak_score, updated_at)
    values (p_key, coalesce(p_category, 'general'), 'open', p_level, p_score, p_detail, v_now, v_now, v_now,
            1, v_now, 'FIRST', p_level, p_score, p_level, p_score, v_now)
    on conflict (dedupe_key) do nothing;
    if found then return 'FIRST'; end if;
    select * into s from public.alert_state where dedupe_key = p_key for update;   -- a concurrent tick created it first
  end if;

  if s.state = 'meta' then raise exception 'fn_alert_gate_v1: % is a meta row', p_key; end if;

  -- condition absent
  if p_level = 0 then
    if s.state <> 'open' then return 'NONE'; end if;
    if s.clear_ticks + 1 >= 2 then
      update public.alert_state
         set state = 'recovered', clear_ticks = 0, recovered_at = v_now, recovered_note_pending = true,
             last_recovered_hours = extract(epoch from (v_now - s.episode_started_at)) / 3600.0, updated_at = v_now
       where dedupe_key = p_key;
      return 'RECOVERED';
    end if;
    update public.alert_state set clear_ticks = clear_ticks + 1, updated_at = v_now where dedupe_key = p_key;
    return 'CLEAR_PENDING';
  end if;

  -- condition present
  v_worse := p_level > coalesce(s.last_immediate_level, 0)
          or (p_score is not null and s.last_immediate_score is not null and p_score >= s.last_immediate_score * p_factor);

  if s.state = 'recovered' then
    if s.last_immediate_at is null or s.last_immediate_at <= v_now - interval '24 hours' then
      -- a new episode, outside the 24h window: immediate
      update public.alert_state
         set state = 'open', level = p_level, score = p_score, detail = p_detail, episode_started_at = v_now, last_seen_at = v_now,
             occurrences = 1, clear_ticks = 0, reopen_count = 0,
             last_immediate_at = v_now, last_immediate_kind = 'FIRST', last_immediate_level = p_level, last_immediate_score = p_score,
             peak_level = p_level, peak_score = p_score, updated_at = v_now
       where dedupe_key = p_key;
      return 'FIRST';
    elsif v_worse then
      update public.alert_state
         set state = 'open', level = p_level, score = p_score, detail = p_detail, episode_started_at = v_now, last_seen_at = v_now,
             occurrences = 1, clear_ticks = 0, reopen_count = reopen_count + 1, recovered_note_pending = false,
             last_immediate_at = v_now, last_immediate_kind = 'ESCALATION', last_immediate_level = p_level, last_immediate_score = p_score,
             peak_level = greatest(coalesce(peak_level, 0), p_level), peak_score = greatest(peak_score, p_score), updated_at = v_now
       where dedupe_key = p_key;
      return 'ESCALATION';
    else
      update public.alert_state
         set state = 'open', level = p_level, score = p_score, detail = p_detail, episode_started_at = v_now, last_seen_at = v_now,
             occurrences = 1, clear_ticks = 0, reopen_count = reopen_count + 1, recovered_note_pending = false,
             suppressed_since_digest = suppressed_since_digest + 1,
             peak_level = greatest(coalesce(peak_level, 0), p_level), peak_score = greatest(peak_score, p_score), updated_at = v_now
       where dedupe_key = p_key;
      return 'REOPEN';
    end if;
  end if;

  -- state = 'open'
  if v_worse then
    update public.alert_state
       set level = p_level, score = p_score, detail = p_detail, last_seen_at = v_now, occurrences = occurrences + 1, clear_ticks = 0,
           last_immediate_at = v_now, last_immediate_kind = 'ESCALATION', last_immediate_level = p_level, last_immediate_score = p_score,
           peak_level = greatest(coalesce(peak_level, 0), p_level), peak_score = greatest(peak_score, p_score), updated_at = v_now
     where dedupe_key = p_key;
    return 'ESCALATION';
  end if;
  update public.alert_state
     set level = p_level, score = p_score, detail = p_detail, last_seen_at = v_now, occurrences = occurrences + 1, clear_ticks = 0,
         suppressed_since_digest = suppressed_since_digest + 1,
         peak_level = greatest(coalesce(peak_level, 0), p_level), peak_score = greatest(peak_score, p_score), updated_at = v_now
   where dedupe_key = p_key;
  return 'REPEAT';
end;
$gate$;
revoke all on function public.fn_alert_gate_v1(text, text, integer, numeric, text, numeric) from public, anon, authenticated;
comment on function public.fn_alert_gate_v1(text, text, integer, numeric, text, numeric) is 'Alert dedupe gate (ZURIEL 2.12.2026): returns FIRST/ESCALATION (caller sends one immediate message) or REPEAT/REOPEN/CLEAR_PENDING/RECOVERED/NONE (caller sends nothing). State in public.alert_state.';

-- 3. fn_health_watch: only the Egress block differs from production (owner, SECURITY DEFINER, search_path and ACL are kept by CREATE OR REPLACE)
CREATE OR REPLACE FUNCTION public.fn_health_watch()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $fn_health_watch_v2$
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
  -- ALERT DEDUPE (ZURIEL 2.12.2026, alerts proposal D1). One condition = one dedupe key in public.alert_state ('egress:sensor_stale',
  -- 'egress:breach'). An immediate message (notify_admin) goes out ONLY for the first occurrence (24h window per key) and for an
  -- escalation (higher level, or a score >= 2x the last alerted one). Repeats are counted in alert_state and reported once a day by
  -- fn_admin_daily_digest_v1; recovery (2 consecutive clear ticks) is recorded here and in the digest, never as its own message.
  -- Thresholds, message texts and the work_log shape of an immediate alert are exactly those of the previous version.
  declare
    v_gate text;
    v_level integer;
    v_score numeric;
    v_breach boolean;
  begin
    v_egress := public.fn_storage_egress_observed_24h();
    v_egress_latest_at := (v_egress->>'storage_egress_observed_latest_at')::timestamptz;
    v_egress_hour := (v_egress#>>'{storage_egress_observed_latest,storage_get_bytes}')::numeric;
    v_egress_24h := (v_egress->>'storage_egress_observed_24h_observed_bytes')::numeric;
    v_egress_bot_share := (v_egress#>>'{storage_egress_observed_history_24h,-1,bot_share}')::numeric;

    if v_egress_latest_at is not null and v_egress_latest_at < now() - interval '2 hours' then
      -- "Egress stuck": the sensor stopped reporting.
      v_msg := format(
        'חיישן Storage Egress לא התעדכן מאז %s. אין לפרש חוסר נתונים כבריאות.',
        to_char(v_egress_latest_at at time zone 'Asia/Jerusalem','DD.MM HH24:MI')
      );
      v_gate := public.fn_alert_gate_v1('egress:sensor_stale', 'egress', 1, null, v_msg);
      if v_gate in ('FIRST','ESCALATION') then
        insert into public.work_log(session_date,topic,what_we_did,status,open_threads)
        values(current_date,'🚨 ניטור Egress/Storage (אוטומטי)',v_msg,'sensor_stale',
          'מקור המדידה: OBSERVED_STORAGE_LOGS; provider Cached Egress billing נשאר UNKNOWN.');
        begin perform public.notify_admin('🚨 סוד1820 — חיישן Egress תקוע' || chr(10) || v_msg); exception when others then null; end;
      end if;
      -- While the sensor is stale the breach state is unknown: it is neither recovered nor re-alerted here.
    elsif v_egress_latest_at is not null then
      -- Fresh sensor: a stale episode, if any, is over (recorded; reported once in the daily digest).
      if public.fn_alert_gate_v1('egress:sensor_stale', 'egress', 0) = 'RECOVERED' then
        insert into public.work_log(session_date,topic,what_we_did,status,open_threads)
        values(current_date,'🚨 ניטור Egress/Storage (אוטומטי)',
          'חיישן Storage Egress חזר לדווח; התראת "חיישן תקוע" נסגרה. לא נשלחה הודעה נפרדת (מופיע בתמצית היומית).','recovered',
          'מקור המדידה: OBSERVED_STORAGE_LOGS.');
      end if;

      v_breach := (
        v_egress_hour >= 100 * 1024 * 1024
        or v_egress_24h >= 2::bigint * 1024 * 1024 * 1024
        or (v_egress_bot_share >= 0.50 and v_egress_hour >= 50 * 1024 * 1024)
      );
      if v_breach then
        v_level := case when v_egress_hour >= 500 * 1024 * 1024 or v_egress_24h >= 5::bigint * 1024 * 1024 * 1024 then 2 else 1 end;
        v_score := greatest(1, coalesce(v_egress_hour, 0) / (100 * 1024 * 1024), coalesce(v_egress_24h, 0) / (2::numeric * 1024 * 1024 * 1024));
        v_msg := format(
          'OBSERVED Storage Egress: מדידה אחרונה %s, נצפה %s בכיסוי %s/24 שעות (%s), bot share %s%%. provider Cached Egress billing אינו נמדד כאן.',
          pg_size_pretty(v_egress_hour::bigint),
          pg_size_pretty(v_egress_24h::bigint),
          v_egress#>>'{storage_egress_observed_24h_coverage,observed_hours}',
          v_egress#>>'{storage_egress_observed_24h_coverage,status}',
          round(v_egress_bot_share * 100,1)
        );
        v_gate := public.fn_alert_gate_v1('egress:breach', 'egress', v_level, v_score, v_msg);
        if v_gate in ('FIRST','ESCALATION') then
          insert into public.work_log(session_date,topic,what_we_did,status,open_threads)
          values(
            current_date,
            '🚨 ניטור Egress/Storage (אוטומטי)',
            v_msg,
            case when v_level = 2 then 'critical' else 'warn' end,
            'בדוק /2029/control → Media / Egress. בסיס: OBSERVED_STORAGE_LOGS, לא חשבונית provider.'
          );
          begin
            perform public.notify_admin(
              case when v_gate = 'ESCALATION' then '🚨 סוד1820 — החמרה בחריגת Storage Egress' else '🚨 סוד1820 — חריגת Storage Egress' end
              || chr(10) || v_msg);
          exception when others then null; end;
        end if;
      elsif v_breach is not null then
        -- Healthy tick: a breach episode, if any, is over after 2 consecutive clear ticks (recorded; reported once in the digest).
        if public.fn_alert_gate_v1('egress:breach', 'egress', 0) = 'RECOVERED' then
          insert into public.work_log(session_date,topic,what_we_did,status,open_threads)
          values(current_date,'🚨 ניטור Egress/Storage (אוטומטי)',
            format('חריגת Storage Egress הסתיימה (מדידה אחרונה %s, נצפה %s ב־24 שעות). לא נשלחה הודעה נפרדת (מופיע בתמצית היומית).',
              pg_size_pretty(v_egress_hour::bigint), pg_size_pretty(v_egress_24h::bigint)),
            'recovered', 'בסיס: OBSERVED_STORAGE_LOGS, לא חשבונית provider.');
        end if;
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
$fn_health_watch_v2$;
revoke all on function public.fn_health_watch() from public, anon, authenticated;
grant execute on function public.fn_health_watch() to service_role;

do $d1_check$
begin
  if (select md5(p.prosrc) from pg_proc p where p.oid = to_regprocedure('public.fn_health_watch()')) <> 'f940e42ed88c52f703c96586ad7e8a8b' then
    raise exception 'D1 check failed: fn_health_watch() is not the proposed definition: nothing is committed';
  end if;
  if not (select c.relrowsecurity from pg_class c where c.oid = 'public.alert_state'::regclass) then
    raise exception 'D1 check failed: alert_state has no RLS: nothing is committed';
  end if;
  if has_table_privilege('anon', 'public.alert_state', 'select') or has_table_privilege('authenticated', 'public.alert_state', 'select') then
    raise exception 'D1 check failed: alert_state is readable by a client role: nothing is committed';
  end if;
  if has_function_privilege('anon', 'public.fn_alert_gate_v1(text,text,integer,numeric,text,numeric)', 'execute')
     or has_function_privilege('authenticated', 'public.fn_alert_gate_v1(text,text,integer,numeric,text,numeric)', 'execute')
     or has_function_privilege('anon', 'public.fn_health_watch()', 'execute')
     or has_function_privilege('authenticated', 'public.fn_health_watch()', 'execute') then
    raise exception 'D1 check failed: a client role can execute a watcher function: nothing is committed';
  end if;
end
$d1_check$;
commit;
