#!/usr/bin/env bash
# Throwaway local Postgres (needs the postgres 16 binaries and a non-root `postgres` user): loads the stub schema (with the four production triggers replicated), the proposed files, the negative tests,
# real parallel races (claim vs claim; renew vs takeover) with an unlocked CONTROL, and the rollback; then removes everything. Touches no remote database. Usage (as root): bash run-local.sh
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
echo "== default verifier (nothing installed): takeover must refuse =="
as_pg psql -X -h "$W" -U postgres -d t337 -v ON_ERROR_STOP=1 -f "$SQL/98-default-verifier.sql" 2>&1 | grep -E "NOTICE|ERROR|PASSED|expected" || true
P -d t337 -f "$HERE/stub-remote.sql" >/dev/null
echo "== negative and safety tests =="
as_pg psql -X -h "$W" -U postgres -d t337 -v ON_ERROR_STOP=1 -f "$SQL/99-negative-tests.sql" 2>&1 | grep -E "NOTICE|ERROR|PASSED|OK|expected|assert" || true
# copies of the REAL functions with a widened window (a pause between the decision and the insert); the control also loses the lock
P -d t337 <<'SQL' >/dev/null
create function public.race_nolock() returns void language sql as $$ select 1 $$;
do $$ declare src text; nm text; begin
  foreach nm in array array['closure_claim_scope','closure_renew_scope','closure_takeover_scope'] loop
    select pg_get_functiondef(p.oid) into src from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = nm;
    execute replace(replace(src, nm, 'race_locked_' || nm), E'  insert into public.work_log (created_at', E'  perform pg_sleep(0.08);\n  insert into public.work_log (created_at');
    execute replace(replace(replace(src, nm, 'race_naive_' || nm), 'public.closure_lock()', 'public.race_nolock()'), E'  insert into public.work_log (created_at', E'  perform pg_sleep(0.08);\n  insert into public.work_log (created_at');
  end loop;
