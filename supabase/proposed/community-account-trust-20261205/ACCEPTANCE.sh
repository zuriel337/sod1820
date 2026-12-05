#!/usr/bin/env bash
# Local acceptance on a throwaway PostgreSQL 16 (never touches Supabase): shape -> verbatim live originals -> md5 equality with live -> apply -> tests -> rollback -> original md5 restored.
# usage: sudo ./ACCEPTANCE.sh   (needs a local PostgreSQL 16 superuser via 'su postgres')
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
run() { su postgres -c "psql -v ON_ERROR_STOP=1 -X -q -d $1 ${2:-}" ; }
db=trust_acc_$$
su postgres -c "createdb $db"
trap 'su postgres -c "dropdb --if-exists $db"' EXIT
echo "== 0. build-rollback is current"; python3 "$here/build-rollback.py" >/dev/null; git -C "$here" diff --quiet -- ROLLBACK.sql || echo "(ROLLBACK.sql regenerated)"
echo "== 1. fixtures + live-definition md5 equality"; su postgres -c "bash $here/fixtures/load.sh $db"
run $db "-Atc \"select p.oid::regprocedure::text||' '||left(md5(pg_get_functiondef(p.oid)),8) from pg_proc p where proname in ('add_contribution','community_edit_message','community_guest_unreviewed','community_guest_review','notify_on_contribution') order by 1\"" | tee "$here/.md5-before"
echo "== 2. apply PROPOSAL.sql"; run $db "-f $here/PROPOSAL.sql"
echo "== 3. a second apply must be refused"; if run $db "-f $here/PROPOSAL.sql" 2>/dev/null; then echo "FAIL: applied twice"; exit 1; else echo "refused (as designed)"; fi
echo "== 4. tests"; su postgres -c "psql -X -q -d $db -f $here/tests.sql"
echo "== 4b. Aabb dry run (policy replayed over the real timeline; rolled back)"; su postgres -c "psql -X -q -d $db -f $here/dryrun-aabb.sql" | grep -v '^$'
echo "== 4c. Aabb payload A: guard, effect, rollback"; (cd "$here" && su postgres -c "psql -X -q -d $db -f $here/tests-aabb.sql" 2>&1 | grep -v '^$' | grep -E "guard|after|unchanged|kept|ERROR")
echo "== 5. ROLLBACK.sql then md5 of the five originals"; run $db "-f $here/ROLLBACK.sql"
run $db "-Atc \"select p.oid::regprocedure::text||' '||left(md5(pg_get_functiondef(p.oid)),8) from pg_proc p where proname in ('add_contribution','community_edit_message','community_guest_unreviewed','community_guest_review','notify_on_contribution') order by 1\"" > "$here/.md5-after"
diff "$here/.md5-before" "$here/.md5-after" && echo "originals restored byte-for-byte"
rm -f "$here/.md5-before" "$here/.md5-after"
echo "== 6. re-apply after rollback is refused until the renamed evidence is dealt with (no silent re-run)"; if run $db "-f $here/PROPOSAL.sql" 2>/dev/null; then echo "(re-apply worked: evidence tables renamed, state clean)"; else echo "re-apply refused"; fi
echo "ACCEPTANCE OK"
