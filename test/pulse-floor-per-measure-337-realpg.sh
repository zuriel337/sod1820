#!/usr/bin/env bash
# Every measure of research_pulse_2029.totals meets the privacy floor by itself (337, 29.12.2026). Runs the real apply.sql and rollback.sql on a throwaway
# local PostgreSQL. LIVE = a file with the exact live text of fn_ti_activity_pulse2029 (its md5 is checked by apply.sql). No live URL, no credentials.
set -euo pipefail
ROOT=$(cd "$(dirname "$0")/.." && pwd); F=$ROOT/supabase/proposed/pulse-floor-per-measure-337-20261229
: "${LIVE:?LIVE=<file with the live function text>}"; PG_BIN=${PG_BIN:-/usr/lib/postgresql/16/bin}; PORT=${PORT:-54397}
TMP=$(mktemp -d); chmod 755 "$TMP"; chown postgres "$TMP"
as() { su postgres -s /bin/bash -c "$1"; }
as "$PG_BIN/initdb -D $TMP/data -A trust -U postgres >/dev/null"
as "$PG_BIN/pg_ctl -D $TMP/data -o '-k $TMP -p $PORT -c listen_addresses=' -l $TMP/log -w start >/dev/null"
trap 'as "$PG_BIN/pg_ctl -D $TMP/data -m immediate stop >/dev/null" || true; rm -rf "$TMP"' EXIT
Q() { "$PG_BIN/psql" -h "$TMP" -p "$PORT" -U postgres -v ON_ERROR_STOP=1 -qtAX "$@"; }
n=0; check() { if [ "$1" = "$2" ]; then n=$((n+1)); echo "PASS $3"; else echo "FAIL $3 (got '$1', want '$2')"; exit 1; fi; }
Q <<'SQL'
create table events(session_id text, sod_id text, ts timestamptz, is_bot boolean default false, surface text, event_type text, props jsonb);
create table analytics_cache(cache_key text primary key, payload jsonb, computed_at timestamptz, cache_kind text, producer text, producer_version text, input_identity text, expires_at timestamptz, billable_state text, invalidated_at timestamptz);
create table crawl_daily(day date, hits int, blocked boolean, bot text, bucket text);
create table research_contributions(origin text, status text, created_at timestamptz);
create table posts(id bigint, title text, slug text, tags text[], created_at timestamptz);
create table els_records(id uuid, status text, visibility text, home_hidden boolean, created_at timestamptz);
create table page_views(kind text); create table search_log(created_at timestamptz); create table traffic_history(source text, granularity text, views int);
create table topic_cards_public(id int); create table gematria_words(id uuid, ragil int, phrase text, public_trend_approved boolean);
create function gematria_public_word_eligible(uuid) returns boolean language sql as 'select true';
create function fn_ti_surface2029(p text) returns text language sql as $$ select 'home' $$;
create function fn_research_claim_uid(text) returns text language sql as 'select $1';
create function fn_research_open_findings_v1() returns table(source text, source_ref text, statement text, status text, engine_verified boolean, created_at timestamptz) language sql as $$ select null::text,null::text,null::text,null::text,null::boolean,null::timestamptz where false $$;
create function fn_ti_clean_classification(date,date) returns table(session_id text, clean_classification text) language sql as $$ select distinct session_id, case when session_id like 'u%' then 'unknown' else 'human' end from events $$;
-- The version is the md5 of the function, as live: a new text drops every stored answer.
create function analytics_cache_producer_version_v1(text) returns text language sql stable as $$ select md5(pg_get_functiondef(p.oid)) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname=$1 $$;
create function analytics_cache_get_v1(text,text) returns jsonb language sql as $$ select payload from analytics_cache where cache_key=$1 and producer_version=analytics_cache_producer_version_v1($2) and invalidated_at is null and expires_at>now() $$;
-- 8 people view and calculate a lot; the cipher is searched 40 times by 4 people; the calculator surface has 6 people and only 9 actions.
insert into events select 's'||(i%8), 's'||(i%8), now()-interval '1 hour', false, 'page','view','{"_measurement_verified":2,"measurement":{"page_path":"/"}}' from generate_series(1,60) i;
insert into events select 's'||(i%8), 's'||(i%8), now()-interval '1 hour', false, 'activity_2029','compute','{"_measurement_verified":2}' from generate_series(1,40) i;
insert into events select 's'||(i%4), 's'||(i%4), now()-interval '1 hour', false, 'els','search','{"_measurement_verified":2}' from generate_series(1,40) i;
insert into events select 's'||(i%6), 's'||(i%6), now()-interval '1 hour', false, 'calculator_2029','key','{"_measurement_verified":2}' from generate_series(1,9) i;
SQL
Q -f "$LIVE"
Q -c "create function research_pulse_2029(p integer) returns jsonb language sql as 'select fn_ti_activity_pulse2029(p)'"
MD() { Q -c "select md5(pg_get_functiondef('public.fn_ti_activity_pulse2029(integer)'::regprocedure))"; }
T() { Q -c "select set_config('sod.pulse_refresh','1',false)" -c "select coalesce(public.fn_ti_activity_pulse2029(24)->$1,'missing')" | tail -1; }
before=$(MD); check "$(T "'totals'->'human'->>'els_searches'")" 40 "today a measure of 4 people is given out"
Q -f "$F/apply.sql"; after=$(MD); echo "after: $after"
check "$(T "'totals'->'human'->>'els_searches'")" missing "40 searches of 4 people: no figure"
check "$(T "'totals'->'human'->>'calculator'")" missing "9 actions of 6 people: no figure"
check "$(T "'totals'->'human'->>'computes'")" 40 "40 calculations of 8 people stay"
check "$(T "'totals'->'human'->>'page_views'")" 60 "page views stay"
check "$(T "'computed'->>'events'")" 40 "the masked calculations agree with the totals"
check "$(Q -c "select jsonb_typeof(public.fn_ti_activity_pulse2029(24)->'totals'->'human'->'els_searches')")" null "the key stays, its value is null"
READY() { Q -c "select count(*) from analytics_cache where producer_version=analytics_cache_producer_version_v1('fn_ti_activity_pulse2029')"; }
check "$(READY)" 4 "the four answers are stored for the new text before a visitor asks"
AGE() { Q -c "select max(computed_at) from analytics_cache"; }; stored=$(AGE); V() { Q -c "select fn_ti_activity_pulse2029($1)->>'state'" >/dev/null; }; V 24; V 168; V 720; V 336
check "$(AGE)" "$stored" "four visitors cause no computation"
if Q -f "$F/apply.sql" >/dev/null 2>&1; then echo "FAIL a second apply must stop"; exit 1; else check ok ok "a second apply stops"; fi
Q -f "$F/rollback.sql"; check "$(MD)" "$before" "the rollback returns the exact text"
check "$(READY)" 4 "the rollback stores its four answers too"
# A scheduled job holds one window: the whole file is undone, the text included.
("$PG_BIN/psql" -h "$TMP" -p "$PORT" -U postgres -qtAX -c "begin; select pg_advisory_xact_lock(hashtextextended('ti_activity_pulse2029:v3:168',1820)); select pg_sleep(4); commit" >/dev/null) & sleep 1
if Q -f "$F/apply.sql" >/dev/null 2>&1; then echo "FAIL a busy window must stop the file"; exit 1; fi; check "$(MD)" "$before" "a busy window undoes everything"; wait
echo "$n checks passed"
