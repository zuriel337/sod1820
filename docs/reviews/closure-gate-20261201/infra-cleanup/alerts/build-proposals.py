#!/usr/bin/env python3
"""Builds the D1/D2/D3 proposal files and their rollbacks from the VERIFIED originals in ./originals.

Why a builder: the originals were read from production on 2.12.2026 and each transcription was verified by md5 against the
production value (see ORIGINALS below). The proposals are derived from those bytes (the new fn_health_watch is the original with
ONLY the Egress block replaced; the new cron command is the original with four exact fragments replaced), so the diff against
production is exactly what the *.diff files show, and nothing else can drift.

Nothing here talks to a database. Run: python3 build-proposals.py   (re-run after any edit; it rewrites 00-README.md's hash table).
"""
import difflib
import hashlib
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ORIG = os.path.join(HERE, "originals")


def rd(name):
    with open(os.path.join(ORIG, name), encoding="utf-8", newline="") as f:
        return f.read()


def wr(name, text):
    with open(os.path.join(HERE, name), "w", encoding="utf-8", newline="") as f:
        f.write(text)


def md5(s):
    return hashlib.md5(s.encode("utf-8")).hexdigest()


def sha256_file(name):
    with open(os.path.join(HERE, name), "rb") as f:
        return hashlib.sha256(f.read()).hexdigest()


def body_of(defn):
    m = re.search(r"AS \$function\$(.*)\$function\$\n?$", defn, re.S)
    assert m, "no function body"
    return m.group(1)


# ---------------------------------------------------------------------------------------------------------------------------
# ORIGINALS (read from production 2.12.2026 with execute_sql SELECT only; md5 = md5(pg_proc.prosrc) / md5(cron.job.command))
# ---------------------------------------------------------------------------------------------------------------------------
HW_ORIG_MD5 = "4402aaec222c60339ce551b5fe76c649"          # public.fn_health_watch()
NOTIFY_MD5 = "3995293fe278f5aa5a65cd622d337699"            # public.notify_admin(text,text)
WA_PROJECT_MD5 = "c5e685530d0c993cbd3ceb523b9fd1c4"       # public.fn_user_notification_wa_project()
EGRESS_FN_MD5 = "13413b91c9df0cf6672a758cdada40cf"         # public.fn_storage_egress_observed_24h(timestamptz) (read only, not replaced)
WATCHMAN_MD5 = "b19a9d12e329d265728bf6f63521faa6"          # public.system_watchman_run(boolean) (NOT replaced; only the cron job stops calling it)
CRON55_MD5 = "ae327e8b102b27547f157e34e38c2ed9"            # cron.job 55 ti-post-37034-daily-watch .command (12921 chars)
CRON113_MD5 = "9269d997611cfec80458c85b715b2d32"           # cron.job 113 system-watchman-weekly .command (43 chars)

hw_def = rd("fn_health_watch.orig.sql")
hw_body = body_of(hw_def)
assert md5(hw_body) == HW_ORIG_MD5, "fn_health_watch original transcription drifted"
assert md5(body_of(rd("notify_admin.orig.sql"))) == NOTIFY_MD5
assert md5(body_of(rd("fn_user_notification_wa_project.orig.sql"))) == WA_PROJECT_MD5
assert md5(body_of(rd("system_watchman_run.orig.sql"))) == WATCHMAN_MD5
assert md5(body_of(rd("fn_storage_egress_observed_24h.orig.sql"))) == EGRESS_FN_MD5
cron55 = rd("cron55.command.txt")
assert md5(cron55) == CRON55_MD5 and len(cron55) == 12921
cron113 = rd("cron113.command.txt")
assert md5(cron113) == CRON113_MD5 and len(cron113) == 43

# ---------------------------------------------------------------------------------------------------------------------------
# D1 pieces
# ---------------------------------------------------------------------------------------------------------------------------
ALERT_STATE_DDL = r"""create table if not exists public.alert_state (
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
);"""

GATE_FN = r"""create or replace function public.fn_alert_gate_v1(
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
$gate$;"""

EGRESS_START = "  -- Storage egress observation guard. Provider billed Cached Egress remains UNKNOWN; this reads\n"
EGRESS_END = "\n\n  -- Bounded Green API/channel probe inside the existing health owner."

NEW_EGRESS_BLOCK = r"""  -- Storage egress observation guard. Provider billed Cached Egress remains UNKNOWN; this reads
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
  end;"""

assert hw_body.count(EGRESS_START) == 1 and hw_body.count(EGRESS_END) == 1
_i, _j = hw_body.index(EGRESS_START), hw_body.index(EGRESS_END)
hw_new_body = hw_body[:_i] + NEW_EGRESS_BLOCK + hw_body[_j:]
# everything outside the Egress block is byte-identical to production
assert hw_new_body[:_i] == hw_body[:_i] and hw_new_body.endswith(hw_body[_j:])
HW_NEW_MD5 = md5(hw_new_body)

_hdr_end = hw_def.index("AS $function$")
HW_HEADER = hw_def[:_hdr_end]  # "CREATE OR REPLACE FUNCTION public.fn_health_watch()\n RETURNS void\n ... SET search_path TO 'public'\n"


def hw_create(tag, body):
    return HW_HEADER + "AS $" + tag + "$" + body + "$" + tag + "$;"


SQL_HEAD_COMMON = """-- PROPOSAL ONLY: NOT APPLIED, NOT RUN AGAINST SUPABASE (prepared 2.12.2026, read-only discovery with SELECT only).
-- Applies to project linswmnnkjxvweumprav ONLY after ZURIEL's exact approval of this exact file (sha256 in 00-README.md), per CLAUDE.md 0.4.
-- Every file carries an md5 guard (aborts, applies nothing) and has a matching *.rollback.sql. All statements are idempotent.
"""

