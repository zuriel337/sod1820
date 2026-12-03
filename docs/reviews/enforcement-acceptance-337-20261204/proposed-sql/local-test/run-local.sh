#!/usr/bin/env bash
# Throwaway local Postgres (needs the postgres 16 binaries and a non-root `postgres` user): loads the stub schema, the two proposed files, runs the negative tests and a real concurrency test, and removes everything.
# Touches no remote database. Usage: bash run-local.sh   (as root; it runs the server as `postgres` in a temporary directory)
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"; SQL="$(dirname "$HERE")"
BIN=/usr/lib/postgresql/16/bin; W="${PGTEST_DIR:-/tmp/pgtest-337}"; ROUNDS="${ROUNDS:-25}"; PAR="${PAR:-10}"
as_pg() { runuser -u postgres -- "$@"; }
cleanup() { as_pg "$BIN/pg_ctl" -D "$W/data" -m immediate stop >/dev/null 2>&1 || true; rm -rf "$W"; }
trap cleanup EXIT
rm -rf "$W"; mkdir -p "$W"; chown postgres:postgres "$W"
as_pg "$BIN/initdb" -D "$W/data" -A trust -U postgres >/dev/null
as_pg "$BIN/pg_ctl" -D "$W/data" -o "-c listen_addresses='' -c unix_socket_directories=$W -c fsync=off -c max_connections=100" -l "$W/log" -w start >/dev/null
P() { as_pg psql -X -q -h "$W" -U postgres -v ON_ERROR_STOP=1 "$@"; }
P -d postgres -c "create database t337" >/dev/null
P -d t337 -f "$HERE/stub-schema.sql" -f "$SQL/01-role.sql" -f "$SQL/02-functions.sql" >/dev/null
echo "== negative and safety tests =="
cat "$SQL/99-negative-tests.sql" | as_pg psql -X -h "$W" -U postgres -d t337 -v ON_ERROR_STOP=1 2>&1 | grep -E "NOTICE|ERROR|PASSED|expected" || true
# widened race: copy the real claim function twice, with a pause after the check; the control has no advisory lock
P -d t337 <<'SQL' >/dev/null
do $$ declare src text; begin
  select pg_get_functiondef('public.closure_claim_scope(text,text,text,text[],text,text,int,jsonb,text)'::regprocedure) into src;
  execute replace(replace(src, 'closure_claim_scope', 'race_locked'), E'  insert into public.work_log (topic', E'  perform pg_sleep(0.08);\n  insert into public.work_log (topic');
  execute replace(replace(replace(src, 'closure_claim_scope', 'race_naive'), E'  perform pg_advisory_xact_lock(hashtextextended(''closure_gate_scope_claims'', 0));\n', ''), E'  insert into public.work_log (topic', E'  perform pg_sleep(0.08);\n  insert into public.work_log (topic');
end $$;
SQL
race() {  # $1 function, $2 label
  local wins_total=0 bad_rounds=0
  for r in $(seq 1 "$ROUNDS"); do
    P -d t337 -c "delete from public.work_log where task_key like 'R%'" >/dev/null
    local pids=()
    for i in $(seq 1 "$PAR"); do ( as_pg psql -X -q -h "$W" -U postgres -d t337 -c "select public.$1('R$r-$i','CLAUDE','s$i',array['scripts/race-$r.mjs'],'b$i')" >/dev/null 2>&1 || true ) & pids+=($!); done
    wait "${pids[@]}"
    local n; n=$(P -d t337 -At -c "select count(*) from public.work_log where task_key like 'R$r-%'")
    wins_total=$((wins_total + n)); [ "$n" -ne 1 ] && bad_rounds=$((bad_rounds + 1))
  done
  echo "$2: $ROUNDS rounds x $PAR parallel claimants on one scope · rounds with exactly one winner: $((ROUNDS - bad_rounds)) · rounds with a wrong number of winners: $bad_rounds"
  echo "$bad_rounds"
}
echo "== concurrency (real parallel connections, widened race window) =="
out_naive=$(race race_naive "control (no lock)"); echo "$out_naive" | head -1
out_lock=$(race race_locked "proposal (advisory lock)"); echo "$out_lock" | head -1
nb=$(echo "$out_naive" | tail -1); lb=$(echo "$out_lock" | tail -1)
[ "$lb" = "0" ] || { echo "FAIL: the locked version let two claimants win"; exit 1; }
[ "$nb" != "0" ] || { echo "NOTE: the control did not race in this run; the experiment is inconclusive (raise ROUNDS/PAR)"; exit 2; }
echo "OK: the control races, the locked proposal never does"
echo "== rollback point =="
P -d t337 -c "insert into public.work_log (topic, status, task_key, from_actor, to_actor, assignment_scope) select 'rb-probe','BEFORE; CLAIM; IN_PROGRESS','RB','CLAUDE','ZURIEL','scripts/rb.mjs' where false" >/dev/null
before=$(P -d t337 -At -c "select count(*) from public.work_log")
P -d t337 -f "$SQL/03-rollback.sql" >/dev/null
left=$(P -d t337 -At -c "select (select count(*) from pg_proc where proname like 'closure\\_%') + (select count(*) from pg_roles where rolname='closure_gate_writer')")
after=$(P -d t337 -At -c "select count(*) from public.work_log")
[ "$left" = "0" ] || { echo "FAIL: rollback left $left objects"; exit 1; }
[ "$before" = "$after" ] || { echo "FAIL: rollback changed work_log rows ($before -> $after)"; exit 1; }
P -d t337 -f "$SQL/01-role.sql" -f "$SQL/02-functions.sql" >/dev/null   # and it can be applied again
echo "OK: rollback removed every function and the role, left work_log rows ($after) untouched, and the proposal re-applies cleanly"
