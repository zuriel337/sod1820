#!/usr/bin/env bash
# 337 (2.12.2026): isolated test of the alerts proposals D1 (health-watch dedupe), D2 (audience-return test to digest), D3 (daily digest)
# and of their rollbacks, against a THROWAWAY local PostgreSQL 16 (initdb in a temp dir, unix socket only, port 54397, removed on exit).
# NOT production and never connected to Supabase. The ORIGINAL production definitions (read 2.12.2026, md5-verified against production)
# are loaded from ./originals: fn_health_watch, notify_admin, fn_storage_egress_observed_24h, fn_user_notification_wa_project,
# system_watchman_run and the two cron commands. Only the TABLES and a few helper functions they touch are stand-ins.
# Time is simulated by moving all history into the past (test_age) because now() is fixed inside a transaction; the code under test is unchanged.
set -euo pipefail
HERE=$(cd "$(dirname "$0")" && pwd)
ORIGD="$HERE/originals"
# shellcheck disable=SC1091
. "$HERE/constants.env"
PG_BIN=${PG_BIN:-/usr/lib/postgresql/16/bin}
PORT=${PORT:-54397}
TMP=$(mktemp -d); chmod 755 "$TMP"
RUN=(); if [ "$(id -u)" = 0 ]; then RUN=(su "${PG_USER:-postgres}" -s /bin/bash -c); fi
as() { if [ ${#RUN[@]} -gt 0 ]; then "${RUN[@]}" "$1"; else bash -c "$1"; fi; }
chown "${PG_USER:-postgres}" "$TMP" 2>/dev/null || true
as "$PG_BIN/initdb -D $TMP/data -A trust -U postgres -E UTF8 --locale=C.utf8 >/dev/null"
as "$PG_BIN/pg_ctl -D $TMP/data -o '-k $TMP -p $PORT -c listen_addresses=' -l $TMP/log -w start >/dev/null"
trap 'as "$PG_BIN/pg_ctl -D $TMP/data -m immediate stop >/dev/null" || true; rm -rf "$TMP"' EXIT
export PGCLIENTENCODING=UTF8
PSQL=("$PG_BIN/psql" -h "$TMP" -p "$PORT" -U postgres -d postgres -v ON_ERROR_STOP=1)
Q() { "${PSQL[@]}" -qtAX "$@"; }
F() { "${PSQL[@]}" -qX -f "$1" >/dev/null; }
FS() { (cat "$1"; echo ';') | "${PSQL[@]}" -qX >/dev/null; }      # pg_get_functiondef output has no trailing semicolon
pass=0
check() { if [ "$1" = "$2" ]; then pass=$((pass+1)); echo "PASS $3"; else echo "FAIL $3 (got '$1', want '$2')"; exit 1; fi; }
checkge() { if [ "$1" -ge "$2" ]; then pass=$((pass+1)); echo "PASS $3 ($1 >= $2)"; else echo "FAIL $3 (got '$1', want >= $2)"; exit 1; fi; }
refused_file() { if "${PSQL[@]}" -qX -f "$1" >/dev/null 2>"$TMP/err.txt"; then echo "FAIL $2 (was not refused)"; exit 1; fi; pass=$((pass+1)); echo "PASS $2"; echo "     guard: $(grep -m1 -o 'ERROR:.*' "$TMP/err.txt" | cut -c1-230)"; }
has() { if grep -qF -- "$2" "$1"; then pass=$((pass+1)); echo "PASS $3"; else echo "FAIL $3 (missing: $2)"; sed 's/^/    | /' "$1" | head -60; exit 1; fi; }
hasnt() { if grep -qF -- "$2" "$1"; then echo "FAIL $3 (unexpected: $2)"; exit 1; else pass=$((pass+1)); echo "PASS $3"; fi; }
outbox() { Q -c "select count(*) from public.bot_outbox where reply like '$1%'"; }
outbox_has() { Q -c "select count(*) from public.bot_outbox where reply like '%$1%'"; }
echo "# PostgreSQL: $(Q -c 'select version()' | cut -c1-40)  (production runs 17.6; no 17-only syntax is used)"

# ------------------------------------------------------------------------------------------------------------------------------
# 0. STAND-IN TABLES (columns copied from the production catalog read 2.12.2026) + helpers. The functions under test are the real ones.
# ------------------------------------------------------------------------------------------------------------------------------
Q <<'SQL'
do $$ begin
  if not exists (select 1 from pg_roles where rolname='anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname='authenticated') then create role authenticated nologin; end if;
  if not exists (select 1 from pg_roles where rolname='service_role') then create role service_role nologin; end if;
end $$;
create schema auth;
create table auth.users (id uuid primary key default gen_random_uuid(), email text);
create schema cron;
create table cron.job (jobid bigserial primary key, schedule text not null, command text not null, nodename text default 'localhost',
  nodeport int default 5432, database text default 'postgres', username text default 'postgres', active boolean not null default true, jobname text unique);
create table cron.job_run_details (runid bigserial primary key, jobid bigint, status text, start_time timestamptz, return_message text);
create function cron.alter_job(job_id bigint, schedule text default null, command text default null, database text default null,
                               username text default null, active boolean default null) returns void language sql as
$f$ update cron.job set schedule = coalesce($2, cron.job.schedule), command = coalesce($3, cron.job.command),
      database = coalesce($4, cron.job.database), username = coalesce($5, cron.job.username), active = coalesce($6, cron.job.active)
    where jobid = $1; $f$;

create table public.admin_notify (channel text primary key, target text, enabled boolean default false, updated_at timestamptz default now());
create table public.bot_outbox (done_key text primary key, bot text not null, chat_id text not null, reply text not null, msg_in text,
  attempts integer not null default 0, status text not null default 'pending', first_at timestamptz not null default now(),
  last_at timestamptz not null default now(), sent_msg_id text, payload jsonb not null default '{}'::jsonb);
create table public.work_log (id uuid primary key default gen_random_uuid(), session_date date default current_date, topic text not null,
  numbers text[], what_we_did text, status text, open_threads text, created_at timestamptz default now(), archived boolean not null default false);
create table public.analytics_cache (cache_key text primary key, payload jsonb not null, computed_at timestamptz not null default now(),
  cache_kind text, producer text, producer_version text, input_identity text, expires_at timestamptz, invalidated_at timestamptz,
  invalidation_reason text, billable_state text, hit_count bigint not null default 0, last_hit_at timestamptz);
create table public.user_notifications (id uuid primary key default gen_random_uuid(), user_id uuid references auth.users(id) on delete cascade,
  email text not null, kind text not null default 'general', title text not null, body text, link text, read_at timestamptz,
  created_at timestamptz not null default now(), source_topic text, source_ref text, channels_sent text[] not null default '{}', dedupe_key text);
create unique index uq_user_notifications_dedupe on public.user_notifications (dedupe_key) where dedupe_key is not null;
create table public.notification_prefs (id uuid primary key default gen_random_uuid(), user_id uuid, visitor_id text, email text, topics text[],
  channels text[], updated_at timestamptz default now(), created_at timestamptz default now(), intensity text, muted_until timestamptz);
create table public.wa_account_links (user_id uuid, phone text, verified_at timestamptz);
create table public.security_alerts (id bigserial primary key, ts timestamptz not null default now(), total integer, top_country text,
  top_country_count integer, note text, acked boolean default false);
create table public.system_suggestions (id bigserial primary key, created_at timestamptz default now(), category text, detector text, title text,
  reason text, observed jsonb, confidence smallint, sample_size integer, estimated_impact text, status text, decided_at timestamptz,
  decision_note text, dedupe_key text);
create table public.channel_ingest_sources (channel text primary key, label text, display_name text, enabled boolean, last_run_at timestamptz,
  poll_every_min integer, priority integer);
-- inputs of the audience-return watch (ti-post-37034-daily-watch)
create table public.posts (id integer primary key, wp_id integer, slug text, date timestamptz, content text);
create table public.events (id bigserial primary key, ts timestamptz, path text, event_type text, sod_id text, person_id uuid, session_id text,
  is_bot boolean, props jsonb);
create table public.analytics_excluded_visitors (visitor_id text);
create function public.fn_ti_clean_classification(a date, b date) returns table(session_id text, clean_classification text)
  language sql as $f$ select null::text, null::text where false $f$;
create function public.fn_human_entrances(a date, b date) returns table(session_id text, visitor text, source text, landing_path text, suspected_bot boolean)
  language sql as $f$ select null::text, null::text, null::text, null::text, null::boolean where false $f$;
-- callees of fn_health_watch that are not under test (no-ops)
create function public.fn_web_vitals_watch() returns jsonb language sql as $f$ select null::jsonb $f$;
create function public.fn_post_document_freshness_watch() returns void language plpgsql as $f$ begin null; end $f$;
create function public.fn_reliability_watch() returns void language plpgsql as $f$ begin null; end $f$;
-- weekly pulse sources used by the old watchman and the digest (stand-ins; the digest only needs jsonb)
create table public.test_calls (name text primary key, n integer not null default 0);
create function public.detect_suggestions() returns jsonb language plpgsql as
$f$ begin insert into public.test_calls values ('detect_suggestions',1) on conflict (name) do update set n = public.test_calls.n + 1; return '{"stub":true}'::jsonb; end $f$;
create function public.site_pulse(p_days integer default 7) returns jsonb language sql stable as
$f$ select '{"ai_analyses":3,"ai_continue_rate":50.0,"ai_research_rate":25.0,"new_findings":2,"new_bridges":1,"pending_ratings":4}'::jsonb $f$;

-- test helpers: move ALL history into the past (simulated time), set the egress sensor, tick the watcher
create function public.test_age(p interval) returns void language plpgsql as $f$
begin
  if to_regclass('public.alert_state') is not null then
    execute format('update public.alert_state set first_seen_at = first_seen_at - %L::interval, episode_started_at = episode_started_at - %L::interval, last_seen_at = last_seen_at - %L::interval, last_immediate_at = last_immediate_at - %L::interval, recovered_at = recovered_at - %L::interval, last_digest_at = last_digest_at - %L::interval, updated_at = updated_at - %L::interval', p, p, p, p, p, p, p);
  end if;
  update public.work_log set created_at = created_at - p;
  update public.user_notifications set created_at = created_at - p;
  update public.bot_outbox set first_at = first_at - p, last_at = last_at - p;
  update public.security_alerts set ts = ts - p;
  update public.system_suggestions set created_at = created_at - p;
  update cron.job_run_details set start_time = start_time - p;
end $f$;
create function public.test_set_egress(p_hour_mb numeric, p_total_mb numeric, p_bot numeric default 0.1, p_stale_hours integer default 0) returns void language plpgsql as
$f$
declare u timestamptz := date_trunc('hour', now() at time zone 'UTC') at time zone 'UTC'; h timestamptz; b numeric;
begin
  delete from public.analytics_cache where cache_key like 'infra_egress_hour:%';
  for i in 1..24 loop
    h := u - make_interval(hours => i) - make_interval(hours => p_stale_hours);
    b := (case when i = 1 then p_hour_mb else greatest(0, (p_total_mb - p_hour_mb) / 23.0) end) * 1024 * 1024;
    insert into public.analytics_cache(cache_key, payload, computed_at, producer, producer_version)
    values ('infra_egress_hour:' || to_char(h at time zone 'UTC', 'YYYY-MM-DD"T"HH24'),
      jsonb_build_object('basis','OBSERVED_STORAGE_LOGS','window_start',to_char(h at time zone 'UTC','YYYY-MM-DD"T"HH24:00:00"Z"'),
        'window_end',to_char((h + interval '1 hour') at time zone 'UTC','YYYY-MM-DD"T"HH24:00:00"Z"'),'storage_get_bytes',round(b),
        'traffic_classes',jsonb_build_object('bot_share',p_bot),
        'coverage',jsonb_build_object('source_status','AVAILABLE','missing_or_invalid_content_length_requests','0')),
      now(), 'traffic_intelligence_law', 'v11');
  end loop;
end $f$;
create function public.test_ticks(n integer, p_step interval default '15 minutes') returns void language plpgsql as
$f$ begin for i in 1..n loop perform public.fn_health_watch(); perform public.test_age(p_step); end loop; end $f$;
create function public.test_reset() returns void language plpgsql as
$f$ begin
  truncate public.bot_outbox, public.work_log;
  if to_regclass('public.alert_state') is not null then delete from public.alert_state; end if;
end $f$;

-- admin account, notification preferences (WhatsApp channel ON, as in production), channel config, a fresh ingest source
insert into auth.users(id, email) values ('11111111-1111-1111-1111-111111111111', 'admin@example.invalid');
insert into public.admin_notify(channel, target, enabled) values ('email', 'admin@example.invalid', true), ('whatsapp', '972500000000@c.us', true);
insert into public.notification_prefs(user_id, email, channels, topics) values ('11111111-1111-1111-1111-111111111111', 'admin@example.invalid', '{email,whatsapp}', '{admin:system_high,stream:reality}');
insert into public.wa_account_links(user_id, phone, verified_at) values ('11111111-1111-1111-1111-111111111111', '972500000000', now());
insert into public.channel_ingest_sources(channel, label, display_name, enabled, last_run_at, poll_every_min, priority) values ('c1', 'c1', 'c1', true, now() + interval '1 day', 5, 1);
insert into public.posts(id, wp_id, slug, date, content) values (5098, 37034, 'amcha-test', '2026-09-06 07:00+00', 'x');
insert into public.events(ts, path, event_type, sod_id, session_id, is_bot) values ('2026-11-20 10:00+00', '/amcha-test', 'view', 'v1', 's1', false), ('2026-11-20 11:00+00', '/amcha-test', 'view', 'v2', 's2', false);
SQL

# ------------------------------------------------------------------------------------------------------------------------------
# 1. LOAD THE ORIGINALS and prove they are the production definitions (md5 of pg_proc.prosrc / cron.job.command read from production 2.12.2026)
# ------------------------------------------------------------------------------------------------------------------------------
FS "$ORIGD/notify_admin.orig.sql"
FS "$ORIGD/fn_storage_egress_observed_24h.orig.sql"
FS "$ORIGD/fn_health_watch.orig.sql"
FS "$ORIGD/system_watchman_run.orig.sql"
FS "$ORIGD/fn_user_notification_wa_project.orig.sql"
Q -c "create trigger trg_user_notification_wa_project after insert on public.user_notifications for each row execute function public.fn_user_notification_wa_project()"
md5of() { Q -c "select md5(prosrc) from pg_proc where oid='$1'::regprocedure"; }
check "$(md5of 'public.fn_health_watch()')" "$HW_ORIG_MD5" 'ORIGINAL fn_health_watch loaded = production md5'
check "$(md5of 'public.notify_admin(text,text)')" "$NOTIFY_MD5" 'ORIGINAL notify_admin loaded = production md5'
check "$(md5of 'public.fn_storage_egress_observed_24h(timestamptz)')" "$EGRESS_FN_MD5" 'ORIGINAL fn_storage_egress_observed_24h loaded = production md5'
check "$(md5of 'public.fn_user_notification_wa_project()')" "$WA_PROJECT_MD5" 'ORIGINAL fn_user_notification_wa_project loaded = production md5'
check "$(md5of 'public.system_watchman_run(boolean)')" "$WATCHMAN_MD5" 'ORIGINAL system_watchman_run loaded = production md5'
hexof() { od -An -v -tx1 "$1" | tr -d ' \n'; }     # exact bytes (command substitution would strip the trailing newline of the command)
Q -c "insert into cron.job(jobid, jobname, schedule, command) values (55, 'ti-post-37034-daily-watch', '0 * * * *', convert_from(decode('$(hexof "$ORIGD/cron55.command.txt")', 'hex'), 'UTF8'))" >/dev/null
Q -c "insert into cron.job(jobid, jobname, schedule, command) values (113, 'system-watchman-weekly', '0 8 * * 0', convert_from(decode('$(hexof "$ORIGD/cron113.command.txt")', 'hex'), 'UTF8'))" >/dev/null
check "$(Q -c "select md5(command) from cron.job where jobid=55")" "$CRON55_MD5" 'ORIGINAL cron job 55 command = production md5 (12921 chars)'
check "$(Q -c "select md5(command)||'|'||length(command)||'|'||schedule from cron.job where jobid=113")" "$CRON113_MD5|43|0 8 * * 0" 'ORIGINAL cron job 113 = production md5, 43 chars, schedule 0 8 * * 0'
Q -c "create table public.test_orig_src as select prosrc from pg_proc where oid='public.fn_health_watch()'::regprocedure" >/dev/null

# ------------------------------------------------------------------------------------------------------------------------------
# 2. BASELINE: the ORIGINAL code on the same harness (this is the problem D1/D2 fix)
# ------------------------------------------------------------------------------------------------------------------------------
Q -c "select public.test_set_egress(150, 600)" >/dev/null
Q -c "select public.test_ticks(100)" >/dev/null
BASE_BREACH=$(outbox '🚨 סוד1820 — חריגת Storage Egress')
check "$BASE_BREACH" 25 'BASELINE original: a persistent breach over 100 ticks (25h) sends 25 immediate messages'
Q -c "select public.test_reset(); select public.test_set_egress(10, 100, 0.1, 3)" >/dev/null
Q -c "select public.test_ticks(100)" >/dev/null
BASE_STALE=$(outbox '🚨 סוד1820 — חיישן Egress תקוע')
check "$BASE_STALE" 5 'BASELINE original: a persistent stale sensor over 100 ticks (25h) sends 5 immediate messages'
Q -c "select public.test_reset()" >/dev/null

# audience-return watch, ORIGINAL command, 'baseline' mode for a past day: two WhatsApp rows for one notification (the production duplicate)
run_cron55() {
  Q -c "select command from cron.job where jobid=55" > "$TMP/cmd55.sql"
  { echo "set sod.post_watch_mode='baseline'; set sod.post_watch_day='$1';"; cat "$TMP/cmd55.sql"; } > "$TMP/run55.sql"
  "${PSQL[@]}" -qX -f "$TMP/run55.sql" >/dev/null
}
run_cron55 2026-11-20
check "$(Q -c "select count(*) from public.user_notifications where kind='post_watch_daily'")" 1 'BASELINE original cron command: 1 in-app notification created'
check "$(Q -c "select count(*) from public.bot_outbox where done_key like 'ti-watch:%'")" 1 'BASELINE: 1 WhatsApp row from the explicit insert (ti-watch:)'
check "$(Q -c "select count(*) from public.bot_outbox where done_key like 'un-wa:%'")" 1 'BASELINE: 1 MORE WhatsApp row from trigger trg_user_notification_wa_project (un-wa:) = the production duplicate (60 = 2 x 30)'
Q -c "select public.test_reset(); truncate public.user_notifications; delete from public.analytics_cache where cache_key like 'ti_post_watch:%'" >/dev/null

# ------------------------------------------------------------------------------------------------------------------------------
# 3. GUARDS: a changed production function / cron command is refused and nothing is applied
# ------------------------------------------------------------------------------------------------------------------------------
Q -c "create or replace function public.fn_health_watch() returns void language plpgsql security definer set search_path to 'public' as \$x\$ begin perform 1; end; \$x\$" >/dev/null
refused_file "$HERE/D1-health-watch-dedupe.sql" 'D1 guard: a fn_health_watch that differs from the one read is refused'
check "$(Q -c "select to_regclass('public.alert_state') is null")" t 'D1 refused: nothing was created (no alert_state)'
FS "$ORIGD/fn_health_watch.orig.sql"
check "$(md5of 'public.fn_health_watch()')" "$HW_ORIG_MD5" 'the original is back (md5)'
Q -c "update cron.job set command = command || E'\n-- tampered' where jobid=55" >/dev/null
refused_file "$HERE/D2-audience-return-test-to-digest.sql" 'D2 guard: a cron command that differs from the one read is refused'
Q -c "update cron.job set command = replace(command, E'\n-- tampered', '') where jobid=55" >/dev/null
check "$(Q -c "select md5(command) from cron.job where jobid=55")" "$CRON55_MD5" 'the original cron command is back (md5)'

# ------------------------------------------------------------------------------------------------------------------------------
# 4. APPLY D1 (+ idempotence), then the D1 scenarios
# ------------------------------------------------------------------------------------------------------------------------------
F "$HERE/D1-health-watch-dedupe.sql"
check "$(md5of 'public.fn_health_watch()')" "$HW_NEW_MD5" 'D1 applied: fn_health_watch md5 = the reviewed new definition'
F "$HERE/D1-health-watch-dedupe.sql"
check "$(md5of 'public.fn_health_watch()')" "$HW_NEW_MD5" 'D1 applied twice: still the same (idempotent, guard accepts its own result)'
check "$(Q -c "select relrowsecurity::text||'|'||has_table_privilege('anon','public.alert_state','select')::text||'|'||has_table_privilege('authenticated','public.alert_state','select')::text from pg_class where oid='public.alert_state'::regclass")" 'true|false|false' 'alert_state: RLS on, no anon/authenticated access'
check "$(Q -c "select has_function_privilege('anon','public.fn_health_watch()','execute')::text||'|'||has_function_privilege('authenticated','public.fn_health_watch()','execute')::text||'|'||has_function_privilege('service_role','public.fn_health_watch()','execute')::text")" 'false|false|true' 'fn_health_watch ACL unchanged (service_role only)'
# everything outside the Egress block is byte-identical to the production function
check "$(Q <<'SQL'
select md5(substr(a, 1, position(s in a) - 1) || substr(a, position(e in a))) = md5(substr(b, 1, position(s in b) - 1) || substr(b, position(e in b)))
from (select (select prosrc from public.test_orig_src) a, (select prosrc from pg_proc where oid='public.fn_health_watch()'::regprocedure) b,
  E'  -- Storage egress observation guard. Provider billed Cached Egress remains UNKNOWN; this reads\n' s,
  E'\n\n  -- Bounded Green API/channel probe inside the existing health owner.' e) t
SQL
)" t 'D1: infra-load, WhatsApp-ingest, web-vitals, post-freshness and reliability parts are byte-identical to production (only the Egress block differs)'

# ------------------------------------------------------------------------------------------------------------------------------
# 5. APPLY D2: the audience-return test stops using WhatsApp (both paths); the in-app notification stays
# ------------------------------------------------------------------------------------------------------------------------------
F "$HERE/D2-audience-return-test-to-digest.sql"
check "$(Q -c "select md5(command) from cron.job where jobid=55")" "$CRON55_NEW_MD5" 'D2 applied: cron job command md5 = the reviewed new command'
F "$HERE/D2-audience-return-test-to-digest.sql"
check "$(Q -c "select md5(command) from cron.job where jobid=55")" "$CRON55_NEW_MD5" 'D2 applied twice: unchanged (idempotent)'
check "$(Q -c "select schedule||'|'||active||'|'||jobname from cron.job where jobid=55")" '0 * * * *|true|ti-post-37034-daily-watch' 'D2: schedule, active flag and job name untouched'
Q -c "select command from cron.job where jobid=55" > "$TMP/new55.txt"
has "$TMP/new55.txt" "NOT IN (7,8,9)" 'D2 F0: the daily window is 07-09 Israel time (report ready before the 08:00 digest)'
has "$TMP/new55.txt" "'admin:post_watch_daily'" "D2 F1: source_topic is admin:post_watch_daily (the trigger's own opt-in gate)"
hasnt "$TMP/new55.txt" "'ti-watch:'||v_key" 'D2 F2: the explicit bot_outbox insert is gone'
has "$TMP/new55.txt" "'whatsapp_route','daily_digest'" 'D2 F3: the delivery record says whatsapp_route=daily_digest'
run_cron55 2026-11-21
check "$(Q -c "select kind||'|'||source_topic from public.user_notifications where dedupe_key='ti_post_watch:37034:baseline:2026-11-21'")" 'post_watch_daily|admin:post_watch_daily' 'D2: the in-app notification is still created (kind post_watch_daily)'
check "$(Q -c "select count(*) from public.bot_outbox")" 0 'D2: ZERO WhatsApp rows for the audience-return test (baseline: 2 per day: ti-watch + un-wa)'
check "$(Q -c "select (payload#>>'{delivery,whatsapp_route}')||'|'||(payload#>>'{delivery,whatsapp_enqueued}')||'|'||(payload#>>'{delivery,in_app_created}') from public.analytics_cache where cache_key='ti_post_watch:37034:baseline:2026-11-21'")" 'daily_digest|false|true' 'D2: delivery record = whatsapp_route daily_digest, not enqueued, in-app created'
run_cron55 2026-11-21
check "$(Q -c "select count(*) from public.user_notifications where dedupe_key='ti_post_watch:37034:baseline:2026-11-21'")" 1 'D2: running the job again the same day creates nothing new (dedupe key unchanged)'
# the switch back: if ZURIEL ever opts the admin into the topic, the existing trigger projects it again (no code change)
Q -c "update public.notification_prefs set topics = array_append(topics, 'admin:post_watch_daily') where user_id='11111111-1111-1111-1111-111111111111'" >/dev/null
run_cron55 2026-11-22
check "$(Q -c "select count(*) from public.bot_outbox where done_key like 'un-wa:%'")" 1 'D2: after an explicit topic opt-in the projection works again (the control is the preference, not code)'
Q -c "update public.notification_prefs set topics = array_remove(topics, 'admin:post_watch_daily') where user_id='11111111-1111-1111-1111-111111111111'; select public.test_reset(); truncate public.user_notifications;" >/dev/null

# ------------------------------------------------------------------------------------------------------------------------------
# 6. APPLY D3 block A (function only) and prove the dry-run changes nothing
# ------------------------------------------------------------------------------------------------------------------------------
check "$(grep -c 'BLOCK B — CRON CHANGE' "$HERE/D3-daily-digest.sql")" 1 'D3 file has exactly one block-B marker'
awk '/BLOCK B — CRON CHANGE/ {exit} {print}' "$HERE/D3-daily-digest.sql" > "$TMP/d3a.sql"
sed -n '/BLOCK B — CRON CHANGE/,$p' "$HERE/D3-daily-digest.sql" > "$TMP/d3b.sql"
check "$(Q -c "select to_regprocedure('public.fn_admin_daily_digest_v1(boolean,timestamptz,boolean)') is null")" t 'before D3: no digest function'
F "$TMP/d3a.sql"
check "$(md5of 'public.fn_admin_daily_digest_v1(boolean,timestamptz,boolean)')" "$DIGEST_BODY_MD5" 'D3 block A applied: digest function md5 = the reviewed definition'
check "$(Q -c "select has_function_privilege('anon','public.fn_admin_daily_digest_v1(boolean,timestamptz,boolean)','execute')::text||'|'||has_function_privilege('authenticated','public.fn_admin_daily_digest_v1(boolean,timestamptz,boolean)','execute')::text")" 'false|false' 'D3: no client role can execute the digest'
check "$(Q -c "select md5(command)||'|'||schedule from cron.job where jobid=113")" "$CRON113_MD5|0 8 * * 0" 'D3 block A alone does not touch cron job 113 (still weekly, still system_watchman_run)'
snap() { Q -c "select (select count(*) from public.bot_outbox)||'|'||(select count(*) from public.work_log)||'|'||coalesce((select md5(string_agg(t::text, ',' order by dedupe_key)) from public.alert_state t),'-')||'|'||coalesce((select n from public.test_calls where name='detect_suggestions'),0)"; }

# ------------------------------------------------------------------------------------------------------------------------------
# 7. D1 SCENARIOS (with D2 and the digest in place)
# ------------------------------------------------------------------------------------------------------------------------------
Q -c "select public.test_reset(); select public.test_set_egress(150, 600)" >/dev/null
Q -c "select public.test_ticks(100)" >/dev/null
check "$(Q -c "select count(*) from public.bot_outbox")" 1 'S1: persistent breach, 100 ticks -> exactly 1 immediate message in total (baseline original sent 25)'
check "$(outbox '🚨 סוד1820 — חריגת Storage Egress')" 1 'S1: it is the first-occurrence message (original title)'
check "$(Q -c "select state||'|'||level||'|'||occurrences||'|'||suppressed_since_digest||'|'||last_immediate_kind from public.alert_state where dedupe_key='egress:breach'")" 'open|1|100|99|FIRST' 'S1: state open, 100 ticks seen, 99 repeats suppressed into the digest, last immediate = FIRST'
check "$(Q -c "select count(*) from public.work_log where topic like '🚨 ניטור Egress/Storage%'")" 1 'S1: one work_log row (the immediate alert), not 25'
BEFORE=$(snap)
Q -c "select (public.fn_admin_daily_digest_v1(true, now() + interval '1 minute', true))->>'text'" > "$TMP/s1.txt"
check "$(snap)" "$BEFORE" 'dry-run: no message, no work_log row, no state change, no detect_suggestions call'
has "$TMP/s1.txt" 'פתוח עכשיו' 'S1 digest line: open items section'
has "$TMP/s1.txt" 'Egress · חריגת Storage — אזהרה' 'S1 digest line: the open Egress breach (warn)'
has "$TMP/s1.txt" ': 99 — Egress · חריגת Storage 99' 'S1 digest line: 99 suppressed repeats counted'

# --- S2: worsening = escalation (level up, then score >= 2x the last alerted); a larger-but-not-2x change stays quiet
Q -c "select public.test_set_egress(700, 1200)" >/dev/null
Q -c "select public.test_ticks(1)" >/dev/null
check "$(Q -c "select count(*) from public.bot_outbox")" 2 'S2: breach warn -> critical = exactly 1 more immediate message'
check "$(outbox '🚨 סוד1820 — החמרה בחריגת Storage Egress')" 1 'S2: it is titled as an escalation (החמרה)'
Q -c "select public.test_ticks(10)" >/dev/null
check "$(Q -c "select count(*) from public.bot_outbox")" 2 'S2: ten more ticks at the same critical level = no message'
Q -c "select public.test_set_egress(1500, 2000); select public.test_ticks(1)" >/dev/null
check "$(Q -c "select count(*) from public.bot_outbox")" 3 'S2: score 15 >= 2 x the last alerted 7 = one more escalation'
Q -c "select public.test_set_egress(1400, 2000); select public.test_ticks(5)" >/dev/null
check "$(Q -c "select count(*) from public.bot_outbox")" 3 'S2: a smaller critical breach afterwards = quiet'
check "$(Q -c "select count(*) filter (where status='critical')||'|'||count(*) filter (where status='warn') from public.work_log where topic like '🚨 ניטור Egress/Storage%'")" '2|1' 'S2: work_log keeps one row per IMMEDIATE alert (2 critical, 1 warn)'

# --- S3: recovery is recorded, not messaged; the digest reports it once
Q -c "select public.test_set_egress(10, 100); select public.test_ticks(1)" >/dev/null
check "$(Q -c "select state||'|'||clear_ticks from public.alert_state where dedupe_key='egress:breach'")" 'open|1' 'S3: first clear tick = still open (a flap does not recover)'
Q -c "select public.test_ticks(1)" >/dev/null
check "$(Q -c "select state||'|'||recovered_note_pending from public.alert_state where dedupe_key='egress:breach'")" 'recovered|true' 'S3: second clear tick = recovered, note pending for the digest'
check "$(Q -c "select count(*) from public.bot_outbox")" 3 'S3: recovery sent NO message'
check "$(Q -c "select count(*) from public.work_log where status='recovered'")" 1 'S3: recovery recorded in work_log (1 row)'
Q -c "select (public.fn_admin_daily_digest_v1(true, now() + interval '1 minute', true))->>'text'" > "$TMP/s3.txt"
has "$TMP/s3.txt" 'הוסדר מאז התמצית הקודמת' 'S3 digest line: recovered section'
has "$TMP/s3.txt" 'Egress · חריגת Storage — הוסדר' 'S3 digest line: the breach is listed as recovered'
hasnt "$TMP/s3.txt" 'פתוח עכשיו' 'S3 digest: nothing is listed as open any more'

# --- S4: re-open within 24h is quiet; a new episode after 24h is immediate again
Q -c "select public.test_age('2 hours'); select public.test_set_egress(150, 600); select public.test_ticks(1)" >/dev/null
check "$(Q -c "select state||'|'||reopen_count||'|'||recovered_note_pending from public.alert_state where dedupe_key='egress:breach'")" 'open|1|false' 'S4: re-open within 24h = open again, reopen_count 1, the recovered note is folded away'
check "$(Q -c "select count(*) from public.bot_outbox")" 3 'S4: re-open within 24h sent NO message (flapping is quiet)'
Q -c "select public.test_set_egress(10, 100); select public.test_ticks(2); select public.test_age('25 hours'); select public.test_set_egress(150, 600); select public.test_ticks(1)" >/dev/null
check "$(Q -c "select count(*) from public.bot_outbox")" 4 'S4: a new episode after the 24h window = one immediate message again'
check "$(Q -c "select reopen_count||'|'||last_immediate_kind from public.alert_state where dedupe_key='egress:breach'")" '0|FIRST' 'S4: new episode state (reopen_count reset, FIRST)'

# --- S5: stale sensor ("Egress stuck"): 100 ticks = exactly 1 message; recovery of both keys is silent
Q -c "select public.test_set_egress(10, 100, 0.1, 3); select public.test_ticks(100)" >/dev/null
check "$(outbox '🚨 סוד1820 — חיישן Egress תקוע')" 1 'S5: stale sensor, 100 ticks -> exactly 1 "Egress stuck" message (baseline original sent 5 per 25h)'
check "$(Q -c "select count(*) from public.bot_outbox")" 5 'S5: nothing else was sent'
check "$(Q -c "select state||'|'||occurrences||'|'||suppressed_since_digest from public.alert_state where dedupe_key='egress:sensor_stale'")" 'open|100|99' 'S5: stale key open, 100 ticks seen, 99 suppressed'
check "$(Q -c "select state||'|'||occurrences from public.alert_state where dedupe_key='egress:breach'")" 'open|1' 'S5: while the sensor is stale the breach key is left untouched (unknown is not recovered)'
Q -c "select (public.fn_admin_daily_digest_v1(true, now() + interval '1 minute', true))->>'text'" > "$TMP/s5.txt"
has "$TMP/s5.txt" 'החיישן תקוע כרגע: המצב אינו ידוע' 'S5 digest line: an open breach is flagged "unknown" while the sensor is stale (no false certainty)'
Q -c "select public.test_set_egress(10, 100); select public.test_ticks(2)" >/dev/null
check "$(Q -c "select string_agg(dedupe_key||':'||state, ',' order by dedupe_key) from public.alert_state")" 'egress:breach:recovered,egress:sensor_stale:recovered' 'S5: fresh healthy sensor, 2 ticks -> both recovered'
check "$(Q -c "select count(*) from public.bot_outbox")" 5 'S5: recovery sent NO message'

# --- S6: a critical condition from a clean state is immediate (first occurrence, original title); the bot-share trigger is preserved
Q -c "select public.test_reset(); select public.test_set_egress(700, 800); select public.test_ticks(1)" >/dev/null
check "$(outbox '🚨 סוד1820 — חריגת Storage Egress')" 1 'S6: a critical breach from a clean state = immediate'
check "$(Q -c "select status from public.work_log where topic like '🚨 ניטור Egress/Storage%'")" critical 'S6: work_log status critical (same expression as before)'
Q -c "select public.test_reset(); select public.test_set_egress(60, 100, 0.8); select public.test_ticks(1)" >/dev/null
check "$(Q -c "select count(*)||'|'||min(status) from public.work_log where topic like '🚨 ניטור Egress/Storage%'")" '1|warn' 'S6: bot share >= 50% with >= 50MB/hour still triggers (threshold logic preserved), warn'
Q -c "select public.test_reset(); delete from public.analytics_cache where cache_key like 'infra_egress_hour:%'; select public.test_ticks(3)" >/dev/null
check "$(Q -c "select (select count(*) from public.bot_outbox)||'|'||(select count(*) from public.alert_state)")" '0|0' 'S6: a sensor that never reported = no alert and no state (as before)'
# fail-silent like before: if the gate is unavailable the watcher still completes
Q -c "alter function public.fn_alert_gate_v1(text,text,integer,numeric,text,numeric) rename to fn_alert_gate_v1_x" >/dev/null
Q -c "select public.test_set_egress(150, 600); select public.fn_health_watch()" >/dev/null
check "$(Q -c "select count(*) from public.bot_outbox")" 0 'S6: if the gate cannot run, fn_health_watch still completes (error swallowed as before) and sends nothing'
Q -c "alter function public.fn_alert_gate_v1_x(text,text,integer,numeric,text,numeric) rename to fn_alert_gate_v1" >/dev/null

# ------------------------------------------------------------------------------------------------------------------------------
# 8. DIGEST SCENARIOS
# ------------------------------------------------------------------------------------------------------------------------------
Q -c "create function public.test_local(p_days integer, p_hm interval) returns timestamptz language sql stable as \$f\$ select ((date_trunc('day', now() at time zone 'Asia/Jerusalem') + make_interval(days => p_days) + p_hm) at time zone 'Asia/Jerusalem') \$f\$" >/dev/null
Q -c "insert into cron.job(jobid, jobname, schedule, command) values (102, 'wa-channel-ingest', '*/5 * * * *', 'select 1')" >/dev/null
# content: an open breach with suppressed repeats, a recovered stale episode, an immediate alert, a security alert, failed cron runs,
# the audience test produced by the NEW cron command, pending suggestions
Q -c "select public.test_reset(); select public.test_set_egress(150, 600); select public.test_ticks(30); select public.test_set_egress(10, 100, 0.1, 3); select public.test_ticks(4); select public.test_set_egress(150, 600); select public.test_ticks(2)" >/dev/null
Q -c "insert into public.security_alerts(total, top_country, top_country_count, note) values (160, 'XX', 120, 'spike'); insert into cron.job_run_details(jobid, status, start_time) values (102, 'failed', now() - interval '3 hours'), (102, 'failed', now() - interval '1 hour'), (102, 'succeeded', now() - interval '2 hours'); insert into public.system_suggestions(category, title, confidence, status, created_at) values ('c', 'הצעה א', 90, 'pending', now()), ('c', 'הצעה ב', 80, 'pending', now() - interval '5 days'), ('c', 'הצעה ג', 70, 'pending', now() - interval '6 days'), ('c', 'הצעה ד', 60, 'pending', now() - interval '7 days')" >/dev/null
run_cron55 2026-11-23
check "$(Q -c "select count(*) from public.bot_outbox where reply not like '🚨%'")" 0 'the audience test produced no WhatsApp message of its own'
OUT_BEFORE=$(Q -c "select count(*) from public.bot_outbox")
check "$(Q -c "select (public.fn_admin_daily_digest_v1(true, now() + interval '1 minute', false))->>'sent'")" true 'digest (forced run) sent'
check "$(Q -c "select count(*) from public.bot_outbox")" $((OUT_BEFORE+1)) 'exactly ONE digest message was queued'
Q -c "select reply from public.bot_outbox where reply like '%תמצית יומית — סוד 1820%' order by first_at desc, last_at desc limit 1" > "$TMP/dg1.txt"
has "$TMP/dg1.txt" 'פתוח עכשיו' 'digest content: open items'
has "$TMP/dg1.txt" 'הוסדר מאז התמצית הקודמת' 'digest content: recovered since last digest (the stale sensor)'
has "$TMP/dg1.txt" 'Egress · חיישן תקוע — הוסדר' 'digest content: the stale episode is named as recovered'
has "$TMP/dg1.txt" 'חזרות שלא נשלחו כהתראה' 'digest content: suppressed repeats'
has "$TMP/dg1.txt" 'התראות מיידיות מאז התמצית הקודמת' 'digest content: immediate alerts that did go out'
has "$TMP/dg1.txt" 'אבטחה — התראות חדשות מאז התמצית הקודמת: 1' 'digest content: new security alerts'
has "$TMP/dg1.txt" 'משימות מתוזמנות שנכשלו ב־24 השעות האחרונות: wa-channel-ingest ×2' 'digest content: failed scheduled jobs (2 failures, the success is not counted)'
has "$TMP/dg1.txt" 'מבחן חזרת קהל — עמך ישראל' 'digest content: the audience-return test report body (post_watch_daily) is in the digest'
has "$TMP/dg1.txt" 'ממתין להחלטה: 4 המלצות מערכת (1 חדשות מאז התמצית הקודמת)' 'digest content: pending decisions with the new count'
has "$TMP/dg1.txt" '• הצעה א (90%)' 'digest content: top pending suggestion'
hasnt "$TMP/dg1.txt" 'הצעה ד' 'digest content: only the top three suggestions'
has "$TMP/dg1.txt" 'https://sod1820.co.il/2029/control' 'digest footer links to the 2029 control terminal (not the retired /admin)'
echo "---- sample digest (forced run on stand-in data; this is the exact text that notify_admin receives) ----"
sed 's/^/    | /' "$TMP/dg1.txt"
echo "---- end sample ----"
check "$(Q -c "select coalesce(sum(suppressed_since_digest),0)||'|'||bool_or(recovered_note_pending)::text from public.alert_state where category <> 'digest'")" '0|false' 'the digest consumed what it reported (suppressed counters 0, recovered notes cleared)'
check "$(Q -c "select payload->>'last_run_result' from public.alert_state where dedupe_key='digest:daily'")" sent 'meta row records the run'

# the cron design: pg_cron runs in GMT at 05:00 and 06:00 UTC; exactly one of the two is 08:xx in Israel, in winter, in summer and on both DST change days
gate() { Q -c "select coalesce((public.fn_admin_daily_digest_v1(false, '$1'::timestamptz, true))->>'reason', 'proceeds')"; }
check "$(gate '2027-01-12 06:05+00')|$(gate '2027-01-12 05:05+00')" 'proceeds|not_digest_hour' 'winter (UTC+2): the 06:00 UTC run is 08:05 and acts; the 05:00 UTC run is 07:05 and does not'
check "$(gate '2027-07-13 05:05+00')|$(gate '2027-07-13 06:05+00')" 'proceeds|not_digest_hour' 'summer (UTC+3): the 05:00 UTC run is 08:05 and acts; the 06:00 UTC run is 09:05 and does not'
check "$(gate '2027-03-26 05:05+00')|$(gate '2027-03-26 06:05+00')" 'proceeds|not_digest_hour' 'DST start day (Fri 26.3.2027): one run acts'
check "$(gate '2027-10-31 05:05+00')|$(gate '2027-10-31 06:05+00')" 'not_digest_hour|proceeds' 'DST end day (Sun 31.10.2027): one run acts'
# once a day, at 08:00 Israel time only (forced=false), summer/winter independent: the hour is computed from Asia/Jerusalem
P8=$(Q -c "select public.test_local(40, interval '8 hours 5 minutes')"); P820=$(Q -c "select public.test_local(40, interval '8 hours 20 minutes')")
P905=$(Q -c "select public.test_local(40, interval '9 hours 5 minutes')"); PNEXT=$(Q -c "select public.test_local(41, interval '8 hours 5 minutes')")
dg() { Q -c "select (public.fn_admin_daily_digest_v1(false, '$1'::timestamptz, false))->>'reason'"; }
DIG0=$(outbox_has 'תמצית יומית — סוד 1820')
check "$(dg "$P905")" not_digest_hour 'digest at 09:05 Israel time: not the digest hour, nothing sent'
check "$(outbox_has 'תמצית יומית — סוד 1820')" "$DIG0" 'no message at 09:05'
Q -c "select (public.fn_admin_daily_digest_v1(false, '$P8'::timestamptz, false))->>'sent'" > "$TMP/r8.txt"
check "$(cat "$TMP/r8.txt")" true 'digest at 08:05 Israel time: sent'
check "$(dg "$P820")" already_ran_today 'digest run twice the same day (08:20): refused, one digest only'
check "$(outbox_has 'תמצית יומית — סוד 1820')" $((DIG0+1)) 'exactly ONE digest message for that day'
Q -c "select (public.fn_admin_daily_digest_v1(false, '$PNEXT'::timestamptz, false))->>'sent'" > "$TMP/r9.txt"
check "$(cat "$TMP/r9.txt")" true 'next day 08:05: a new digest (open items are the daily reminder)'
Q -c "select reply from public.bot_outbox where reply like '%תמצית יומית — סוד 1820%' order by first_at desc, last_at desc limit 1" > "$TMP/dg2.txt"
hasnt "$TMP/dg2.txt" 'הוסדר' 'next day: the recovered note is not repeated'
hasnt "$TMP/dg2.txt" 'חזרות' 'next day: no suppressed repeats unless there were new ones'
has "$TMP/dg2.txt" 'פתוח עכשיו' 'next day: the still-open breach is listed again'
# a silent day sends nothing
Q -c "delete from public.alert_state; truncate public.work_log, public.user_notifications; truncate public.security_alerts, public.system_suggestions, cron.job_run_details" >/dev/null
check "$(dg "$(Q -c "select public.test_local(42, interval '8 hours 5 minutes')")")" nothing_worth_reporting 'a silent day: nothing to report = no message'
check "$(outbox_has 'תמצית יומית — סוד 1820')" $((DIG0+2)) 'no digest message on the silent day'
# Sunday: the old weekly pulse + detect_suggestions() run inside the digest, only on Sunday, never in a dry-run
SUN=$(Q -c "select d from generate_series(43, 50) d where extract(dow from (date_trunc('day', now() at time zone 'Asia/Jerusalem') + make_interval(days => d))) = 0 limit 1")
Q -c "select public.test_set_egress(150, 600); select public.test_ticks(1)" >/dev/null
DET0=$(Q -c "select coalesce((select n from public.test_calls where name='detect_suggestions'),0)")
Q -c "select public.fn_admin_daily_digest_v1(true, public.test_local($SUN, interval '8 hours 5 minutes'), true)" >/dev/null
check "$(Q -c "select coalesce((select n from public.test_calls where name='detect_suggestions'),0)")" "$DET0" 'Sunday dry-run does not call detect_suggestions() (it writes)'
Q -c "select (public.fn_admin_daily_digest_v1(false, public.test_local($SUN, interval '8 hours 5 minutes'), false))->>'sent'" > "$TMP/rs.txt"
check "$(cat "$TMP/rs.txt")" true 'Sunday 08:05: digest sent'
check "$(Q -c "select coalesce((select n from public.test_calls where name='detect_suggestions'),0)")" $((DET0+1)) 'Sunday: detect_suggestions() ran once (it was only ever called by the weekly job)'
Q -c "select reply from public.bot_outbox where reply like '%תמצית יומית — סוד 1820%' order by first_at desc, last_at desc limit 1" > "$TMP/dgs.txt"
has "$TMP/dgs.txt" 'דופק סוד 1820 · 7 ימים' 'Sunday digest carries the weekly pulse'
Q -c "select (public.fn_admin_daily_digest_v1(false, public.test_local($SUN + 1, interval '8 hours 5 minutes'), false))->>'sent'" >/dev/null
check "$(Q -c "select coalesce((select n from public.test_calls where name='detect_suggestions'),0)")" $((DET0+1)) 'Monday: detect_suggestions() not called'
# a source that cannot be read degrades one section, never the digest
Q -c "alter table cron.job_run_details rename to job_run_details_x" >/dev/null
Q -c "select (public.fn_admin_daily_digest_v1(true, now() + interval '1 minute', true))->>'text'" > "$TMP/dg3.txt"
Q -c "alter table cron.job_run_details_x rename to job_run_details" >/dev/null
has "$TMP/dg3.txt" 'המקטע «משימות מתוזמנות» לא זמין' 'an unreadable source degrades only its section (marked, no raw error text)'
has "$TMP/dg3.txt" 'פתוח עכשיו' 'the other sections are still there'

# ------------------------------------------------------------------------------------------------------------------------------
# 9. D3 block B (cron change, separate block): job 113 keeps its NAME, goes daily
# ------------------------------------------------------------------------------------------------------------------------------
Q -c "update cron.job set command = 'select 2' where jobid=113" >/dev/null
refused_file "$TMP/d3b.sql" 'D3 block B guard: job 113 not as read (tampered) is refused'
Q -c "update cron.job set command = convert_from(decode('$(hexof "$ORIGD/cron113.command.txt")', 'hex'), 'UTF8') where jobid=113" >/dev/null
check "$(Q -c "select md5(command) from cron.job where jobid=113")" "$CRON113_MD5" 'job 113 is the original again'
F "$TMP/d3b.sql"
check "$(Q -c "select jobname||'|'||schedule||'|'||command||'|'||active from cron.job where jobid=113")" 'system-watchman-weekly|0 5,6 * * *|select public.fn_admin_daily_digest_v1(false);|true' 'D3 block B applied: same job name, daily at 05:00/06:00 UTC (=08:00 Israel winter/summer), calls the digest'
F "$TMP/d3b.sql"
check "$(Q -c "select schedule from cron.job where jobid=113")" '0 5,6 * * *' 'D3 block B applied twice: unchanged (idempotent)'
Q -c "select command from cron.job where jobid=113" > "$TMP/job113.sql"
"${PSQL[@]}" -qtAX -f "$TMP/job113.sql" > "$TMP/job113.out" 2>&1 || { sed 's/^/    | /' "$TMP/job113.out"; echo "FAIL the job-113 command did not run"; exit 1; }
has "$TMP/job113.out" '"ok": true' 'the job-113 command text, executed exactly as stored (select public.fn_admin_daily_digest_v1(false);), is a valid call (ok=true; outside 08:xx Israel time it answers not_digest_hour)'
check "$(md5of 'public.system_watchman_run(boolean)')" "$WATCHMAN_MD5" 'system_watchman_run (and admin_fire_watchman) are untouched'
check "$(md5of 'public.notify_admin(text,text)')" "$NOTIFY_MD5" 'notify_admin is untouched'
check "$(Q -c "select count(*) from cron.job where jobid=113 and command like '%system_watchman_run%'")" 0 'the weekly job no longer sends the old pulse (it is inside the Sunday digest)'

# ------------------------------------------------------------------------------------------------------------------------------
# 10. ROLLBACKS (reverse order) restore the exact originals
# ------------------------------------------------------------------------------------------------------------------------------
refused_file "$HERE/D1-health-watch-dedupe.rollback.sql" 'D1 rollback guard: refused while the digest function exists (roll back D3 first)'
check "$(md5of 'public.fn_health_watch()')" "$HW_NEW_MD5" 'the refused D1 rollback changed nothing'
F "$HERE/D3-daily-digest.rollback.sql"
check "$(Q -c "select md5(command)||'|'||length(command)||'|'||schedule||'|'||active||'|'||jobname from cron.job where jobid=113")" "$CRON113_MD5|43|0 8 * * 0|true|system-watchman-weekly" 'D3 rollback: job 113 restored EXACTLY (md5, 43 chars, schedule, active, name)'
check "$(Q -c "select to_regprocedure('public.fn_admin_daily_digest_v1(boolean,timestamptz,boolean)') is null")" t 'D3 rollback: digest function dropped'
check "$(Q -c "select count(*) from public.alert_state where dedupe_key='digest:daily'")" 0 'D3 rollback: digest meta row removed'
F "$HERE/D3-daily-digest.rollback.sql"
check "$(Q -c "select md5(command) from cron.job where jobid=113")" "$CRON113_MD5" 'D3 rollback applied twice: still the original (idempotent)'
F "$HERE/D2-audience-return-test-to-digest.rollback.sql"
check "$(Q -c "select md5(command)||'|'||length(command) from cron.job where jobid=55")" "$CRON55_MD5|12921" 'D2 rollback: cron job 55 command restored EXACTLY (md5, 12921 chars)'
F "$HERE/D2-audience-return-test-to-digest.rollback.sql"
check "$(Q -c "select md5(command) from cron.job where jobid=55")" "$CRON55_MD5" 'D2 rollback applied twice: still the original (idempotent)'
F "$HERE/D1-health-watch-dedupe.rollback.sql"
check "$(md5of 'public.fn_health_watch()')" "$HW_ORIG_MD5" 'D1 rollback: fn_health_watch restored EXACTLY (md5 = the production original)'
check "$(Q -c "select (to_regclass('public.alert_state') is null)::text||'|'||(to_regprocedure('public.fn_alert_gate_v1(text,text,integer,numeric,text,numeric)') is null)::text")" 'true|true' 'D1 rollback: alert_state and fn_alert_gate_v1 dropped'
check "$(Q -c "select has_function_privilege('anon','public.fn_health_watch()','execute')::text||'|'||has_function_privilege('authenticated','public.fn_health_watch()','execute')::text||'|'||has_function_privilege('service_role','public.fn_health_watch()','execute')::text")" 'false|false|true' 'D1 rollback: ACL as before (service_role only)'
F "$HERE/D1-health-watch-dedupe.rollback.sql"
check "$(md5of 'public.fn_health_watch()')" "$HW_ORIG_MD5" 'D1 rollback applied twice: still the original (idempotent)'
# after the full rollback the ORIGINAL behaviour is back (same harness): the breach sends again every hour
Q -c "select public.test_reset(); select public.test_set_egress(150, 600); select public.test_ticks(100)" >/dev/null
check "$(outbox '🚨 סוד1820 — חריגת Storage Egress')" 25 'after the rollbacks the original behaviour is back (25 messages per 100 ticks)'
check "$(Q -c "select count(*) from cron.job where jobid in (55,113) and md5(command) in ('$CRON55_MD5','$CRON113_MD5')")" 2 'both cron commands are the production originals again'

# the apply order recommended in 00-README.md (digest live BEFORE the test's own WhatsApp message is removed), then the reverse rollback order
F "$HERE/D1-health-watch-dedupe.sql"; F "$TMP/d3a.sql"; F "$TMP/d3b.sql"; F "$HERE/D2-audience-return-test-to-digest.sql"
check "$(md5of 'public.fn_health_watch()')|$(Q -c "select md5(command) from cron.job where jobid=55")|$(Q -c "select schedule from cron.job where jobid=113")|$(md5of 'public.fn_admin_daily_digest_v1(boolean,timestamptz,boolean)')" "$HW_NEW_MD5|$CRON55_NEW_MD5|0 5,6 * * *|$DIGEST_BODY_MD5" 'README order D1 -> D3 block A -> D3 block B -> D2: all four applied'
F "$HERE/D2-audience-return-test-to-digest.rollback.sql"; F "$HERE/D3-daily-digest.rollback.sql"; F "$HERE/D1-health-watch-dedupe.rollback.sql"
check "$(md5of 'public.fn_health_watch()')|$(Q -c "select md5(command) from cron.job where jobid=55")|$(Q -c "select md5(command)||'/'||schedule from cron.job where jobid=113")|$(Q -c "select (to_regclass('public.alert_state') is null)::text")" "$HW_ORIG_MD5|$CRON55_MD5|$CRON113_MD5/0 8 * * 0|true" 'rollback order D2 -> D3 -> D1: fn_health_watch, both cron jobs and the schema are exactly the originals again'
echo "ALL PASS ($pass)"
echo "SUMMARY same harness, 100 ticks (25h) of a persistent condition: breach 25 -> 1, stale 5 -> 1, audience test 2/day (ti-watch + un-wa) -> 0 (in the digest)"