D1_SQL = SQL_HEAD_COMMON + """--
-- D1 — health-watch Egress dedupe  (ZURIEL goal 2.12.2026: immediate only for critical failures and escalation; repeats -> one daily digest)
--   * public.alert_state          NEW small table: dedupe memory (one row per condition) + digest counters. RLS on, no policy, no client grants.
--   * public.fn_alert_gate_v1()   NEW helper: decides FIRST / ESCALATION (message) vs REPEAT / REOPEN / RECOVERED (no message).
--   * public.fn_health_watch()    REPLACED: ONLY the "Storage egress observation guard" block changes (see D1-diff-vs-original.diff);
--                                 the infra-load, WhatsApp-ingest, web-vitals, post-freshness and reliability parts are byte-identical.
-- Behaviour change (the whole point): "חיישן Egress תקוע" and "חריגת Storage Egress" are sent once per episode (24h window per key),
-- again only on escalation (level warn->critical, or a score >= 2x the last alerted), and never for repeats; recovery is not a message.
-- notify_admin is unchanged. Thresholds and texts are unchanged. No cron change. No data in other tables is touched.
-- GUARD: aborts unless fn_health_watch() md5(prosrc) = {HW_ORIG} (read 2.12.2026) [or {HW_NEW} = already applied -> re-run is a no-op],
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
  if v_md5 not in ('{HW_ORIG}', '{HW_NEW}') then
    raise exception 'D1 guard: fn_health_watch() md5 % is neither the definition read on 2.12.2026 ({HW_ORIG}) nor the proposed one ({HW_NEW}): nothing applied', v_md5;
  end if;
  if (select md5(p.prosrc) from pg_proc p where p.oid = to_regprocedure('public.notify_admin(text,text)')) is distinct from '{NOTIFY}' then
    raise exception 'D1 guard: notify_admin(text,text) changed since it was read ({NOTIFY}): nothing applied';
  end if;
  if (select md5(p.prosrc) from pg_proc p where p.oid = to_regprocedure('public.fn_storage_egress_observed_24h(timestamp with time zone)')) is distinct from '{EGRESS}' then
    raise exception 'D1 guard: fn_storage_egress_observed_24h changed since it was read ({EGRESS}): nothing applied';
  end if;
  if to_regclass('public.work_log') is null or to_regclass('public.admin_notify') is null or to_regclass('public.bot_outbox') is null then
    raise exception 'D1 guard: work_log / admin_notify / bot_outbox missing: nothing applied';
  end if;
end
$d1_guard$;

-- 1. dedupe memory (one row per condition; plus one 'digest:daily' meta row written by D3)
{ALERT_STATE_DDL}
alter table public.alert_state enable row level security;
revoke all on table public.alert_state from public, anon, authenticated;
comment on table public.alert_state is 'Alert dedupe memory (ZURIEL 2.12.2026): one row per condition (dedupe_key) with level, episode, last immediate alert and digest counters. Written only by fn_alert_gate_v1 / fn_admin_daily_digest_v1; no client access.';

-- 2. the gate
{GATE_FN}
revoke all on function public.fn_alert_gate_v1(text, text, integer, numeric, text, numeric) from public, anon, authenticated;
comment on function public.fn_alert_gate_v1(text, text, integer, numeric, text, numeric) is 'Alert dedupe gate (ZURIEL 2.12.2026): returns FIRST/ESCALATION (caller sends one immediate message) or REPEAT/REOPEN/CLEAR_PENDING/RECOVERED/NONE (caller sends nothing). State in public.alert_state.';

-- 3. fn_health_watch: only the Egress block differs from production (owner, SECURITY DEFINER, search_path and ACL are kept by CREATE OR REPLACE)
{HW_NEW_CREATE}
revoke all on function public.fn_health_watch() from public, anon, authenticated;
grant execute on function public.fn_health_watch() to service_role;

do $d1_check$
begin
  if (select md5(p.prosrc) from pg_proc p where p.oid = to_regprocedure('public.fn_health_watch()')) <> '{HW_NEW}' then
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
"""

D1_ROLLBACK_SQL = SQL_HEAD_COMMON + """--
-- D1 ROLLBACK — restores the exact previous public.fn_health_watch() (the definition read from production on 2.12.2026, md5 {HW_ORIG})
-- and drops the two objects D1 created (public.fn_alert_gate_v1, public.alert_state). The dedupe memory is discarded; the work_log rows
-- written by D1 stay (they are ordinary provenance rows).
-- ORDER: roll back D3 and D2 first (D3's digest reads alert_state). This file refuses to run while fn_admin_daily_digest_v1 exists.
-- GUARD: fn_health_watch() must be the D1 definition ({HW_NEW}) or already the original ({HW_ORIG}).
begin;
set local lock_timeout = '5s';
set local statement_timeout = '60s';

do $d1r_guard$
declare
  v_md5 text;
begin
  select md5(p.prosrc) into v_md5 from pg_proc p where p.oid = to_regprocedure('public.fn_health_watch()');
  if v_md5 is null then raise exception 'D1 rollback guard: public.fn_health_watch() not found: nothing changed'; end if;
  if v_md5 not in ('{HW_NEW}', '{HW_ORIG}') then
    raise exception 'D1 rollback guard: fn_health_watch() md5 % is neither the D1 definition ({HW_NEW}) nor the original ({HW_ORIG}): nothing changed', v_md5;
  end if;
  if to_regprocedure('public.fn_admin_daily_digest_v1(boolean,timestamp with time zone,boolean)') is not null then
    raise exception 'D1 rollback guard: roll back D3 first (fn_admin_daily_digest_v1 reads alert_state): nothing changed';
  end if;
end
$d1r_guard$;

-- the exact original, as read from production (pg_get_functiondef)
{HW_ORIG_CREATE}
revoke all on function public.fn_health_watch() from public, anon, authenticated;
grant execute on function public.fn_health_watch() to service_role;

drop function if exists public.fn_alert_gate_v1(text, text, integer, numeric, text, numeric);
drop table if exists public.alert_state;

do $d1r_check$
begin
  if (select md5(p.prosrc) from pg_proc p where p.oid = to_regprocedure('public.fn_health_watch()')) <> '{HW_ORIG}' then
    raise exception 'D1 rollback check failed: fn_health_watch() is not the original: nothing is committed';
  end if;
  if to_regclass('public.alert_state') is not null or to_regprocedure('public.fn_alert_gate_v1(text,text,integer,numeric,text,numeric)') is not null then
    raise exception 'D1 rollback check failed: a D1 object remains: nothing is committed';
  end if;
end
$d1r_check$;
commit;
"""

# ---------------------------------------------------------------------------------------------------------------------------
# D2 pieces: the cron command is edited by four EXACT fragment replacements (each must occur exactly once)
# ---------------------------------------------------------------------------------------------------------------------------
F0_OLD = "IF extract(hour from (v_now at time zone 'Asia/Jerusalem'))<>9 THEN RETURN; END IF;"
F0_NEW = ("IF extract(hour from (v_now at time zone 'Asia/Jerusalem')) NOT IN (7,8,9) THEN RETURN; END IF; "
          "-- D2 (2.12.2026): window 07-09 (was 09 only) so the report exists before the 08:00 digest; the dedupe key makes later hours no-ops")
F1_OLD = "'/amcha-israel-party-melech-hamashiach','traffic_intelligence','post:37034:'"
F1_NEW = "'/amcha-israel-party-melech-hamashiach','admin:post_watch_daily','post:37034:'"
F2_OLD = ("    insert into public.bot_outbox(done_key,bot,chat_id,reply) values ('ti-watch:'||v_key||':'||v_target,'system',v_target,v_body) on conflict (done_key) do nothing;\n"
          "    v_enqueued:=FOUND;\n")
