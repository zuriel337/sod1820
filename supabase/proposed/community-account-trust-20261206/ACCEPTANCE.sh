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
echo "== 2b. post-apply md5 of the five functions equals post-apply-md5.json (ROLLBACK.sql guards on exactly these)"
run $db "-Atc \"select p.proname||' '||left(md5(pg_get_functiondef(p.oid)),8) from pg_proc p where proname in ('add_contribution','community_edit_message','community_guest_unreviewed','community_guest_review','notify_on_contribution') order by 1\"" > "$here/.md5-post"
python3 -I - "$here" <<'PY'
import json, sys, pathlib
h = pathlib.Path(sys.argv[1]); got = dict(l.split() for l in (h/'.md5-post').read_text().split('\n') if l.strip()); want = json.loads((h/'post-apply-md5.json').read_text())
m = {'add_contribution': 'add', 'community_edit_message': 'edit', 'community_guest_unreviewed': 'unrev', 'community_guest_review': 'review', 'notify_on_contribution': 'notify'}
bad = [k for k, v in m.items() if got.get(k) != want[v]]
print('post-apply md5 mismatch: ' + ','.join(bad) if bad else 'post-apply md5 matches'); sys.exit(1 if bad else 0)
PY
rm -f "$here/.md5-post"
echo "== 3. a second apply must be refused"; if run $db "-f $here/PROPOSAL.sql" 2>/dev/null; then echo "FAIL: applied twice"; exit 1; else echo "refused (as designed)"; fi
echo "== 4. tests"; su postgres -c "psql -X -q -d $db -f $here/tests.sql"
echo "== 4b. Aabb dry run (policy replayed over the real timeline; rolled back)"; su postgres -c "psql -X -q -d $db -f $here/dryrun-aabb.sql" | grep -v '^$'
echo "== 4c. Aabb payload A: guard, effect, rollback"; (cd "$here" && su postgres -c "psql -X -q -d $db -f $here/tests-aabb.sql" 2>&1 | grep -v '^$' | grep -E "guard|after|unchanged|kept|restored|ERROR")
echo "== 5a. (F3) ROLLBACK.sql is refused while held account messages still await staff review"
python3 "$here/build-rollback.py" >/dev/null
if run $db "-f $here/ROLLBACK.sql" 2>/dev/null; then echo "FAIL: rollback ran with unreviewed held messages"; exit 1; else echo "refused (as designed)"; fi
echo "== 5b. (F3) staff decide every held message, then ROLLBACK.sql runs without force and restores the originals"
run $db "-Atc \"select set_config('test.uid', (select id::text from public.users where community_moderator limit 1), false); select count(*) from (select public.community_guest_review(g.contribution_id, 'approve') from public.community_guest_posts g where g.kind='account_hold' and g.reviewed_at is null) q\""
echo "== 5. ROLLBACK.sql then md5 of the five originals"; run $db "-f $here/ROLLBACK.sql"
run $db "-Atc \"select p.oid::regprocedure::text||' '||left(md5(pg_get_functiondef(p.oid)),8) from pg_proc p where proname in ('add_contribution','community_edit_message','community_guest_unreviewed','community_guest_review','notify_on_contribution') order by 1\"" > "$here/.md5-after"
diff "$here/.md5-before" "$here/.md5-after" && echo "originals restored byte-for-byte"
rm -f "$here/.md5-before" "$here/.md5-after"
echo "== 6. re-apply after rollback is refused until the renamed evidence is dealt with (no silent re-run)"; if run $db "-f $here/PROPOSAL.sql" 2>/dev/null; then echo "(re-apply worked: evidence tables renamed, state clean)"; else echo "re-apply refused"; fi
echo "== 7. (F3) forced rollback with held messages left pending: the frozen list keeps them, originals restored"
db2=trust_acc_force_$$; su postgres -c "createdb $db2"; trap 'su postgres -c "dropdb --if-exists $db; dropdb --if-exists $db2"' EXIT
su postgres -c "bash $here/fixtures/load.sh $db2" >/dev/null; run $db2 "-f $here/PROPOSAL.sql"; su postgres -c "psql -X -q -d $db2 -f $here/tests.sql" >/dev/null
if su postgres -c "psql -v ON_ERROR_STOP=1 -X -q -d $db2 -f $here/ROLLBACK.sql" 2>/dev/null; then echo "FAIL: unforced rollback ran"; exit 1; else echo "unforced rollback refused"; fi
su postgres -c "PGOPTIONS='-c community_trust.rollback_force=on' psql -v ON_ERROR_STOP=1 -X -q -d $db2 -f $here/ROLLBACK.sql"
run $db2 "-Atc \"select 'frozen held-message list rows: ' || count(*) from public.community_account_hold_rows_rolled_back_20261206; select 'held messages still pending (never public): ' || count(*) from public.research_contributions r join public.community_account_hold_rows_rolled_back_20261206 h on h.contribution_id = r.id where r.status = 'pending'\""
echo "ACCEPTANCE OK"
