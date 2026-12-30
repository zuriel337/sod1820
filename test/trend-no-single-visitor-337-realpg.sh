#!/usr/bin/env bash
# One visitor never makes a trend (ZURIEL 337, 29.12.2026). Runs the real files, after the floor per measure, on a throwaway
# local PostgreSQL. LIVE = a file with the exact live text of fn_ti_activity_pulse2029 (its md5 is checked by apply.sql). No live URL, no credentials.
set -euo pipefail
ROOT=$(cd "$(dirname "$0")/.." && pwd); P=$ROOT/supabase/proposed; F=$P/trend-no-single-visitor-337-20261229
: "${LIVE:?LIVE=<file with the live function text>}"; PG_BIN=${PG_BIN:-/usr/lib/postgresql/16/bin}; PORT=${PORT:-54398}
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
create function fn_ti_surface2029(p text) returns text language sql as $$ select nullif(split_part(p,'/',2),'') $$;
create function fn_research_claim_uid(text) returns text language sql as 'select $1';
create function fn_research_open_findings_v1() returns table(source text, source_ref text, statement text, status text, engine_verified boolean, created_at timestamptz) language sql as $$ select null::text,null::text,null::text,null::text,null::boolean,null::timestamptz where false $$;
create function fn_ti_clean_classification(date,date) returns table(session_id text, clean_classification text) language sql as $$ select distinct session_id, case when session_id like 'u%' then 'unknown' else 'human' end from events $$;
create function analytics_cache_producer_version_v1(text) returns text language sql stable as $$ select md5(pg_get_functiondef(p.oid)) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname=$1 $$;
create function analytics_cache_get_v1(text,text) returns jsonb language sql as 'select null::jsonb';
-- add(room, who, how many in the last week, how many in the three weeks before)
create function add(room text, who text, r int, p int) returns void language sql as $$
  insert into events select who, who, now()-interval '1 day', false, 'page','view',jsonb_build_object('_measurement_verified',2,'measurement',jsonb_build_object('page_path','/'||room)) from generate_series(1,r);
  insert into events select who, who, now()-interval '8 days'-(i*21.0/greatest(p,1))*interval '1 day', false, 'page','view',jsonb_build_object('_measurement_verified',2,'measurement',jsonb_build_object('page_path','/'||room)) from generate_series(1,p) i $$;
select add('grew','a'||i,6,6) from generate_series(1,8) i;           -- eight people, all more than before
select add('fell','b'||i,2,20) from generate_series(1,8) i;          -- eight people, all less than before
select add('same','c'||i,3,10) from generate_series(1,8) i;
select add('oneup','d'||i,2,7) from generate_series(1,8) i; select add('oneup','big1',60,3);     -- the rise is one visitor
select add('onedown','e'||i,3,9) from generate_series(1,8) i; select add('onedown','big2',0,90);  -- the fall is one visitor who left
select add('few','f'||i,9,9) from generate_series(1,4) i;            -- four people
select add('young','g'||i,9,0) from generate_series(1,8) i;          -- nothing before this week
insert into events select 'k'||(i%8), 'k'||(i%8), now()-interval '1 day', false, 'activity_2029','compute','{"_measurement_verified":2}' from generate_series(1,60) i;
insert into events select 'k'||(i%8), 'k'||(i%8), now()-interval '8 days'-i*interval '7 hours', false, 'activity_2029','compute','{"_measurement_verified":2}' from generate_series(1,72) i;
insert into events select 'm'||(i%8), 'm'||(i%8), now()-interval '1 day', false, 'activity_2029','search','{"_measurement_verified":2}' from generate_series(1,40) i;
insert into events select 'm'||(i%8), 'm'||(i%8), now()-interval '5 days', false, 'activity_2029','search','{"_measurement_verified":2}' from generate_series(1,16) i;
insert into events select 'n'||(i%8), 'n'||(i%8), now()-interval '5 days', false, 'activity_2029','save','{"_measurement_verified":2}' from generate_series(1,24) i;
insert into events select 'n'||(i%8), 'n'||(i%8), now()-interval '1 day', false, 'activity_2029','save','{"_measurement_verified":2}' from generate_series(1,16) i;
insert into events select 'big3', 'big3', now()-interval '1 day', false, 'activity_2029','save','{"_measurement_verified":2}' from generate_series(1,40) i;
SQL
Q -f "$LIVE"; Q -c "create function research_pulse_2029(p integer) returns jsonb language sql as 'select fn_ti_activity_pulse2029(p)'"; Q -f "$P/pulse-floor-per-measure-337-20261229/apply.sql"
MD() { Q -c "select md5(pg_get_functiondef('public.fn_ti_activity_pulse2029(integer)'::regprocedure))"; }
T() { Q -c "select set_config('sod.pulse_refresh','1',false)" -c "select coalesce(public.fn_ti_activity_pulse2029($1)->'moves'$2,'missing')" | tail -1; }
before=$(MD); Q -f "$F/apply.sql"; echo "after: $(MD)"
check "$(T 720 "->>'grew'")" up "eight people came more: up"
check "$(T 720 "->>'fell'")" down "eight people came less: down"
check "$(T 720 "->>'same'")" flat "about the same: flat"
check "$(T 720 "->>'oneup'")" missing "one visitor made the rise: no direction"
check "$(T 720 "->>'onedown'")" missing "one visitor made the fall: no direction"
check "$(T 720 "->>'few'")" missing "four people: no direction"
check "$(T 720 "->>'young'")" missing "a room without earlier weeks: no direction"
check "$(T 720 "->>'computes'")" up "the calculator is measured by its calculations"
check "$(T 168 "->>'search'")" up "168 hours: eight people searched more in the later half"
check "$(T 168 "->>'save'")" missing "168 hours: one visitor made the rise of the half"
check "$(T 24 "#>>'{}'")" "{}" "the day says nothing"
check "$(Q -c "select set_config('sod.pulse_refresh','1',false)" -c "select count(*) from jsonb_each_text(public.fn_ti_activity_pulse2029(720)->'moves') where value not in ('up','down','flat')" | tail -1)" 0 "a direction only, no number"
if Q -f "$F/apply.sql" >/dev/null 2>&1; then echo "FAIL a second apply must stop"; exit 1; else check ok ok "a second apply stops"; fi
Q -f "$F/rollback.sql"; check "$(MD)" "$before" "the rollback returns the exact text"
echo "$n checks passed"