F2_NEW = ("    -- D2 (ZURIEL 2.12.2026): no immediate WhatsApp for this test; the daily digest (fn_admin_daily_digest_v1) carries the report.\n"
          "    v_enqueued:=false;\n")
F3_OLD = "'whatsapp_enqueued',v_enqueued,"
F3_NEW = "'whatsapp_enqueued',v_enqueued,'whatsapp_route','daily_digest',"
FRAGMENTS = [("F0", F0_OLD, F0_NEW), ("F1", F1_OLD, F1_NEW), ("F2", F2_OLD, F2_NEW), ("F3", F3_OLD, F3_NEW)]

cron55_new = cron55
for name, old, new in FRAGMENTS:
    assert cron55_new.count(old) == 1, f"fragment {name} must occur exactly once"
    cron55_new = cron55_new.replace(old, new)
CRON55_NEW_MD5 = md5(cron55_new)
for tag in ("f0o", "f0n", "f1o", "f1n", "f2o", "f2n", "f3o", "f3n"):
    for _, o, n in FRAGMENTS:
        assert f"${tag}$" not in o and f"${tag}$" not in n

D2_FRAG_DECL = "\n".join(
    f"  {name.lower()}o constant text := ${name.lower()}o${old}${name.lower()}o$;\n  {name.lower()}n constant text := ${name.lower()}n${new}${name.lower()}n$;"
    for name, old, new in FRAGMENTS)

D2_SQL = SQL_HEAD_COMMON + """--
-- D2 — audience-return test ("מבחן חזרת קהל", cron job ti-post-37034-daily-watch) moves from WhatsApp-immediate to the daily digest.
-- FINDING (measured 2.12.2026, 30 days, counts only): the 60 messages are TWO per day, not one: 30 'ti-watch:' rows written explicitly by the
-- cron command and 30 'un-wa:' rows written by trigger trg_user_notification_wa_project (fn_user_notification_wa_project) because the admin's
-- notification_prefs carry channel 'whatsapp' and the notification's source_topic is 'traffic_intelligence'. D2 stops both, with no function change:
--   F1  source_topic 'traffic_intelligence' -> 'admin:post_watch_daily'. The existing trigger gate ("admin:* notifications need the matching
--       admin:* topic opt-in") then skips the projection, because the admin has not opted into that topic. (To get it back immediately one day,
--       add that topic to notification_prefs.topics; nothing else to change.)
--   F2  the explicit bot_outbox insert is removed ('ti-watch:' key).
--   F3  the analytics_cache delivery record says whatsapp_route='daily_digest' (audit), whatsapp_enqueued=false.
--   F0  the hourly job's gate hour 09 -> 07..09 (first run wins via the dedupe key) so the report exists before the 08:00 digest of the same day.
-- UNCHANGED: the report computation, the in-app notification (user_notifications row, kind post_watch_daily, still read in the app), the dedupe key,
-- the schedule ('0 * * * *'), all other columns. The digest (D3) picks the row up (kind = 'post_watch_daily').
-- NOTE on F0: if D2 is applied between 07:00 and 09:00 Israel time, today's run is not lost (the window now covers 07-09).
-- GUARD: cron.job 'ti-post-37034-daily-watch' must have md5(command) = {CRON55} (read 2.12.2026, 12921 chars) [or {CRON55_NEW} = already applied];
--        fn_user_notification_wa_project must still have md5 {WA_PROJECT} (the gate this relies on); every fragment must occur exactly once;
--        the result must have md5 {CRON55_NEW}, else nothing is changed. The change goes through cron.alter_job (schedule, name, active untouched).
-- ROLLBACK: D2-audience-return-test-to-digest.rollback.sql (the exact original command embedded).
begin;
set local lock_timeout = '5s';
set local statement_timeout = '60s';

do $d2$
declare
  v_job bigint;
  v_cur text;
  v_new text;
{FRAG_DECL}
begin
  select jobid, command into v_job, v_cur from cron.job where jobname = 'ti-post-37034-daily-watch';
  if v_job is null then raise exception 'D2 guard: cron job ti-post-37034-daily-watch not found: nothing applied'; end if;
  if md5(v_cur) = '{CRON55_NEW}' then
    raise notice 'D2: already applied (command md5 {CRON55_NEW}); nothing to do';
    return;
  end if;
  if md5(v_cur) <> '{CRON55}' then
    raise exception 'D2 guard: job command md5 % differs from the one read on 2.12.2026 ({CRON55}): nothing applied', md5(v_cur);
  end if;
  if (select md5(p.prosrc) from pg_proc p where p.oid = to_regprocedure('public.fn_user_notification_wa_project()')) is distinct from '{WA_PROJECT}' then
    raise exception 'D2 guard: fn_user_notification_wa_project changed since it was read ({WA_PROJECT}): nothing applied';
  end if;

  v_new := v_cur;
  -- each fragment must occur exactly once
  if (length(v_new) - length(replace(v_new, f0o, ''))) / length(f0o) <> 1
     or (length(v_new) - length(replace(v_new, f1o, ''))) / length(f1o) <> 1
     or (length(v_new) - length(replace(v_new, f2o, ''))) / length(f2o) <> 1
     or (length(v_new) - length(replace(v_new, f3o, ''))) / length(f3o) <> 1 then
    raise exception 'D2 guard: a fragment does not occur exactly once: nothing applied';
  end if;
  v_new := replace(replace(replace(replace(v_new, f0o, f0n), f1o, f1n), f2o, f2n), f3o, f3n);
  if md5(v_new) <> '{CRON55_NEW}' then
    raise exception 'D2 guard: result md5 % is not the reviewed {CRON55_NEW}: nothing applied', md5(v_new);
  end if;

  perform cron.alter_job(job_id := v_job, command := v_new);

  select command into v_cur from cron.job where jobid = v_job;
  if md5(v_cur) <> '{CRON55_NEW}' then raise exception 'D2 check failed: stored command md5 %: nothing is committed', md5(v_cur); end if;
  if (select schedule from cron.job where jobid = v_job) <> '0 * * * *' or not (select active from cron.job where jobid = v_job) then
    raise exception 'D2 check failed: schedule/active changed: nothing is committed';
  end if;
end
$d2$;
commit;
"""

