#!/usr/bin/env bash
# The public search wall with its four privacy conditions (ZURIEL 29.12.2026) on an isolated REAL PostgreSQL. Nothing here touches a live database.
set -euo pipefail
ROOT=$(cd "$(dirname "$0")/.." && pwd); P=$ROOT/supabase/proposed; D=$P/public-search-wall-337-20261229; PG_BIN=${PG_BIN:-/usr/lib/postgresql/16/bin}; PORT=54399
TMP=$(mktemp -d); chmod 755 "$TMP"; RUN=(); if [ "$(id -u)" = 0 ]; then RUN=(su "${PG_USER:-postgres}" -s /bin/bash -c); chown "${PG_USER:-postgres}" "$TMP"; fi
as() { if [ ${#RUN[@]} -gt 0 ]; then "${RUN[@]}" "$1"; else bash -c "$1"; fi; }
as "$PG_BIN/initdb -D $TMP/data -A trust -U postgres >/dev/null"; as "$PG_BIN/pg_ctl -D $TMP/data -o '-k $TMP -p $PORT -c listen_addresses=' -l $TMP/log -w start >/dev/null"
trap 'as "$PG_BIN/pg_ctl -D $TMP/data -m immediate stop >/dev/null" || true; rm -rf "$TMP"' EXIT
"$PG_BIN/psql" -h "$TMP" -p $PORT -U postgres -qc 'create database review'
Q() { "$PG_BIN/psql" -h "$TMP" -p $PORT -U postgres -d review -v ON_ERROR_STOP=1 -qtAX "$@"; }
pass=0; check() { if [ "$1" = "$2" ]; then pass=$((pass+1)); echo "PASS $3"; else echo "FAIL $3 (got '$1', want '$2')"; exit 1; fi; }
wall="set role anon; select coalesce(string_agg(concat_ws('|', r->>'kind', r->>'source', coalesce(r->>'term','-'), coalesce(r->>'value','-')), ';' order by r->>'kind', (r->>'value')::int), 'empty') from jsonb_array_elements(public.public_search_wall_v1()->'rows') r"
Q -f "$ROOT/test/public-search-wall-337-fixture.sql"; Q -f "$P/search-wall-20261121/search_wall.after.sql" >/dev/null
Q -c "create table public.analytics_cache(cache_key text primary key, payload jsonb, computed_at timestamptz, cache_kind text, invalidated_at timestamptz)"
people() { Q -c "delete from public.analytics_cache; insert into public.analytics_cache values ('ti_activity_pulse2029:v3:24', jsonb_build_object('researchers', jsonb_build_object('window', $1::int)), now() - interval '$2', 'memoized_result', null)"; }
say() { Q -c "set role anon; select public.log_search_2029('$1', $2, '${3:-gematria}', ${4:-1::smallint})" >/dev/null; }
age() { Q -c "update public.search_log set created_at = date_trunc('hour', now()) - interval '$1' where created_at > now() - interval '1 minute'"; }
Q -c "insert into public.search_log(term, value, source, created_at) select 'חיפוש ישן ' || n, 500 + n, 'gematria', now() - interval '3 hours' from generate_series(1, 300) n"
Q -f "$D/apply.sql" >/dev/null 2>&1; people 9 '10 minutes'
check "$(Q -c "$wall")" empty 'condition 4: every search from before the notice stays closed'
say 'משיח' 358 gematria null; age '3 hours'; check "$(Q -c "$wall")" empty 'condition 4: a page without the notice writes a row that is never public'
five() { say 'משיח' 358; say 'ברא אלהים את' 645; say '787' 787; say 'פלוני אלמוני' 317; say 'פלונית הצופן' 772 els; }
five; check "$(Q -c "$wall")" empty 'condition 1: a search of this minute is not shown'
age '30 minutes'; check "$(Q -c "$wall")" empty 'condition 1: less than a whole hour before the edge is not shown'
Q -c "truncate public.search_log"; five; age '2 hours'
all='new|calc|-|317;new|cipher|-|772;number|calc|-|787;phrase|calc|משיח|358;verse|calc|ברא אלהים את|645'
check "$(Q -c "$wall")" "$all" 'an hour later: a verse, a number and a public expression are whole, and an unknown expression leaves only its value'
say 'משיח' 358; age '3 hours'; check "$(Q -c "$wall")" "$all" 'a repeated search is one row and is not counted'
check "$(Q -c "set role anon; select public.public_search_wall_v1()" | grep -cE 'פלוני|פלונית|[0-9]{2}:[0-9]{2}|"id"|"when"|"at"' || true)" 0 'no unknown word, hour, id or time word leaves the server'
newest=$(Q -c "select term from public.search_log order by id desc limit 1"); Q -c "update public.search_log set created_at = created_at - id * interval '1 minute'"
check "$(Q -c "$wall")" "$all" 'condition 1: the times inside the hour change nothing in the answer'
a1=$(Q -c "set role anon; select public.public_search_wall_v1()" | tail -1); Q -c "update public.search_log set created_at = date_trunc('hour', now()) - interval '2 hours' - random() * interval '3 hours'"
check "$(Q -c "set role anon; select public.public_search_wall_v1()" | tail -1)" "$a1" 'condition 1: the order does not follow the time'
people 4 '10 minutes'; check "$(Q -c "$wall")" empty 'condition 2: four researchers: closed'
people 5 '10 minutes'; check "$(Q -c "$wall")" "$all" 'condition 2: five researchers: open'
people 9 '3 hours'; check "$(Q -c "$wall")" empty 'condition 2: an old count opens nothing'
Q -c "update public.analytics_cache set payload = '{}', computed_at = now()"; check "$(Q -c "$wall")" empty 'condition 2: an unknown count opens nothing'
people 9 '10 minutes'
for x in 120585 '12.05.1985' '12/5/85' '1-2-85' '050-1234567' 'דוד 050-123 4567' 'דוד 12 05 85' 'a@b.co' 'https://x.co'; do say "$x" 11; done; say 'ביטוי ענק' 123456; age '2 hours'
check "$(Q -c "$wall")" "$all" 'condition 3: six digits, a date, a phone, a mail, a link and a value of six digits are not shown in any form'
say 'ביטוי מוסתר' 743; say 'ביטוי מוצפן' 594; age '2 hours'; check "$(Q -c "$wall" | grep -cE 'מוסתר|מוצפן' || true)" 0 'a hidden or encrypted expression is not shown in words'
Q -c "truncate public.search_log"; say 'משיח' 358; say '787' 787; age '2 hours'; check "$(Q -c "$wall")" empty 'two rows cannot hide in one another: nothing is shown'
five; age '30 hours'; check "$(Q -c "$wall")" empty 'nothing older than a day'
check "$(Q -c "set role anon; select count(*) from public.search_log")" 0 'the store itself is still closed to the public'
n=$(Q -c 'select count(*) from public.search_log'); Q -f "$D/rollback.sql" >/dev/null
check "$(Q -c "select count(*) from public.search_log")|$(Q -c "select count(*) from pg_proc where proname = 'public_search_wall_v1'")|$(Q -c "select pronargs from pg_proc where proname = 'log_search_2029'")" "$n|0|3" 'the rollback keeps every row, closes the wall and puts back the writer of today'
echo "$pass checks passed"
