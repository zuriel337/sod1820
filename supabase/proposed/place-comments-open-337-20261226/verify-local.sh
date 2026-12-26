#!/usr/bin/env bash
# Throwaway local PostgreSQL 16 only: no live address, no credentials, no production data.
# shape -> trust tables -> verbatim live definitions (md5 equal to the live ones, read 26.12.2026) -> 01-apply.sql -> tests.sql -> second apply refused -> 02-rollback.sql -> original md5 restored.
set -euo pipefail
HERE=$(cd "$(dirname "$0")" && pwd); W=$(mktemp -d); chmod 777 "$W"; BIN=/usr/lib/postgresql/16/bin; PORT=${PORT:-55438}
cp -r "$HERE"/. "$W/src"; chmod -R a+rX "$W/src"
run() { su postgres -s /bin/bash -c "$*"; }
run "$BIN/initdb -D $W/db -A trust >/dev/null && $BIN/pg_ctl -D $W/db -o '-p $PORT -k $W' -l $W/log -w start >/dev/null"
trap 'run "$BIN/pg_ctl -D $W/db -m immediate stop >/dev/null" || true' EXIT
P() { run "$BIN/psql -X -q -t -A -h $W -p $PORT -d postgres -v ON_ERROR_STOP=1 $*"; }
GATE='public.community_trust_gate_v1(uuid,text,uuid,text,uuid,boolean)'; ADD='public.add_contribution(text,text,text,text,text,uuid,text,jsonb,text,text)'
md5of() { P -c "\"select md5(pg_get_functiondef('$1'::regprocedure))\""; }
echo "== 1. shape, tables, verbatim live definitions"
P -f "$W/src/fixtures/shape.sql"; P -f "$W/src/fixtures/trust-tables.sql"; P -f "$W/src/fixtures/identity-tables.sql"; P -f "$W/src/fixtures/load-live.sql"
g0=$(md5of "$GATE"); a0=$(md5of "$ADD")
echo "gate md5 $g0 (live d6d3edafc1eda5efd0c97e13f46bb1d5) · add_contribution md5 $a0 (live 8657d4a45fea813be9f993c7b1ce39c4)"
[ "$g0" = d6d3edafc1eda5efd0c97e13f46bb1d5 ] && [ "$a0" = 8657d4a45fea813be9f993c7b1ce39c4 ] || { echo "FAIL: local originals differ from live"; exit 1; }
echo "== 2. apply"; P -f "$W/src/01-apply.sql"
g1=$(md5of "$GATE"); a1=$(md5of "$ADD"); echo "after: gate $g1 · add_contribution $a1"
echo "== 3. a second apply must be refused"; if P -f "$W/src/01-apply.sql" 2>/dev/null; then echo "FAIL: applied twice"; exit 1; else echo "refused (as designed)"; fi
echo "== 4. tests"; run "$BIN/psql -X -q -h $W -p $PORT -d postgres -f $W/src/tests.sql" | tee "$W/tests.out"; ! grep -q '^FAIL' "$W/tests.out" || { echo "FAIL: a test failed"; exit 1; }
echo "passed: $(grep -c '^PASS' "$W/tests.out")"
echo "== 5. rollback"; P -f "$W/src/02-rollback.sql"
[ "$(md5of "$GATE")" = "$g0" ] && [ "$(md5of "$ADD")" = "$a0" ] && echo "originals restored (md5 equal)" || { echo "FAIL: rollback did not restore"; exit 1; }
echo "== 6. rollback cannot run twice"; if P -f "$W/src/02-rollback.sql" 2>/dev/null; then echo "FAIL"; exit 1; else echo "refused (as designed)"; fi
echo "ALL OK"