D2_ROLLBACK_SQL = SQL_HEAD_COMMON + """--
-- D2 ROLLBACK — restores the exact previous command of cron job ti-post-37034-daily-watch (read from production 2.12.2026, md5 {CRON55}, 12921 chars).
-- GUARD: the stored command must be the D2 one ({CRON55_NEW}) or already the original ({CRON55}). After the restore the md5 is checked again.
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
  if md5(v_cur) = '{CRON55}' then
    raise notice 'D2 rollback: already the original command; nothing to do';
    return;
  end if;
  if md5(v_cur) <> '{CRON55_NEW}' then
    raise exception 'D2 rollback guard: command md5 % is neither the D2 one ({CRON55_NEW}) nor the original ({CRON55}): nothing changed', md5(v_cur);
  end if;
  perform cron.alter_job(job_id := v_job, command := $orig_cron55${CRON55_TEXT}$orig_cron55$);
  select command into v_cur from cron.job where jobid = v_job;
  if md5(v_cur) <> '{CRON55}' then raise exception 'D2 rollback check failed: restored md5 %: nothing is committed', md5(v_cur); end if;
end
$d2r$;
commit;
"""

# ---------------------------------------------------------------------------------------------------------------------------
# D3 pieces
# ---------------------------------------------------------------------------------------------------------------------------
def DUR(x):
    return ("case when ({x}) >= 48 then round(({x}) / 24)::int || ' ימים' when round(({x}))::int = 0 then 'פחות משעה' "
            "when round(({x}))::int = 1 then 'שעה' else round(({x}))::int || ' שעות' end").replace("{x}", x)


LABEL = ("case dedupe_key when 'egress:sensor_stale' then 'Egress · חיישן תקוע' "
         "when 'egress:breach' then 'Egress · חריגת Storage' else dedupe_key end")

