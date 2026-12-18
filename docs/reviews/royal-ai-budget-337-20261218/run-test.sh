#!/bin/sh
# Local PostgreSQL 16 test of budget-apply.sql / budget-rollback.sql. Nothing here touches the live database. Run as root.
set -e
H=$(cd "$(dirname "$0")" && pwd); D=/tmp/pgbudget; P=/usr/lib/postgresql/16/bin; R="runuser -u postgres --"
rm -rf $D; mkdir $D; chown postgres $D; cp "$H"/*.sql $D/; chmod 644 $D/*.sql
$R $P/initdb -D $D/d -A trust >/dev/null; $R $P/pg_ctl -D $D/d -o "-p 55434 -k $D" -l $D/log -w start >/dev/null
export PGHOST=$D PGPORT=55434; Q="$R $P/psql -q -v ON_ERROR_STOP=1 -d postgres"; V="$R $P/psql -qAt -d postgres"
$Q -f $D/replica-setup.sql; $Q -f $D/budget-apply.sql
ok(){ [ "$1" = "$2" ] && echo "PASS $3" || { echo "FAIL $3 (got '$1' want '$2')"; exit 1; }; }
T(){ cat <<SQL
select (public.ai_service_budget_hold_v1(gen_random_uuid(), '$1', $2, $3))->>'allowed'
SQL
}
echo "[1] hold + settle accounting"
G=$($V -c "select public.ai_service_budget_hold_v1('00000000-0000-0000-0000-000000000001','claude-haiku-4-5',1000,1500)")
ok "$(echo $G | grep -c '"allowed": true')" 1 "hold allowed"
$V -c "select public.ai_service_budget_settle_v1('00000000-0000-0000-0000-000000000001', (now() at time zone 'Asia/Jerusalem')::date, 'claude-haiku-4-5','ok',1000,800)" >/dev/null
ok "$($V -c "select (public.ai_service_budget_status_v1())->>'day_spent_agorot'")" 2 "actual cost charged (1000 in, 800 out haiku = 1.5 agora -> 2)"
ok "$($V -c "select count(*) from public.ai_usage where identity like 'svc:ai:%' and name_holds <> '{}'")" 0 "hold removed after settle"
echo "[2] settle is idempotent"
S=$($V -c "select (public.ai_service_budget_settle_v1('00000000-0000-0000-0000-000000000001', (now() at time zone 'Asia/Jerusalem')::date,'claude-haiku-4-5','ok',1000,800))->>'settled'")
ok "$S" false "second settle is a no-op"
echo "[3] daily cap 1000 agorot: sonnet reserve 30 each -> 33 pass, 34th denied"
$V -c "update public.ai_usage set n=0 where identity like 'svc:ai:%'" >/dev/null
# sonnet: 3000 chars + 6000 out = (9000+90000)/1e6*3.01*100 = 29.8 -> 30 agorot
N=0; for i in $(seq 1 40); do A=$($V -c "$(T claude-sonnet-5 3000 6000)"); [ "$A" = true ] && N=$((N+1)); done
ok "$N" 33 "33 x 30 = 990 <= 1000, 34th denied"
E=$($V -c "select public.ai_service_budget_hold_v1(gen_random_uuid(),'claude-sonnet-5',3000,6000)->>'error'")
ok "$E" service_budget_day "denial code is service_budget_day"
echo "[4] concurrency: 60 parallel holds against a fresh day, at most 33 may pass"
$V -c "delete from public.ai_usage" >/dev/null
for i in $(seq 1 60); do ( $V -c "$(T claude-sonnet-5 3000 6000)" >> $D/par.txt ) & done; wait
ok "$(grep -c "^true$" $D/par.txt)" 33 "exactly 33 of 60 concurrent holds pass"
echo "[5] trial cap 30000: day cap not binding on trial"
$V -c "delete from public.ai_usage; insert into public.ai_usage(day,identity,tier,n) values (date '2026-12-18','svc:ai:t','svc',29990)" >/dev/null
E=$($V -c "select public.ai_service_budget_hold_v1(gen_random_uuid(),'claude-sonnet-5',3000,6000)->>'error'")
ok "$E" service_budget_trial "trial cap denial"
ok "$($V -c "select n from public.ai_usage where identity='svc:ai:d'")" 0 "day row untouched by a trial denial"
echo "[6] unpriced model and oversized call fail closed"
ok "$($V -c "select public.ai_service_budget_hold_v1(gen_random_uuid(),'claude-fable-5-1',10,10)->>'error'")" service_budget_unpriced "unpriced"
ok "$($V -c "select public.ai_service_budget_hold_v1(gen_random_uuid(),'claude-sonnet-5',2000000,6000)->>'error'")" service_budget_call_too_large "call too large (>250)"
echo "[7] abandoned reservation is charged at its reserve after 15 minutes"
$V -c "delete from public.ai_usage" >/dev/null
$V -c "select public.ai_service_budget_hold_v1('00000000-0000-0000-0000-0000000000aa','claude-sonnet-5',3000,6000)" >/dev/null
$V -c "update public.ai_usage set name_holds = jsonb_set(name_holds, '{00000000-0000-0000-0000-0000000000aa,e}', to_jsonb((now() - interval '1 minute')::text))" >/dev/null
$V -c "select public.ai_service_budget_hold_v1(gen_random_uuid(),'claude-haiku-4-5',100,100)" >/dev/null
ok "$($V -c "select n from public.ai_usage where identity='svc:ai:d'")" 30 "expired reserve (30) moved into spend"
echo "[8] privileges: anon/authenticated cannot execute"
for r in anon authenticated; do
  X=$($V -c "set role $r; select public.ai_service_budget_hold_v1(gen_random_uuid(),'claude-haiku-4-5',1,1)" 2>&1 | grep -c "permission denied")
  ok "$X" 1 "$r denied"
done
ok "$($V -c "set role service_role; select (public.ai_service_budget_status_v1())->>'cap_day_agorot'")" 1000 "service_role allowed"
echo "[9] rollback refuses with an open reservation, then passes"
$V -c "select public.ai_service_budget_hold_v1(gen_random_uuid(),'claude-haiku-4-5',100,100)" >/dev/null
R1=$($R $P/psql -q -d postgres -f $D/budget-rollback.sql 2>&1 | grep -c "open service-budget reservations")
ok "$R1" 1 "rollback refused"
$V -c "update public.ai_usage set name_holds='{}'" >/dev/null
$Q -f $D/budget-rollback.sql
ok "$($V -c "select count(*) from pg_proc where proname like 'ai_service_budget%'")" 0 "functions dropped; spend rows kept: $($V -c "select count(*) from public.ai_usage")"
$R $P/pg_ctl -D $D/d stop -m fast >/dev/null; rm -rf $D
echo ALL_PASS
