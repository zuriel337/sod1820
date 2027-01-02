# Throwaway local PostgreSQL 16 only: no live address, no credentials, no production data. fixtures/live-guard.sql and live-public-reader.sql are the two LIVE function bodies
# as read on 2.1.2027 (their md5 must print 0d6fb209… and 6bd429be…); stand-ins.sql holds the tables they read. Run as root: ./verify-realpg.sh
set -uo pipefail
HERE=$(cd "$(dirname "$0")" && pwd)
W=$(mktemp -d); chmod 777 $W; BIN=/usr/lib/postgresql/16/bin; PORT=55441
cp "$HERE"/fixtures/live-guard.sql $W/live.sql; cp "$HERE"/fixtures/live-public-reader.sql $W/live2.sql; cp "$HERE"/fixtures/stand-ins.sql $W/fixture.sql; cp "$HERE"/PROPOSAL.sql "$HERE"/ROLLBACK.sql $W/; chmod a+r $W/*
run(){ su postgres -s /bin/bash -c "$*"; }
run "$BIN/initdb -D $W/db -A trust >/dev/null && $BIN/pg_ctl -D $W/db -o '-p $PORT -k $W' -l $W/log -w start >/dev/null"
trap 'run "$BIN/pg_ctl -D $W/db -m immediate stop >/dev/null" || true; rm -rf "$W"' EXIT
P(){ run "$BIN/psql -X -q -t -A -h $W -p $PORT -d postgres -v ON_ERROR_STOP=1 $*" 2>&1; }
P "-f $W/fixture.sql" >/dev/null; P "-f $W/live.sql" >/dev/null; P "-f $W/live2.sql" >/dev/null
P "-c \"create trigger trg_01 before insert on research_contributions for each row execute function rc_place_contribution_guard_v2()\"" >/dev/null
H="select md5(pg_get_functiondef('rc_place_contribution_guard_v2()'::regprocedure))||' '||md5(pg_get_functiondef('community_place_public_v2(text,text)'::regprocedure))"
echo "fixture md5 (live: 0d6fb209… 6bd429be…):"; P "-c \"$H\""
ins(){
 local out; out=$(P "-c \"set test.uid='$1'; set test.jwt='$2'; insert into research_contributions(origin,intent,body,status,target_type,target_id,parent_id) values ('community_2029','$5','x','approved','$3','$4',$6)\"" 2>&1 || true)
 case "$out" in *ERROR*) echo "REJECTED: $(echo "$out" | grep -o 'ERROR:  [a-z_]*' | head -1)";; *) echo "ACCEPTED";; esac
}
U=aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa
echo "-- BEFORE: els not guarded (pre-existing path)"; echo -n "guest els: "; ins '' '' els 11111111-1111-4111-8111-111111111111 תגובה null
echo "-- APPLY"; P "-f $W/PROPOSAL.sql"; echo "after md5:"; P "-c \"$H\""
echo "-- APPLY twice"; P "-f $W/PROPOSAL.sql"; P "-c \"$H\""
echo -n "guest public cipher:   "; ins '' '' els 7a1d3c52-9b0e-4f6a-8c21-5d4e3f2a1b09 תגובה null
cat > $W/anon.sql <<'A'
set test.uid='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'; set test.jwt='{"is_anonymous":"true"}';
insert into research_contributions(origin,intent,body,status,target_type,target_id) values ('community_2029','תגובה','x','approved','els','7a1d3c52-9b0e-4f6a-8c21-5d4e3f2a1b09');
A
chmod a+r $W/anon.sql; echo -n "anonymous-session public cipher: "; out=$(P "-f $W/anon.sql" 2>&1 || true); case "$out" in *community_account_required*) echo "REJECTED: community_account_required";; *) echo "ACCEPTED (BAD)";; esac
echo -n "member public (want OK): "; ins $U '{}' els 7a1d3c52-9b0e-4f6a-8c21-5d4e3f2a1b09 תגובה null
echo -n "member UPPER uuid (OK):  "; ins $U '{}' els 7A1D3C52-9B0E-4F6A-8C21-5D4E3F2A1B09 תגובה null
echo -n "member draft cipher:   "; ins $U '{}' els 11111111-1111-4111-8111-111111111111 תגובה null
echo -n "member private:        "; ins $U '{}' els 22222222-2222-4222-8222-222222222222 תגובה null
echo -n "member hidden:         "; ins $U '{}' els 33333333-3333-4333-8333-333333333333 תגובה null
echo -n "member unknown id:     "; ins $U '{}' els 44444444-4444-4444-8444-444444444444 תגובה null
echo -n "member slug as id:     "; ins $U '{}' els pub תגובה null
echo -n "member קשר kind:       "; ins $U '{}' els 7a1d3c52-9b0e-4f6a-8c21-5d4e3f2a1b09 קשר null
echo -n "member תצפית kind:     "; ins $U '{}' els 7a1d3c52-9b0e-4f6a-8c21-5d4e3f2a1b09 תצפית null
P "-c \"set test.uid='$U'; set test.jwt='{}'; insert into research_contributions(id,origin,intent,body,status,target_type,target_id) values ('99999999-9999-4999-8999-999999999999','community_2029','תגובה','root','approved','els','7a1d3c52-9b0e-4f6a-8c21-5d4e3f2a1b09'),('88888888-8888-4888-8888-888888888888','community_2029','תגובה','other','approved','els','7a1d3c52-9b0e-4f6a-8c21-5d4e3f2a1b09')\"" >/dev/null 2>&1 || true
echo -n "answer same cipher (OK): "; ins $U '{}' els 7a1d3c52-9b0e-4f6a-8c21-5d4e3f2a1b09 תגובה "'99999999-9999-4999-8999-999999999999'"
echo -n "answer wrong place:    "; ins $U '{}' topic x תגובה "'99999999-9999-4999-8999-999999999999'"
echo -n "legacy origin els row (untouched): "; out=$(P "-c \"insert into research_contributions(origin,intent,body,status,target_type,target_id) values ('els','x','old','approved','els','22222222-2222-4222-8222-222222222222')\"" 2>&1); case "$out" in *ERROR*) echo REJECTED;; *) echo ACCEPTED;; esac
echo "-- ROLLBACK"; P "-f $W/ROLLBACK.sql"; echo "restored md5:"; P "-c \"$H\""; echo "rollback twice:"; P "-f $W/ROLLBACK.sql"
echo -n "after rollback guest els unguarded again / member draft: "; ins $U '{}' els 11111111-1111-4111-8111-111111111111 תגובה null
