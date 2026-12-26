#!/usr/bin/env bash
# The public search wall (ZURIEL 26.12.2026) on an isolated REAL PostgreSQL. Nothing here touches a live database.
set -euo pipefail
ROOT=$(cd "$(dirname "$0")/.." && pwd); P=$ROOT/supabase/proposed; D=$P/search-wall-reality-pulse-337-20261226; PG_BIN=${PG_BIN:-/usr/lib/postgresql/16/bin}; PORT=54397
TMP=$(mktemp -d); chmod 755 "$TMP"; RUN=(); if [ "$(id -u)" = 0 ]; then RUN=(su "${PG_USER:-postgres}" -s /bin/bash -c); chown "${PG_USER:-postgres}" "$TMP"; fi
as() { if [ ${#RUN[@]} -gt 0 ]; then "${RUN[@]}" "$1"; else bash -c "$1"; fi; }
as "$PG_BIN/initdb -D $TMP/data -A trust -U postgres >/dev/null"; as "$PG_BIN/pg_ctl -D $TMP/data -o '-k $TMP -p $PORT -c listen_addresses=' -l $TMP/log -w start >/dev/null"
trap 'as "$PG_BIN/pg_ctl -D $TMP/data -m immediate stop >/dev/null" || true; rm -rf "$TMP"' EXIT
"$PG_BIN/psql" -h "$TMP" -p $PORT -U postgres -qc 'create database review'
Q() { "$PG_BIN/psql" -h "$TMP" -p $PORT -U postgres -d review -v ON_ERROR_STOP=1 -qtAX "$@"; }
pass=0; check() { if [ "$1" = "$2" ]; then pass=$((pass+1)); echo "PASS $3"; else echo "FAIL $3 (got '$1', want '$2')"; exit 1; fi; }
wall="set role anon; select coalesce(string_agg(concat_ws('|', r->>'kind', r->>'source', coalesce(r->>'term','-'), coalesce(r->>'value','-'), r->>'when'), ';' order by r->>'kind', r->>'value'), 'empty') from jsonb_array_elements(public.public_search_wall_v1()->'rows') r"
Q -f "$ROOT/test/search-wall-public-fixture-337.sql"; Q -f "$P/search-wall-20261121/search_wall.after.sql" >/dev/null
Q -c "insert into public.search_log(term, value, source, created_at) select 'חיפוש ישן ' || n, 500 + n, case when n % 2 = 0 then 'gematria' end, now() - n * interval '1 minute' from generate_series(1, 300) n; insert into public.search_log(term, value, source) values ('משיח', 358, 'gematria')"
Q -f "$D/search_wall_public.after.sql" >/dev/null 2>&1
check "$(Q -c "$wall")" empty 'every search from before the notice stays closed, also a known expression from this minute'
Q -c "set role anon; select public.log_search_2029('משיח', 358, 'gematria')" >/dev/null
check "$(Q -c "$wall")" empty 'a client that did not show the notice writes a row that is never public'
Q -c "set role anon; select public.log_search_2029('משיח', 358, 'gematria', 1::smallint)" >/dev/null
check "$(Q -c "$wall")" 'phrase|calc|משיח|358|now' 'one search by one person is enough, and a public expression is whole'
Q -c "set role anon; select public.log_search_2029('משיח', 358, 'gematria', 1::smallint); select public.log_search_2029('ברא אלהים את', 645, 'gematria', 1::smallint); select public.log_search_2029('787', 787, 'gematria', 1::smallint); select public.log_search_2029('פלוני אלמוני', 317, 'gematria', 1::smallint); select public.log_search_2029('פלונית הצופן', 772, 'els', 1::smallint)" >/dev/null
check "$(Q -c "$wall")" 'new|calc|-|317|now;new|cipher|-|772|now;number|calc|-|787|now;phrase|calc|משיח|358|now;verse|calc|ברא אלהים את|645|now' 'a verse and a number are identified; an unknown expression leaves only its value; a repeated search is one row and is not counted'
check "$(Q -c "set role anon; select public.public_search_wall_v1()" | grep -cE 'פלוני|פלונית|[0-9]{2}:[0-9]{2}|"id"' || true)" 0 'the answer holds no unknown word, no hour and no id'
Q -c "truncate public.search_log; set role anon; select public.log_search_2029('ברא אלהים', 1, 'gematria', 1::smallint); select public.log_search_2029('ביטוי מוסתר', 2, 'gematria', 1::smallint); select public.log_search_2029('ביטוי מוצפן', 3, 'gematria', 1::smallint); select public.log_search_2029('ביטוי שלא אומת', 4, 'gematria', 1::smallint)" >/dev/null
check "$(Q -c "$wall")" 'new|calc|-|1|now;new|calc|-|2|now;new|calc|-|3|now;new|calc|-|4|now' 'two words of a verse, and hidden, encrypted or unverified expressions are not shown in words'
Q -c "truncate public.search_log; set role anon; select public.log_search_2029('0501234567', 1, 'gematria', 1::smallint); select public.log_search_2029('דוד 050-123 4567', 14, 'gematria', 1::smallint); select public.log_search_2029('a@b.co', 9, 'gematria', 1::smallint); select public.log_search_2029('https://x.co', 9, 'els', 1::smallint); select public.log_search_2029('משיח', 358, 'site', 1::smallint); select public.log_search_2029('מונח בלי ערך', null, 'els', 1::smallint); select public.log_search_2029('משיח', 358, 'gematria', 2::smallint)" >/dev/null
check "$(Q -c "$wall")" empty 'a phone, a mail, a link, the site search, an unknown term without a value and another notice are not on the wall'
Q -c "truncate public.search_log; insert into public.search_log(term, value, source, notice_version, created_at) values ('משיח', 358, 'gematria', 1, now() - interval '25 hours'), ('300', 300, 'gematria', 1, now() - interval '50 minutes'), ('301', 301, 'gematria', 1, now() - interval '5 hours')"
check "$(Q -c "$wall")" 'number|calc|-|300|hour;number|calc|-|301|day' 'only the last 24 hours, with a coarse time'
check "$(Q -c "set role anon; select count(*) from public.search_log")" 0 'the store itself is still closed to the public'
check "$(Q -c "set role anon; insert into public.search_log(term, notice_version) values ('x', 1)" 2>&1 | grep -c 'row-level security')" 1 'nobody writes to it past the one writer'
Q -c "insert into public.gematria_words(phrase, ragil, is_published, is_verified) values ('ביטוי לבדיקה', 500, true, true); set role anon; select public.log_search_2029('ביטוי לבדיקה', 500, 'gematria', 1::smallint)" >/dev/null
check "$(Q -c "$wall" | grep -c 'ביטוי לבדיקה')" 1 'a public expression is shown'; Q -c "update public.gematria_words set is_published = false where phrase = 'ביטוי לבדיקה'"
check "$(Q -c "$wall" | grep -c 'ביטוי לבדיקה' || true)" 0 'and its words leave the wall at once when the site hides it'
n=$(Q -c 'select count(*) from public.search_log'); Q -f "$D/rollback.sql" >/dev/null
check "$(Q -c "select count(*) from public.search_log")|$(Q -c "select count(*) from pg_proc where proname = 'public_search_wall_v1'")|$(Q -c "select pronargs from pg_proc where proname = 'log_search_2029'")" "$n|0|3" 'rollback keeps every row, closes the wall and puts back the live writer'
echo "PUBLIC SEARCH WALL REAL POSTGRES ${pass} checks PASS (isolated)"