DIGEST_FN = r"""create or replace function public.fn_admin_daily_digest_v1(
  p_force boolean default false,
  p_at timestamptz default now(),
  p_dry_run boolean default false
)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $digest$
-- Daily admin digest (ZURIEL 2.12.2026): ONE WhatsApp message per day at 08:00 Asia/Jerusalem through the existing public.notify_admin().
-- Content comes only from existing data: public.alert_state (open / recovered / suppressed repeats), public.work_log (immediate alerts sent
-- since the previous digest), public.security_alerts, cron.job_run_details, public.user_notifications (kind post_watch_daily = the
-- audience-return test), public.system_suggestions (pending decisions) and, on Sundays, the weekly pulse the old system_watchman_run sent.
-- p_force: skip the hour and the once-a-day gate (manual run). p_dry_run: build and RETURN the text, change nothing, send nothing
-- (it also skips detect_suggestions(), which writes). Silent day (nothing news-worthy) = no message.
declare
  c_tz constant text := 'Asia/Jerusalem';
  v_local timestamp := (p_at at time zone 'Asia/Jerusalem');
  v_day date := (p_at at time zone 'Asia/Jerusalem')::date;
  v_meta public.alert_state%rowtype;
  v_since timestamptz;
  v_parts text[] := '{}';
  v_events text[] := '{}';
  v_block text;
  v_n1 integer;
  v_n2 integer;
  v_text text;
  v_test text;
  v_pulse jsonb;
  v_detected jsonb;
  v_sent jsonb;
  v_queued integer := 0;
  v_worth boolean;
begin
  if not p_force and extract(hour from v_local) <> 8 then
    return jsonb_build_object('ok', true, 'sent', false, 'reason', 'not_digest_hour');
  end if;
  if not p_dry_run and not pg_try_advisory_xact_lock(hashtextextended('fn_admin_daily_digest_v1', 0)) then
    return jsonb_build_object('ok', true, 'sent', false, 'reason', 'busy');
  end if;

  select * into v_meta from public.alert_state where dedupe_key = 'digest:daily';
  if found and not p_force and v_meta.payload->>'last_run_day' = v_day::text then
    return jsonb_build_object('ok', true, 'sent', false, 'reason', 'already_ran_today');
  end if;
  v_since := coalesce(v_meta.last_digest_at, p_at - interval '24 hours');
  if v_since >= p_at then v_since := p_at - interval '24 hours'; end if;

  -- 1. open items now (the daily reminder of anything still open)
  begin
    select string_agg('• ' || {LABEL}
        || ' — ' || case level when 2 then 'קריטי' else 'אזהרה' end
        || ', פתוח ' || {DUR_OPEN}
        || ' · נראה ' || occurrences || ' פעמים'
        || case when reopen_count > 0 then ' · נפתח מחדש ' || reopen_count || ' פעמים' else '' end
        || coalesce(' · התראה מיידית אחרונה ' || to_char(last_immediate_at at time zone c_tz, 'DD.MM HH24:MI'), '')
        || case when dedupe_key = 'egress:breach'
                 and exists (select 1 from public.alert_state z where z.dedupe_key = 'egress:sensor_stale' and z.state = 'open')
                then ' · החיישן תקוע כרגע: המצב אינו ידוע' else '' end
        || case when detail is not null then E'\n   ' || left(detail, 200) else '' end,
      E'\n' order by level desc, episode_started_at)
      into v_block
      from public.alert_state where category <> 'digest' and state = 'open';
    if v_block is not null then
      v_parts := array_append(v_parts, E'🔴 פתוח עכשיו\n' || v_block);
      v_events := array_append(v_events, 'open');
    end if;
  exception when others then
    v_parts := array_append(v_parts, '⚠️ המקטע «פתוח עכשיו» לא זמין');
  end;

  -- 2. recovered since the previous digest (reported once)
  begin
    select string_agg('• ' || {LABEL} || ' — הוסדר ' || to_char(recovered_at at time zone c_tz, 'DD.MM HH24:MI')
        || ' (נמשך ' || {DUR_REC} || ')',
      E'\n' order by recovered_at)
      into v_block
      from public.alert_state where category <> 'digest' and recovered_note_pending;
    if v_block is not null then
      v_parts := array_append(v_parts, E'✅ הוסדר מאז התמצית הקודמת\n' || v_block);
      v_events := array_append(v_events, 'recovered');
    end if;
  exception when others then
    v_parts := array_append(v_parts, '⚠️ המקטע «הוסדר» לא זמין');
  end;

  -- 3. repeats that were NOT sent as alerts
  begin
    select coalesce(sum(suppressed_since_digest), 0)::int,
           string_agg({LABEL} || ' ' || suppressed_since_digest, ' · ' order by dedupe_key) filter (where suppressed_since_digest > 0)
      into v_n1, v_block
      from public.alert_state where category <> 'digest';
    if v_n1 > 0 then
      v_parts := array_append(v_parts, '🔁 חזרות שלא נשלחו כהתראה (בדיקות של 15 דקות) מאז התמצית הקודמת: ' || v_n1 || ' — ' || v_block);
      v_events := array_append(v_events, 'suppressed');
    end if;
  exception when others then
    v_parts := array_append(v_parts, '⚠️ המקטע «חזרות» לא זמין');
  end;

  -- 4. immediate alerts that DID go out since the previous digest (work_log, existing rows)
  begin
    select coalesce(sum(n), 0)::int, string_agg(label || ' ' || n, ' · ' order by label)
      into v_n1, v_block
      from (select regexp_replace(regexp_replace(topic, '^🚨\s*', ''), '\s*\(אוטומטי\)\s*$', '') as label, count(*) as n
              from public.work_log
             where topic like '🚨%' and coalesce(status, '') <> 'recovered' and created_at > v_since and created_at <= p_at
             group by 1) s;
    if v_n1 > 0 then
      v_parts := array_append(v_parts, '📨 התראות מיידיות מאז התמצית הקודמת: ' || v_n1 || ' — ' || v_block);
      v_events := array_append(v_events, 'immediate');
    end if;
  exception when others then
    v_parts := array_append(v_parts, '⚠️ המקטע «התראות מיידיות» לא זמין');
  end;

  -- 5. security alerts (security_alerts has no severity column and no push path today: new rows are only counted here)
  begin
    select count(*) filter (where ts > v_since and ts <= p_at), count(*) filter (where not coalesce(acked, false))
      into v_n1, v_n2 from public.security_alerts;
    if v_n1 > 0 then
      v_parts := array_append(v_parts, '🛡️ אבטחה — התראות חדשות מאז התמצית הקודמת: ' || v_n1 || ' (פתוחות בסך הכול ' || v_n2 || ')');
      v_events := array_append(v_events, 'security');
    end if;
  exception when others then
    v_parts := array_append(v_parts, '⚠️ המקטע «אבטחה» לא זמין');
  end;

  -- 6. scheduled jobs that failed in the last 24h (cron.job_run_details; a persistent failure is visible here every morning)
  begin
    select coalesce(sum(n), 0)::int, string_agg(jobname || ' ×' || n, ' · ' order by n desc, jobname)
      into v_n1, v_block
      from (select j.jobname, count(*) as n
              from cron.job_run_details d join cron.job j on j.jobid = d.jobid
             where d.status = 'failed' and d.start_time > p_at - interval '24 hours' and d.start_time <= p_at
             group by j.jobname order by 2 desc limit 5) s;
    if v_n1 > 0 then
      v_parts := array_append(v_parts, '⏱ משימות מתוזמנות שנכשלו ב־24 השעות האחרונות: ' || v_block);
      v_events := array_append(v_events, 'cron_failed');
    end if;
  exception when others then
    v_parts := array_append(v_parts, '⚠️ המקטע «משימות מתוזמנות» לא זמין');
  end;

  -- 7. the audience-return test (kind post_watch_daily): its report body, once a day, here instead of its own WhatsApp message
  begin
    select left(body, 1500) into v_test from public.user_notifications
     where kind = 'post_watch_daily' and created_at > v_since and created_at <= p_at order by created_at desc limit 1;
    if v_test is not null then
      v_parts := array_append(v_parts, E'🧪 ' || v_test);
      v_events := array_append(v_events, 'audience_test');
    elsif exists (select 1 from public.user_notifications where kind = 'post_watch_daily' and created_at > p_at - interval '7 days') then
      v_parts := array_append(v_parts, '🧪 מבחן חזרת קהל — עמך ישראל: לא נוצר דוח חדש מאז התמצית הקודמת');
      v_events := array_append(v_events, 'audience_test_missing');
    end if;
  exception when others then
    v_parts := array_append(v_parts, '⚠️ המקטע «מבחן חזרת קהל» לא זמין');
  end;

  -- 8. weekly pulse, Sundays only (the cadence of the old system-watchman-weekly job; detect_suggestions() is only called from here now)
  begin
    if extract(dow from v_local) = 0 then
      if not p_dry_run then
        begin v_detected := public.detect_suggestions(); exception when others then v_detected := null; end;
      end if;
      v_pulse := coalesce(public.site_pulse(7), '{}'::jsonb);
      v_parts := array_append(v_parts, concat_ws(E'\n', '🧠 דופק סוד 1820 · 7 ימים',
        format('🤖 ניתוחי AI: %s', coalesce(v_pulse->>'ai_analyses', '0')),
        format('🔬 המשיכו לחקור: %s%% · הוסיפו למחקר: %s%%', coalesce(v_pulse->>'ai_continue_rate', '0'), coalesce(v_pulse->>'ai_research_rate', '0')),
        format('🌌 ממצאים חדשים: %s · גשרי שפה: %s', coalesce(v_pulse->>'new_findings', '0'), coalesce(v_pulse->>'new_bridges', '0')),
        format('✍️ ממתינים לדירוג: %s', coalesce(v_pulse->>'pending_ratings', '0'))));
      v_events := array_append(v_events, 'weekly_pulse');
    end if;
  exception when others then
    v_parts := array_append(v_parts, '⚠️ המקטע «דופק שבועי» לא זמין');
  end;

  -- 9. decisions waiting for ZURIEL (system_suggestions pending): the count always, the top three, and what is new
  begin
    select count(*), count(*) filter (where created_at > v_since and created_at <= p_at) into v_n1, v_n2
      from public.system_suggestions where status = 'pending';
    if v_n1 > 0 then
      select string_agg('• ' || left(title, 90) || coalesce(' (' || confidence || '%)', ''), E'\n' order by confidence desc nulls last, created_at desc)
        into v_block
        from (select title, confidence, created_at from public.system_suggestions where status = 'pending'
               order by confidence desc nulls last, created_at desc limit 3) t;
      v_parts := array_append(v_parts, '🧠 ממתין להחלטה: ' || v_n1 || ' המלצות מערכת (' || v_n2 || ' חדשות מאז התמצית הקודמת). מובילות:' || E'\n' || v_block);
      if v_n2 > 0 then v_events := array_append(v_events, 'pending_new'); end if;
    end if;
  exception when others then
    v_parts := array_append(v_parts, '⚠️ המקטע «המלצות מערכת» לא זמין');
  end;

  v_worth := coalesce(array_length(v_events, 1), 0) > 0;
  if cardinality(v_parts) = 0 then v_parts := array_append(v_parts, '✅ אין פריטים פתוחים או חדשים'); end if;
  v_text := '📋 תמצית יומית — סוד 1820 · ' || to_char(v_day, 'DD.MM.YYYY') || E'\n\n'
         || array_to_string(v_parts, E'\n\n') || E'\n\n👉 https://sod1820.co.il/2029/control';
  if length(v_text) > 3500 then v_text := left(v_text, 3450) || E'\n…(קוצר)'; end if;

  if p_dry_run then
    return jsonb_build_object('ok', true, 'sent', false, 'dry_run', true, 'would_send', v_worth or p_force, 'sections', to_jsonb(v_events),
                              'chars', length(v_text), 'since', v_since, 'text', v_text);
  end if;

  if not v_worth and not p_force then
    insert into public.alert_state (dedupe_key, category, state, level, payload)
    values ('digest:daily', 'digest', 'meta', 0, jsonb_build_object('last_run_day', v_day::text, 'last_run_result', 'silent'))
    on conflict (dedupe_key) do update set payload = public.alert_state.payload || jsonb_build_object('last_run_day', v_day::text, 'last_run_result', 'silent'),
                                           updated_at = now();
    return jsonb_build_object('ok', true, 'sent', false, 'reason', 'nothing_worth_reporting');
  end if;

  v_sent := public.notify_admin(v_text, null);
  v_queued := coalesce((v_sent->>'queued')::int, 0);
  if v_queued = 0 then
    return jsonb_build_object('ok', false, 'sent', false, 'reason', 'enqueue_failed', 'notify', v_sent);
  end if;

  -- the digest consumed what it reported
  update public.alert_state set suppressed_since_digest = 0, recovered_note_pending = false, updated_at = now()
   where category <> 'digest' and (suppressed_since_digest <> 0 or recovered_note_pending);
  insert into public.alert_state (dedupe_key, category, state, level, last_digest_at, payload)
  values ('digest:daily', 'digest', 'meta', 0, p_at,
          jsonb_build_object('last_run_day', v_day::text, 'last_sent_day', v_day::text, 'last_run_result', 'sent', 'chars', length(v_text), 'sections', to_jsonb(v_events)))
  on conflict (dedupe_key) do update set last_digest_at = excluded.last_digest_at, payload = public.alert_state.payload || excluded.payload, updated_at = now();

  return jsonb_build_object('ok', true, 'sent', true, 'queued', v_queued, 'sections', to_jsonb(v_events), 'chars', length(v_text));
end;
$digest$;""".replace("{LABEL}", LABEL).replace("{DUR_OPEN}", DUR("extract(epoch from (p_at - episode_started_at)) / 3600")).replace("{DUR_REC}", DUR("coalesce(last_recovered_hours, 0)"))