end $$;
grant execute on all functions in schema public to closure_gate_writer;
SQL
call_as() { # $1 actor $2 session $3 sql
  as_pg psql -X -q -h "$W" -U postgres -d t337 -c "select set_config('request.jwt.claims', json_build_object('role','closure_gate_writer','closure_actor','$1','closure_session','$2')::text, false)" -c "set role closure_gate_writer" -c "$3" >/dev/null 2>&1 || true
}
race_claims() { # $1 prefix, $2 label
  local bad=0
  for r in $(seq 1 "$ROUNDS"); do
    P -d t337 -c "delete from public.work_log where task_key like 'R%'" >/dev/null
    local pids=()
    for i in $(seq 1 "$PAR"); do ( call_as CLAUDE "sess-race-$r-$i-xxxx" "select public.$1closure_claim_scope('R$r-$i', array['scripts/race-$r.mjs'], 'claude/race-$r-$i')" ) & pids+=($!); done
    wait "${pids[@]}"
    local n; n=$(P -d t337 -At -c "select count(*) from public.work_log where task_key like 'R$r-%'"); [ "$n" -ne 1 ] && bad=$((bad + 1))
  done
  echo "$2 · claim vs claim: $ROUNDS rounds x $PAR parallel sessions on one scope · rounds with exactly one winner: $((ROUNDS - bad)) · wrong: $bad" >&2; echo "$bad"
}
race_takeover() { # $1 prefix, $2 label : a lapsed lease; ONE takeover and THREE renewals by the old holder run together. Allowed: takeover XOR renewal. Violation: both rows exist.
  local bad=0 both=0
  for r in $(seq 1 "$ROUNDS"); do
    P -d t337 <<SQL >/dev/null
delete from public.work_log where task_key like 'Q%'; delete from public.test_remote_heads where branch like 'claude/q-%';
insert into public.test_remote_heads values ('claude/q-$r', true, now() - interval '9 hours');
insert into public.work_log (id, topic, what_we_did, status, task_key, from_actor, to_actor, assignment_mode, assignment_scope, dispatch_session_id, dispatch_context, created_at)
 values ('00000000-0000-0000-0000-0000000f0001', '337 · BEFORE · CLAIM · QOLD · g1', E'ענף: claude/q-$r\nתחום: src/q$r/', 'BEFORE; CLAIM; IN_PROGRESS', 'QOLD', 'CLAUDE', 'ZURIEL', 'WRITE', 'src/q$r/', 'sess-q-old-0001', '{"lease":{"gen":1,"branch":"claude/q-$r"}}', now() - interval '9 hours');
SQL
    local pids=()
    ( call_as CLAUDE "sess-q-taker-$r-xx" "select public.$1closure_takeover_scope('00000000-0000-0000-0000-0000000f0001', 'QNEW', 'claude/q-new-$r')" ) & pids+=($!)
    for i in 1 2 3; do ( call_as CLAUDE "sess-q-old-0001" "select public.$1closure_renew_scope('00000000-0000-0000-0000-0000000f0001', 'claude/q-$r')" ) & pids+=($!); done
    wait "${pids[@]}"
    local t h; t=$(P -d t337 -At -c "select count(*) from public.work_log where task_key='QNEW'"); h=$(P -d t337 -At -c "select count(*) from public.work_log where task_key='QOLD' and status='IN_PROGRESS; HEARTBEAT'")
    if [ "$t" -ge 1 ] && [ "$h" -ge 1 ]; then both=$((both + 1)); fi
    if [ "$t" -gt 1 ]; then bad=$((bad + 1)); fi
  done
  echo "$2 · renew vs takeover: $ROUNDS rounds (1 takeover + 3 renewals together) · rounds where BOTH the takeover and a renewal were accepted: $both · rounds with two takeovers: $bad" >&2; echo "$both"
}
echo "== races (real parallel connections, widened window; the control has no lock) =="
n1=$(race_claims race_naive_ "control (no lock)"); l1=$(race_claims race_locked_ "proposal (lock)")
n2=$(race_takeover race_naive_ "control (no lock)"); l2=$(race_takeover race_locked_ "proposal (lock)")
[ "$l1" = "0" ] && [ "$l2" = "0" ] || { echo "FAIL: the locked version let two claimants win, or accepted both a takeover and a renewal"; exit 1; }
[ "$n1" != "0" ] && [ "$n2" != "0" ] || { echo "NOTE: a control did not race in this run; inconclusive (raise ROUNDS/PAR)"; exit 2; }
echo "OK: both controls race, the locked proposal never does"
echo "== the gate's own export query on the replicated schema: two sessions of one actor on one task key are TWO rows =="
REPO="$(cd "$SQL/../../../.." && pwd)"
node -e 'import(process.argv[1]).then(m=>console.log(m.WORKLOG_QUERY.split("\n").filter(l=>!l.startsWith("--")).join("\n").trim().replace(/;\s*$/,"")))' "file://$REPO/scripts/closure-gate-2029.mjs" > "$W/export.sql"
P -d t337 <<'SQL' >/dev/null
delete from public.work_log;
insert into public.work_log (id, topic, what_we_did, status, task_key, from_actor, to_actor, assignment_scope, dispatch_session_id, created_at) values
 (gen_random_uuid(), 'claim s1', 'session: A', 'BEFORE; CLAIM; IN_PROGRESS', 'EXP', 'CLAUDE', 'ZURIEL', 'scripts/a.mjs', 'sess-export-0001', now() - interval '3 hours'),
 (gen_random_uuid(), 'claim s2', 'session: B', 'BEFORE; CLAIM; IN_PROGRESS', 'EXP', 'CLAUDE', 'ZURIEL', 'scripts/b.mjs', null, now() - interval '2 hours'),
 (gen_random_uuid(), 'legacy text only', E'סשן: sess-export-0003\nעל docs/x/', 'IN_PROGRESS', 'EXP', 'CLAUDE', 'ZURIEL', 'docs/x/', null, now() - interval '1 hours'),
 (gen_random_uuid(), 'no session at all', 'x', 'IN_PROGRESS', 'EXP', 'CLAUDE', 'ZURIEL', 'docs/y/', null, now() - interval '30 minutes'),
 (gen_random_uuid(), 'other actor', 'x', 'IN_PROGRESS', 'EXP', 'GPT', 'ZURIEL', 'docs/z/', 'sess-export-0004', now() - interval '20 minutes');
SQL
got=$(P -d t337 -At -c "select count(*) || '|' || count(distinct dispatch_session_id) || '|' || count(*) filter (where dispatch_session_id is null) from ($(cat "$W/export.sql")) q where task_key = 'EXP'")
[ "$got" = "5|4|1" ] && echo "OK: the export keeps 5 holders of one task key apart (4 sessions: two from the dispatch id or its text, one from text only, one of another actor; plus 1 unattributed): $got" || { echo "FAIL: export rows|sessions|unattributed = $got (expected 5|4|1)"; exit 1; }
echo "== rollback point =="
before=$(P -d t337 -At -c "select count(*) from public.work_log")
P -d t337 -c "drop function public.race_nolock() cascade" -c "do \$\$ declare f record; begin for f in select oid::regprocedure s from pg_proc where proname like 'race\\_%' loop execute 'drop function ' || f.s; end loop; end \$\$" >/dev/null
P -d t337 -f "$SQL/03-rollback.sql" >/dev/null
left=$(P -d t337 -At -c "select (select count(*) from pg_proc where proname like 'closure\\_%') + (select count(*) from pg_roles where rolname='closure_gate_writer')")
after=$(P -d t337 -At -c "select count(*) from public.work_log")
[ "$left" = "0" ] || { echo "FAIL: rollback left $left objects"; exit 1; }
[ "$before" = "$after" ] || { echo "FAIL: rollback changed work_log rows ($before -> $after)"; exit 1; }
P -d t337 -f "$SQL/01-role.sql" -f "$SQL/02-functions.sql" >/dev/null   # and it can be applied again
echo "OK: rollback removed every function and the role, left work_log rows ($after) untouched, and the proposal re-applies cleanly"
