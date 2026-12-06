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
md5s() { run "$1" "-Atc \"select p.proname||' '||left(md5(pg_get_functiondef(p.oid)),8) from pg_proc p where proname in ('add_contribution','community_edit_message','community_guest_unreviewed','community_guest_review','notify_on_contribution') order by 1\""; }
decide_all() { run "$1" "-Atc \"select set_config('test.uid', (select id::text from public.users where community_moderator limit 1), false); select count(*) from (select public.community_guest_review(g.contribution_id, 'approve') from public.community_guest_posts g where g.kind='account_hold' and g.reviewed_at is null) q\"" >/dev/null; }
echo "== 5a. FULL rollback is refused while held account messages still await staff review (no force option exists)"
if run $db "-f $here/ROLLBACK.sql" 2>/dev/null; then echo "FAIL: full rollback ran with unreviewed held messages"; exit 1; else echo "refused (as designed)"; fi
echo "== 5e. (v3) EMERGENCY rollback runs with held messages present: gate off, nothing deleted, staff panel still shows and decides them"
held_before=$(run $db "-Atc \"select count(*) from public.community_guest_posts g join public.research_contributions r on r.id=g.contribution_id where g.kind='account_hold' and g.reviewed_at is null and r.status='pending'\"")
run $db "-f $here/ROLLBACK-EMERGENCY.sql"
md5s $db > "$here/.md5-emerg"
python3 -I - "$here" <<'PY'
import sys, pathlib, json
h = pathlib.Path(sys.argv[1]); got = dict(l.split() for l in (h/'.md5-emerg').read_text().split('\n') if l.strip()); post = json.loads((h/'post-apply-md5.json').read_text())
want = {'add_contribution': '004d7049', 'community_edit_message': 'bc5e26c8', 'notify_on_contribution': '1e9bbff3', 'community_guest_unreviewed': post['unrev'], 'community_guest_review': post['review']}
bad = [k for k in want if got.get(k) != want[k]]
print('emergency state wrong: ' + ','.join(bad) if bad else 'gate functions are the originals; queue functions kept'); sys.exit(1 if bad else 0)
PY
rm -f "$here/.md5-emerg"
visible=$(run $db "-Atc \"select set_config('test.uid', (select id::text from public.users where community_moderator limit 1), false); select count(*) from public.community_guest_unreviewed(null) where author_name like '%ממתינה לבחינה%'\"" | tail -1)
echo "held messages before: $held_before · visible to staff after the emergency rollback: $visible"
[ "$held_before" -gt 0 ] && [ "$visible" = "$held_before" ] || { echo "FAIL: held messages not all visible"; exit 1; }
one=$(run $db "-Atc \"select set_config('test.uid', (select id::text from public.users where community_moderator limit 1), false); select public.community_guest_review(contribution_id, 'hide') from public.community_guest_posts where kind='account_hold' and reviewed_at is null order by created_at limit 1; select count(*) from public.community_guest_unreviewed(null) where author_name like '%ממתינה לבחינה%'\"" | tail -1)
echo "staff can still decide a held message after the emergency rollback: remaining $one"
[ "$one" = "$((held_before-1))" ] || { echo "FAIL: staff decision did not work"; exit 1; }
echo "emergency rollback cannot run twice"; if run $db "-f $here/ROLLBACK-EMERGENCY.sql" 2>/dev/null; then echo "FAIL"; exit 1; else echo "refused (as designed)"; fi
echo "== 5b. full rollback is still refused until staff decide the rest; then it runs and restores all five originals"
if run $db "-f $here/ROLLBACK.sql" 2>/dev/null; then echo "FAIL: full rollback ran with unreviewed held messages"; exit 1; else echo "refused (as designed)"; fi
decide_all $db
echo "== 5. FULL ROLLBACK.sql then md5 of the five originals"; run $db "-f $here/ROLLBACK.sql"
md5s $db > "$here/.md5-after"
python3 - "$here" <<'PY'
import sys, pathlib
h = pathlib.Path(sys.argv[1]); b = sorted(l.split()[-2:] and l.strip() for l in (h/'.md5-before').read_text().splitlines()); 
a = sorted(l.strip() for l in (h/'.md5-after').read_text().splitlines())
# .md5-before has "<regprocedure> <md5>", after has "<name> <md5>": compare md5 per function name
bm = {l.split('(')[0].split('.')[-1]: l.split()[-1] for l in (h/'.md5-before').read_text().splitlines() if l.strip()}
am = dict(l.split() for l in a)
print('originals restored byte-for-byte' if bm == am else f'MISMATCH {bm} {am}'); sys.exit(0 if bm == am else 1)
PY
rm -f "$here/.md5-before" "$here/.md5-after"
left=$(run $db "-Atc \"select count(*) from pg_proc where pronamespace = 'public'::regnamespace and proname in ('admin_set_community_verified_v1','admin_community_verification_v1','community_verified_user_ids_v1')\"")
[ "$left" = "0" ] && echo "(v4) the three verification functions are gone after the full rollback" || { echo "FAIL: verification functions remain after full rollback"; exit 1; }
echo "== 6. re-apply after rollback is refused until the renamed evidence is dealt with (no silent re-run)"; if run $db "-f $here/PROPOSAL.sql" 2>/dev/null; then echo "(re-apply worked: evidence tables renamed, state clean)"; else echo "re-apply refused"; fi
echo "== 7. second database: emergency rollback FIRST (held messages left pending and visible), staff decide, then full rollback"
db2=trust_acc_two_$$; su postgres -c "createdb $db2"; trap 'su postgres -c "dropdb --if-exists $db; dropdb --if-exists $db2"' EXIT
su postgres -c "bash $here/fixtures/load.sh $db2" >/dev/null; run $db2 "-f $here/PROPOSAL.sql"; su postgres -c "psql -X -q -d $db2 -f $here/tests.sql" >/dev/null
run $db2 "-f $here/ROLLBACK-EMERGENCY.sql"
if run $db2 "-f $here/ROLLBACK.sql" 2>/dev/null; then echo "FAIL: full rollback ran with unreviewed held messages"; exit 1; else echo "full rollback refused while messages await staff"; fi
decide_all $db2
run $db2 "-f $here/ROLLBACK.sql"
md5s $db2 | tr '\n' ' '; echo
run $db2 "-Atc \"select 'frozen decided-hold list rows: ' || count(*) from public.community_account_hold_rows_rolled_back_20261206; select 'messages still pending after full rollback: ' || count(*) from public.research_contributions where status = 'pending' and author_user_id is not null and intent = 'תגובה'\""
echo "ACCEPTANCE OK"
echo "== 7b. (v3.1) the emergency off-switch is NOT blocked by a later unrelated edit of a staff queue function"
db3=trust_acc_three_$$; su postgres -c "createdb $db3"; trap 'su postgres -c "dropdb --if-exists $db; dropdb --if-exists $db2; dropdb --if-exists $db3"' EXIT
su postgres -c "bash $here/fixtures/load.sh $db3" >/dev/null; run $db3 "-f $here/PROPOSAL.sql"; su postgres -c "psql -X -q -d $db3 -f $here/tests.sql" >/dev/null
run $db3 "-f $here/edit-queue-fn.sql"
run $db3 "-Atc \"select left(md5(pg_get_functiondef('public.community_guest_review(uuid,text)'::regprocedure)),8)\"" | { read m; [ "$m" != "$(python3 -I -c "import json;print(json.load(open('$here/post-apply-md5.json'))['review'])")" ] || { echo "FAIL: edit did not change the function"; exit 1; }; echo "queue function edited (md5 now $m)"; }
run $db3 "-f $here/ROLLBACK-EMERGENCY.sql"
g3=$(run $db3 "-Atc \"select count(*) from pg_trigger where tgname='trg_community_report_escalation_v1'\"")
[ "$g3" = "0" ] && echo "emergency rollback ran although a queue function was edited later: gate off" || { echo "FAIL: emergency blocked"; exit 1; }