DIGEST_MD5 = md5(DIGEST_FN)  # md5 of the whole create statement text (for reference only); the guard uses md5(prosrc), computed below
_m = re.search(r"as \$digest\$(.*)\$digest\$;$", DIGEST_FN, re.S)
DIGEST_BODY_MD5 = md5(_m.group(1))

CRON113_NEW_SCHEDULE = "0 5,6 * * *"
CRON113_NEW_COMMAND = "select public.fn_admin_daily_digest_v1(false);"
CRON113_OLD_SCHEDULE = "0 8 * * 0"

D3_SQL = SQL_HEAD_COMMON + """--
-- D3 — the daily digest. Two SEPARATE blocks; apply block A, check it with the dry-run below, and only then apply block B.
--   BLOCK A  (function only; no behaviour change by itself): public.fn_admin_daily_digest_v1(p_force, p_at, p_dry_run).
--   BLOCK B  (CRON CHANGE, the only statement that changes when messages are sent): job 113 'system-watchman-weekly' (name kept) goes from
--            weekly ('0 8 * * 0', select public.system_watchman_run(false)) to daily ('0 5,6 * * *', select public.fn_admin_daily_digest_v1(false)).
--            pg_cron runs in GMT; 05:00 and 06:00 UTC are 08:00 Israel time in summer and winter, and the function's own gate
--            (local hour = 8, once per local day) makes exactly one of the two runs act. The old weekly pulse and detect_suggestions() move
--            into the Sunday digest, because the old job was the only caller of detect_suggestions().
--            public.system_watchman_run and public.admin_fire_watchman are NOT changed (the manual button keeps working).
-- DRY-RUN after block A (read-only, sends nothing, changes nothing):
--   select public.fn_admin_daily_digest_v1(true, now(), true)->>'text';
-- GUARDS: block A needs D1 (alert_state, fn_alert_gate_v1), notify_admin md5 {NOTIFY}, detect_suggestions() and site_pulse(integer) returning jsonb.
--         block B needs block A's function (md5 {DIGEST_BODY}) and job 113 exactly as read (md5(command) {CRON113}, schedule '0 8 * * 0', active).
-- ROLLBACK: D3-daily-digest.rollback.sql (restores job 113 exactly, then drops the function and the 'digest:daily' meta row).

-- ===================================== BLOCK A — FUNCTION =====================================
begin;
set local lock_timeout = '5s';
set local statement_timeout = '60s';

do $d3a_guard$
begin
  if to_regclass('public.alert_state') is null or to_regprocedure('public.fn_alert_gate_v1(text,text,integer,numeric,text,numeric)') is null then
    raise exception 'D3 guard: apply D1 first (alert_state / fn_alert_gate_v1 missing): nothing applied';
  end if;
  if (select md5(p.prosrc) from pg_proc p where p.oid = to_regprocedure('public.notify_admin(text,text)')) is distinct from '{NOTIFY}' then
    raise exception 'D3 guard: notify_admin(text,text) changed since it was read ({NOTIFY}): nothing applied';
  end if;
  if (select p.prorettype::regtype::text from pg_proc p where p.oid = to_regprocedure('public.detect_suggestions()')) is distinct from 'jsonb'
     or (select p.prorettype::regtype::text from pg_proc p where p.oid = to_regprocedure('public.site_pulse(integer)')) is distinct from 'jsonb' then
    raise exception 'D3 guard: detect_suggestions() / site_pulse(integer) missing or not jsonb: nothing applied';
  end if;
  if to_regclass('public.security_alerts') is null or to_regclass('public.system_suggestions') is null or to_regclass('public.user_notifications') is null
     or to_regclass('cron.job_run_details') is null then
    raise exception 'D3 guard: a source table is missing: nothing applied';
  end if;
end
$d3a_guard$;

{DIGEST_FN}
revoke all on function public.fn_admin_daily_digest_v1(boolean, timestamp with time zone, boolean) from public, anon, authenticated;
comment on function public.fn_admin_daily_digest_v1(boolean, timestamp with time zone, boolean) is 'Daily admin digest (ZURIEL 2.12.2026): one notify_admin() message at 08:00 Asia/Jerusalem from alert_state, work_log, security_alerts, cron failures, the audience-return test and pending suggestions. p_dry_run returns the text without sending.';

do $d3a_check$
begin
  if (select md5(p.prosrc) from pg_proc p where p.oid = to_regprocedure('public.fn_admin_daily_digest_v1(boolean,timestamp with time zone,boolean)')) <> '{DIGEST_BODY}' then
    raise exception 'D3 check failed: digest function is not the proposed one: nothing is committed';
  end if;
  if has_function_privilege('anon', 'public.fn_admin_daily_digest_v1(boolean,timestamp with time zone,boolean)', 'execute')
     or has_function_privilege('authenticated', 'public.fn_admin_daily_digest_v1(boolean,timestamp with time zone,boolean)', 'execute') then
    raise exception 'D3 check failed: a client role can execute the digest: nothing is committed';
  end if;
end
$d3a_check$;
commit;

-- ===================================== BLOCK B — CRON CHANGE (separate statement block) =====================================
-- Apply only after block A and a reviewed dry-run. This is the statement that changes WHEN messages are sent.
begin;
set local lock_timeout = '5s';
set local statement_timeout = '60s';

do $d3b$
declare
  v_job bigint;
  v_cmd text;
  v_sched text;
begin
  if (select md5(p.prosrc) from pg_proc p where p.oid = to_regprocedure('public.fn_admin_daily_digest_v1(boolean,timestamp with time zone,boolean)')) is distinct from '{DIGEST_BODY}' then
    raise exception 'D3 block B guard: apply block A first (digest function missing or different): nothing applied';
  end if;
  select jobid, command, schedule into v_job, v_cmd, v_sched from cron.job where jobname = 'system-watchman-weekly';
  if v_job is null then raise exception 'D3 block B guard: cron job system-watchman-weekly not found: nothing applied'; end if;
  if v_cmd = '{CRON113_NEW_COMMAND}' and v_sched = '{CRON113_NEW_SCHEDULE}' then
    raise notice 'D3 block B: already applied; nothing to do';
    return;
  end if;
  if md5(v_cmd) <> '{CRON113}' or v_sched <> '{CRON113_OLD_SCHEDULE}' or not (select active from cron.job where jobid = v_job) then
    raise exception 'D3 block B guard: job 113 is not as read on 2.12.2026 (command md5 {CRON113}, schedule {CRON113_OLD_SCHEDULE}, active): nothing applied';
  end if;
  perform cron.alter_job(job_id := v_job, schedule := '{CRON113_NEW_SCHEDULE}', command := '{CRON113_NEW_COMMAND}');
  select command, schedule into v_cmd, v_sched from cron.job where jobid = v_job;
  if v_cmd <> '{CRON113_NEW_COMMAND}' or v_sched <> '{CRON113_NEW_SCHEDULE}' or not (select active from cron.job where jobid = v_job) then
    raise exception 'D3 block B check failed: job 113 is not as intended: nothing is committed';
  end if;
end
$d3b$;
commit;
"""

