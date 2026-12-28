#!/usr/bin/env bash
# Throwaway local PostgreSQL 16 only: no live address, no credentials, no production data.
# shape -> verbatim live definitions (md5 equal to the live ones, read 26.12.2026) -> seed -> 10-apply -> tests -> second apply refused -> 11-rollback -> original md5 restored.
set -euo pipefail
HERE=$(cd "$(dirname "$0")" && pwd); W=$(mktemp -d); chmod 777 "$W"; BIN=/usr/lib/postgresql/16/bin; PORT=${PORT:-55439}
cp -r "$HERE"/. "$W/src"; chmod -R a+rX "$W/src"
run() { su postgres -s /bin/bash -c "$*"; }
run "$BIN/initdb -D $W/db -A trust >/dev/null && $BIN/pg_ctl -D $W/db -o '-p $PORT -k $W' -l $W/log -w start >/dev/null"
trap 'run "$BIN/pg_ctl -D $W/db -m immediate stop >/dev/null" || true' EXIT
P() { run "$BIN/psql -X -q -t -A -h $W -p $PORT -d postgres -v ON_ERROR_STOP=1 $*"; }
FEED='public.community_feed_page(integer,integer,text)'; V2='public.community_feed_page_v2(integer,integer,text)'
md5of() { P -c "\"select md5(pg_get_functiondef('$1'::regprocedure))\""; }
echo "== 1. shape and verbatim live definitions"
P -f "$W/src/fixtures/shape.sql"; P -f "$W/src/fixtures/feed-tables.sql"; P -f "$W/src/fixtures/live-feed.sql"
f0=$(md5of "$FEED"); v0=$(md5of "$V2")
echo "feed md5 $f0 (live 35ea7ff4ff0adde585094cff0c92a881) · v2 md5 $v0 (live c045dfce4213a63b571b91df2dbb8e16)"
[ "$f0" = 35ea7ff4ff0adde585094cff0c92a881 ] && [ "$v0" = c045dfce4213a63b571b91df2dbb8e16 ] || { echo "FAIL: local originals differ from live"; exit 1; }
echo "== 2. seed (unfiltered snapshot)"; run "$BIN/psql -X -q -h $W -p $PORT -d postgres -v ON_ERROR_STOP=1 -f $W/src/seed.sql"
echo "== 3. apply"; P -f "$W/src/10-apply-feed-filter.sql"
f1=$(md5of "$FEED"); v1=$(md5of "$V2"); echo "after: feed $f1 · v2 $v1"
[ "$v1" = "$v0" ] || { echo "FAIL: v2 changed"; exit 1; }
echo "== 4. a second apply must be refused"; if P -f "$W/src/10-apply-feed-filter.sql" 2>/dev/null; then echo "FAIL: applied twice"; exit 1; else echo "refused (as designed)"; fi
echo "== 5. tests"; run "$BIN/psql -X -q -h $W -p $PORT -d postgres -v ON_ERROR_STOP=1 -f $W/src/tests.sql" | tee "$W/tests.out"; ! grep -q '^FAIL' "$W/tests.out" || { echo "FAIL: a test failed"; exit 1; }
echo "passed: $(grep -c '^PASS' "$W/tests.out")"
echo "== 6. a changed live function is refused (nothing changes)"
P -c "\"alter function public.community_feed_page(integer,integer,text) set work_mem='8MB'\"" >/dev/null
P -f "$W/src/11-rollback-feed-filter.sql" 2>/dev/null && { echo "FAIL: rollback ran on a changed function"; exit 1; } || echo "refused (as designed)"
P -c "\"alter function public.community_feed_page(integer,integer,text) reset work_mem\"" >/dev/null
[ "$(md5of "$FEED")" = "$f1" ] || { echo "FAIL: md5 not back to the applied one"; exit 1; }
echo "== 7. rollback"; P -f "$W/src/11-rollback-feed-filter.sql"
[ "$(md5of "$FEED")" = "$f0" ] && [ "$(md5of "$V2")" = "$v0" ] && echo "originals restored (md5 equal)" || { echo "FAIL: rollback did not restore"; exit 1; }
echo "== 8. rollback cannot run twice"; if P -f "$W/src/11-rollback-feed-filter.sql" 2>/dev/null; then echo "FAIL"; exit 1; else echo "refused (as designed)"; fi
echo "ALL OK"