D3_ROLLBACK_SQL = SQL_HEAD_COMMON + """--
-- D3 ROLLBACK — two blocks, in this order.
--   BLOCK 1 restores cron job 113 'system-watchman-weekly' EXACTLY (schedule '0 8 * * 0', command ' select public.system_watchman_run(false); ' = md5 {CRON113}, 43 chars).
--   BLOCK 2 drops public.fn_admin_daily_digest_v1 and the 'digest:daily' meta row of alert_state (D1's table and the other rows stay).
-- GUARD: block 1 accepts job 113 as D3 left it (or already restored); block 2 accepts the digest function as D3 created it (or already absent).

-- ===================================== BLOCK 1 — CRON RESTORE =====================================
begin;
set local lock_timeout = '5s';
set local statement_timeout = '60s';

do $d3r1$
declare
  v_job bigint;
  v_cmd text;
  v_sched text;
begin
  select jobid, command, schedule into v_job, v_cmd, v_sched from cron.job where jobname = 'system-watchman-weekly';
  if v_job is null then raise exception 'D3 rollback guard: cron job system-watchman-weekly not found: nothing changed'; end if;
  if md5(v_cmd) = '{CRON113}' and v_sched = '{CRON113_OLD_SCHEDULE}' then
    raise notice 'D3 rollback block 1: already the original; nothing to do';
    return;
  end if;
  if v_cmd <> '{CRON113_NEW_COMMAND}' or v_sched <> '{CRON113_NEW_SCHEDULE}' then
    raise exception 'D3 rollback guard: job 113 is neither as D3 left it nor the original: nothing changed';
  end if;
  perform cron.alter_job(job_id := v_job, schedule := '{CRON113_OLD_SCHEDULE}', command := $orig_cron113${CRON113_TEXT}$orig_cron113$);
  select command, schedule into v_cmd, v_sched from cron.job where jobid = v_job;
  if md5(v_cmd) <> '{CRON113}' or v_sched <> '{CRON113_OLD_SCHEDULE}' or not (select active from cron.job where jobid = v_job) then
    raise exception 'D3 rollback check failed: job 113 not restored exactly: nothing is committed';
  end if;
end
$d3r1$;
commit;

-- ===================================== BLOCK 2 — DROP THE DIGEST =====================================
begin;
set local lock_timeout = '5s';
set local statement_timeout = '60s';

do $d3r2$
declare
  v_md5 text;
begin
  select md5(p.prosrc) into v_md5 from pg_proc p where p.oid = to_regprocedure('public.fn_admin_daily_digest_v1(boolean,timestamp with time zone,boolean)');
  if v_md5 is not null and v_md5 <> '{DIGEST_BODY}' then
    raise exception 'D3 rollback guard: the digest function is not the one D3 created (md5 %): nothing changed', v_md5;
  end if;
  if exists (select 1 from cron.job where command ~ 'fn_admin_daily_digest_v1[[:space:]]*\\(') then
    raise exception 'D3 rollback guard: a cron job still calls the digest: run block 1 first: nothing changed';
  end if;
end
$d3r2$;

drop function if exists public.fn_admin_daily_digest_v1(boolean, timestamp with time zone, boolean);
delete from public.alert_state where dedupe_key = 'digest:daily';

do $d3r2c$
begin
  if to_regprocedure('public.fn_admin_daily_digest_v1(boolean,timestamp with time zone,boolean)') is not null then
    raise exception 'D3 rollback check failed: the digest function remains: nothing is committed';
  end if;
end
$d3r2c$;
commit;
"""


def fill(tpl, **kw):
    out = tpl
    for k, v in kw.items():
        out = out.replace("{" + k + "}", v)
    left = re.findall(r"\{[A-Z0-9_]+\}", out)
    assert not left, f"unfilled placeholders: {set(left)}"
    return out


HW_NEW_CREATE = hw_create("fn_health_watch_v2", hw_new_body)
HW_ORIG_CREATE = hw_create("fn_health_watch_orig", hw_body)

d1 = fill(D1_SQL, HW_ORIG=HW_ORIG_MD5, HW_NEW=HW_NEW_MD5, NOTIFY=NOTIFY_MD5, EGRESS=EGRESS_FN_MD5,
          ALERT_STATE_DDL=ALERT_STATE_DDL, GATE_FN=GATE_FN, HW_NEW_CREATE=HW_NEW_CREATE)
d1r = fill(D1_ROLLBACK_SQL, HW_ORIG=HW_ORIG_MD5, HW_NEW=HW_NEW_MD5, HW_ORIG_CREATE=HW_ORIG_CREATE)
d2 = fill(D2_SQL, CRON55=CRON55_MD5, CRON55_NEW=CRON55_NEW_MD5, WA_PROJECT=WA_PROJECT_MD5, FRAG_DECL=D2_FRAG_DECL)
d2r = fill(D2_ROLLBACK_SQL, CRON55=CRON55_MD5, CRON55_NEW=CRON55_NEW_MD5, CRON55_TEXT=cron55)
d3 = fill(D3_SQL, NOTIFY=NOTIFY_MD5, DIGEST_BODY=DIGEST_BODY_MD5, DIGEST_FN=DIGEST_FN, CRON113=CRON113_MD5,
          CRON113_NEW_COMMAND=CRON113_NEW_COMMAND, CRON113_NEW_SCHEDULE=CRON113_NEW_SCHEDULE, CRON113_OLD_SCHEDULE=CRON113_OLD_SCHEDULE)
d3r = fill(D3_ROLLBACK_SQL, CRON113=CRON113_MD5, CRON113_NEW_COMMAND=CRON113_NEW_COMMAND, CRON113_NEW_SCHEDULE=CRON113_NEW_SCHEDULE,
           CRON113_OLD_SCHEDULE=CRON113_OLD_SCHEDULE, CRON113_TEXT=cron113, DIGEST_BODY=DIGEST_BODY_MD5)

wr("D1-health-watch-dedupe.sql", d1)
wr("D1-health-watch-dedupe.rollback.sql", d1r)
wr("D2-audience-return-test-to-digest.sql", d2)
wr("D2-audience-return-test-to-digest.rollback.sql", d2r)
wr("D3-daily-digest.sql", d3)
wr("D3-daily-digest.rollback.sql", d3r)


def udiff(a, b, na, nb):
    return "".join(difflib.unified_diff(a.splitlines(True), b.splitlines(True), na, nb, n=2))


wr("D1-diff-vs-original.diff", udiff(hw_body, hw_new_body, "production fn_health_watch() prosrc (md5 " + HW_ORIG_MD5 + ")", "D1 fn_health_watch() prosrc (md5 " + HW_NEW_MD5 + ")"))
wr("D2-cron-command-diff.diff", udiff(cron55, cron55_new, "production cron.job 55 command (md5 " + CRON55_MD5 + ")", "D2 cron.job 55 command (md5 " + CRON55_NEW_MD5 + ")"))

# constants for the test script and README
consts = {
    "HW_ORIG_MD5": HW_ORIG_MD5, "HW_NEW_MD5": HW_NEW_MD5, "CRON55_MD5": CRON55_MD5, "CRON55_NEW_MD5": CRON55_NEW_MD5,
    "CRON113_MD5": CRON113_MD5, "DIGEST_BODY_MD5": DIGEST_BODY_MD5, "NOTIFY_MD5": NOTIFY_MD5, "WA_PROJECT_MD5": WA_PROJECT_MD5,
    "WATCHMAN_MD5": WATCHMAN_MD5, "EGRESS_FN_MD5": EGRESS_FN_MD5,
}
wr("constants.env", "".join(f"{k}={v}\n" for k, v in consts.items()))
print("built; constants:")
for k, v in consts.items():
    print(f"  {k}={v}")

# README: static text with marker blocks; this fills the hash table and the sha prefixes used in the approval sentences
readme = os.path.join(HERE, "00-README.md")
if os.path.exists(readme):
    txt = open(readme, encoding="utf-8", newline="").read()
    files = ["D1-health-watch-dedupe.sql", "D1-health-watch-dedupe.rollback.sql", "D2-audience-return-test-to-digest.sql",
             "D2-audience-return-test-to-digest.rollback.sql", "D3-daily-digest.sql", "D3-daily-digest.rollback.sql",
             "DESIGN.md", "test-alerts-realpg.sh", "test-run-20261202.log", "build-proposals.py", "D1-diff-vs-original.diff", "D2-cron-command-diff.diff",
             "constants.env", "originals/fn_health_watch.orig.sql", "originals/notify_admin.orig.sql",
             "originals/fn_storage_egress_observed_24h.orig.sql", "originals/fn_user_notification_wa_project.orig.sql",
             "originals/system_watchman_run.orig.sql", "originals/cron55.command.txt", "originals/cron113.command.txt"]
    rows = []
    for f in files:
        rows.append(f"| `{f}` | `{sha256_file(f)}` |" if os.path.exists(os.path.join(HERE, f)) else f"| `{f}` | (missing) |")
    table = "| file | sha256 |\n|---|---|\n" + "\n".join(rows)
    for k, v in consts.items():
        txt = txt.replace("{" + k + "}", v)
    txt = txt.replace("{HW_NEW}", HW_NEW_MD5).replace("{CRON55_NEW}", CRON55_NEW_MD5)
    stale = set(re.findall(r"\b[0-9a-f]{32}\b", txt)) - set(consts.values())
    assert not stale, f"README carries an md5 that is not a current constant: {stale}"
    txt = re.sub(r"<!--HASHES-->.*?<!--/HASHES-->", lambda m: "<!--HASHES-->\n" + table + "\n<!--/HASHES-->", txt, flags=re.S)
    for key, f in [("SHA_D1", "D1-health-watch-dedupe.sql"), ("SHA_D1R", "D1-health-watch-dedupe.rollback.sql"),
                   ("SHA_D2", "D2-audience-return-test-to-digest.sql"), ("SHA_D2R", "D2-audience-return-test-to-digest.rollback.sql"),
                   ("SHA_D3", "D3-daily-digest.sql"), ("SHA_D3R", "D3-daily-digest.rollback.sql")]:
        txt = re.sub(rf"<!--{key}-->.*?<!--/{key}-->", lambda m, k=key, f=f: f"<!--{k}-->{sha256_file(f)[:16]}<!--/{k}-->", txt)
    wr("00-README.md", txt)
    print("README hash table and sha prefixes updated")
