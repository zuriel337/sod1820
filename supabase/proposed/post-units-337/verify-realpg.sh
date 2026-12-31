#!/usr/bin/env bash
# post-units-337: 01-intake.sql and its rollback on a throwaway local PostgreSQL. No shared database, no address, no credentials: the cluster is
# created here, listens on a private socket only and is removed at the end. Every row is invented.
# Real here: every function of the live system the package calls or is read by, loaded from the repository files that hold them (README.md lists each).
# Each scenario prints "ok <n> - <name>" or "not ok <n> - <name>". Any failure, or a check that did not run, ends with a non-zero exit.
set -euo pipefail
HERE=$(cd "$(dirname "$0")" && pwd); ROOT=$(cd "$HERE/../../.." && pwd)
PG=${PG_BIN:-$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -1)}
[ -x "$PG/initdb" ] || { echo "PostgreSQL server binaries not found: set PG_BIN"; exit 2; }
PORT=${POST_UNITS_PG_PORT:-54415}; EXPECTED=87
SQL=${POST_UNITS_INTAKE_SQL:-$HERE/01-intake.sql}   # another version of the file: the same scenarios as a counter-example (README.md, "The harness")
T=$(mktemp -d); chmod 755 "$T"; [ "$(id -u)" != 0 ] || chown postgres "$T"
as() { if [ "$(id -u)" = 0 ]; then su postgres -s /bin/bash -c "$1"; else bash -c "$1"; fi; }
as "$PG/initdb -D $T/data -A trust -U postgres --locale=C.UTF-8 >/dev/null"
as "$PG/pg_ctl -D $T/data -o '-k $T -p $PORT -c listen_addresses=' -l $T/log -w start >/dev/null"
finish() { local rc=$?; trap - EXIT
  if [ "$rc" != 0 ] && [ -s "$T/err" ]; then echo "# stopped before the end; the database said:"; tail -n 8 "$T/err" | sed 's/^/#   /'; fi
  as "$PG/pg_ctl -D $T/data -m immediate stop >/dev/null" || true; rm -rf "$T"; exit "$rc"; }
trap finish EXIT
PSQL=(env -u PGHOST -u PGPASSWORD -u PGDATABASE -u PGUSER -u DATABASE_URL "$PG/psql" -h "$T" -p "$PORT" -U postgres -d postgres -v ON_ERROR_STOP=1 -qtAX)
Q() { "${PSQL[@]}" "$@" 2>>"$T/err"; }            # what a statement answers; its errors go to a log that a failed check prints
QE() { "${PSQL[@]}" "$@" 2>&1; }                  # the same, with warnings and errors in the answer
sqlstate() { local o; if o=$("${PSQL[@]}" -v VERBOSITY=sqlstate -c "$1" 2>&1 >/dev/null); then echo accepted; else echo "$o" | sed -n 's/^ERROR: *//p' | head -1; fi; }
g() { python3 -I -c '
import json, sys
d = json.load(sys.stdin)
def at(o, path):
    for k in path.split("."):
        if o is None: return None
        o = (o[int(k)] if int(k) < len(o) else None) if isinstance(o, list) else o.get(k)
    return o
print(*[json.dumps(at(d, p), ensure_ascii=False, sort_keys=True) for p in sys.argv[1:]])' "$@" 2>>"$T/err"; }
n=0; bad=0
ok() { if grep -q 'ERROR' "$T/err" 2>/dev/null; then no "$1" 'the values match, but the database reported an error on the way'; else n=$((n+1)); echo "ok $n - $1"; : > "$T/err"; fi; }
no() { n=$((n+1)); bad=$((bad+1)); echo "not ok $n - $1"; shift; local l; for l in "$@"; do echo "#   $l"; done; tail -n 4 "$T/err" 2>/dev/null | sed 's/^/#   log: /'; : > "$T/err"; }
is() { if [ "$1" = "$2" ]; then ok "$3"; else no "$3" "got:  $1" "want: $2"; fi; }

# ---------------------------------------------------------------------------------------------------------------------------------------------
# The live objects, from the repository files that hold them. A sparse checkout keeps a file it does not show in the commit itself.
rf() { if [ -f "$ROOT/$1" ]; then cat "$ROOT/$1"; else git -C "$ROOT" show "HEAD:$1"; fi; }
fn() { # fn <repository file> <function>: that function's own statement, cut out of a file that holds other statements too
  rf "$1" | awk -v f="$2" '
    !on && tolower($0) ~ ("^create (or replace )?function public\\." f "\\(") { on = 1 }
    on { print; s = $0
         while (match(s, /\$[A-Za-z_]*\$/)) { t = substr(s, RSTART, RLENGTH); s = substr(s, RSTART + RLENGTH); if (tag == "") tag = t; else if (t == tag) done = 1 }
         if (done) exit }'; echo ';'; }
fj() { rf "$1" | python3 -I -c 'import json, sys; print(json.load(sys.stdin)[sys.argv[1]]["sql"] + ";")' "$2"; }
W=supabase/proposed/world-classification-337-20261224
A=supabase/proposed/research-activity-layers-337-20261224
I=docs/reviews/gematria-intake-method-337-20261224
M=supabase/migrations
J=test/fixtures/live-method-trace-scanner-functions-20261224.json
export PGOPTIONS='-c check_function_bodies=off -c client_min_messages=warning'   # as the neighbouring harnesses load the same files
{ for f in fn_research_source_uid fn_research_claim_uid fn_snapshot_research_object_revision fn_zvi_standing_approve_research_object; do rf "$W/fixtures/$f.sql"; echo ';'; done
  fn "$I/fixture/live-schema-and-engine.sql" rd_is_admin; } | Q
Q -f "$HERE/fixtures.sql"
{ for f in admin_research_review admin_research_set_publication_v1 admin_research_attach_existing_graph_node_v1 channel_update_save_to_research \
           guard_group_source_status_hold_v1 group_source_media_publishable_v1 world_group_source_arrivals_v2; do rf "$W/fixtures/$f.sql"; echo ';'; done; } | Q
rf "$W/01-states.sql" | Q     # private_reason, its rule, and the publication function as it is live
rf "$W/03-desk.sql" | Q       # the desk: admin_material_bulk_v1 with its undo
{ fn "$A/01-readers.apply.psql" fn_research_open_findings_v1
  fn "$A/03-shared-readers.sql" fn_research_finding_state_v1
  fn "$A/03-shared-readers.sql" fn_research_finding_records_v1
  rf "$A/fixtures/gematria_public_word_eligible.sql"; echo ';'
  rf "$A/fixtures/gematria_word_method_value_v1.sql"; echo ';'
  fn "$M/20260826150000_gematria_normalize_v1_db_git_reconciliation.sql" fn_normalize_for_calc
  fn "$M/20260830150000_mfx2_dispatch_method_lifecycle_enforcement.sql" fn_dispatch_method
  fn "$M/20260829151530_engine_governance_predicates_and_composite_engine.sql" fn_method_value
  rf "$M/20260829152311_engine_governance_function_search_path_hardening.sql" | grep -E '^alter function public\.fn_method_value\('
  fn "$M/20260913152415_g2_graph_privacy_contribution_boundary_v1.sql" fn_graph_space_is_public
  fj "$J" fn_letter_val; fj "$J" fn_ragil; fj "$J" fn_atbach
  fn "$I/01-apply.PROPOSAL.sql" gematria_method_resolve_v1; } | Q
unset PGOPTIONS
LOADED="fn_research_source_uid(text) fn_research_claim_uid(text) fn_snapshot_research_object_revision() fn_zvi_standing_approve_research_object() rd_is_admin()
 admin_research_review(uuid,text,text,boolean) admin_research_set_publication_v1(uuid,boolean,text) admin_research_attach_existing_graph_node_v1(uuid,uuid,text)
 fn_research_private_reason_v1(public.research_objects) admin_material_bulk_v1(text,uuid[],jsonb,text) fn_research_open_findings_v1() fn_research_finding_state_v1(boolean,boolean)
 fn_research_finding_records_v1(integer) gematria_public_word_eligible(uuid) gematria_word_method_value_v1(uuid,text) fn_normalize_for_calc(text) fn_dispatch_method(text,text)
 fn_method_value(text,text) fn_graph_space_is_public(jsonb) fn_letter_val(text) fn_ragil(text) fn_atbach(text) gematria_method_resolve_v1(text,bigint,text)"
miss=""; for f in $LOADED; do [ "$(Q -c "select to_regprocedure('public.$f') is not null")" = t ] || miss="$miss $f"; done
is "${miss:-none}" none 'setup: every live function the package needs was loaded from its repository file'
is "$(Q -c "select fn_ragil('יעקב אשר') || ',' || fn_ragil('בנימין נתניהו') || ',' || (gematria_method_resolve_v1('חסד תורה', 683, 'רגיל')->>'state')")" '683,683,ok' 'setup: the loaded engine calculates'
is "$(cd "$HERE" && sha256sum 01-intake.sql 01-intake.rollback.sql | tr '\n' ';')" "$(grep -E '^[0-9a-f]{64}  01-intake(\.rollback)?\.sql$' "$HERE/README.md" | tr '\n' ';')" \
   'setup: README.md names the sha256 of the two SQL files exactly as they are tested here'

# ---------------------------------------------------------------------------------------------------------------------------------------------
# From here a statement that fails does not stop the run: its check goes red with the database's own words, and the next scenario still runs.
set +e
AD=00000000-0000-0000-0000-0000000000ad; BE=00000000-0000-0000-0000-0000000000be
ADMIN="set t.uid = '$AD'; set role authenticated;"; MEMBER="set t.uid = '$BE'; set role authenticated;"
OURS="('fn_post_units_v1','fn_post_unit_claims_v1','fn_post_is_public_v1','post_unit_intake_v1','trg_post_unit_intake_v1','admin_post_unit_publish_v1','fn_post_unit_row_says_v1','admin_post_unit_decide_v1')"
objects() { Q -c "select (select count(*) from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname in $OURS) || ' functions, ' || (select count(*) from pg_trigger t where t.tgrelid = 'public.posts'::regclass and not t.tgisinternal) || ' triggers'"; }
state() { Q -c "select md5(coalesce(string_agg(x, ',' order by x), '')) from (select 'r' || md5(r::text) as x from public.research_objects r union all select 'v' || count(*) from public.research_object_revisions union all select 'l' || count(*) from public.decision_ledger union all select 'q' || md5(q::text) from public.word_review_queue q) s"; }
rows() { Q -c "select count(*) from public.research_objects where split_part(coalesce(source_ref, ''), '#', 1) = 'posts:$1' and source_ref <> 'posts:$1#probe'"; }
seen() { Q -c "set role anon; select count(*) from public.research_objects where split_part(coalesce(source_ref, ''), '#', 1) = 'posts:$1' and source_ref <> 'posts:$1#probe'"; }
newpost() { Q -c "insert into public.posts (id, title, slug, date, tags, source${2:+, $2}) values ($1, 'פוסט $1', 'post-$1', now() - interval '1 day', '{}', 'wp'${3:+, $3})"; }
save() { Q -c "update public.posts set content = \$html\$$2\$html\$, modified = now() where id = $1"; }
intake() { Q -c "set role service_role; select public.post_unit_intake_v1($1)"; }
ids() { local out="" x; for x in "$@"; do out="$out${out:+,}'$x'"; done; echo "array[$out]::uuid[]"; }
publish() { local c; c=$(Q -c "$ADMIN select public.admin_post_unit_publish_v1($1, $2)" | g code | tr -d '"'); Q -c "$ADMIN select public.admin_post_unit_publish_v1($1, $2, '$c')"; }
desk() { local c; c=$(Q -c "$ADMIN select public.admin_material_bulk_v1('$1', $2, '${3:-{\}}'::jsonb)" | g code | tr -d '"'); Q -c "$ADMIN select public.admin_material_bulk_v1('$1', $2, '${3:-{\}}'::jsonb, '$c')"; }
unit() { # unit <id> <heading> <date or -> <claim>...   a claim is expression|method|result; the method may be empty
  local id=$1 head=$2 day=$3 c e m r; shift 3
  printf '<section id="%s" data-sod-unit="%s" aria-labelledby="%s-title" dir="rtl" style="margin:24px 0;padding:16px">\n<h2 id="%s-title">%s</h2>\n' "$id" "$id" "$id" "$id" "$head"
  [ "$day" = - ] || printf '<p style="font-size:14px"><time datetime="%s">נוסף לפוסט</time></p>\n' "$day"
  for c in "$@"; do IFS='|' read -r e m r <<<"$c"; printf '<p data-expression="%s"%s data-result="%s">%s = %s</p>\n' "$e" "${m:+ data-method=\"$m\"}" "$r" "$e" "$r"; done
  printf '<p>טקסט חופשי של הכותב.</p>\n</section>\n'; }
row() { Q -c "select concat_ws('|', r.status, r.privacy_scope, coalesce(r.meta #>> '{governance,published}', '-'), coalesce(r.meta #>> '{ext,post_unit,closed,reason}', '-'), coalesce(r.private_reason, '-'), case when r.promoted_node_id is null then 'no place' else 'placed' end) from public.research_objects r where r.id = '$1'"; }

# --- R. the file applies, and applies again
if Q -f "$SQL" >/dev/null && Q -f "$SQL" >/dev/null; then ok 'R1 01-intake.sql applies, and a second apply right after it succeeds'; else no 'R1 01-intake.sql applies, and a second apply right after it succeeds'; fi
is "$(objects)" '8 functions, 2 triggers' 'R2 after two applies there are eight functions and two triggers, each once'

# --- A. the acceptance unit, as it is written in the post
U=yaakov-asher-683-20261229; REF="posts:5107#$U"
A_HTML=$(cat <<'H'
<p>פתיחת הפוסט.</p>
<section id="yaakov-asher-683-20261229" data-sod-unit="yaakov-asher-683-20261229" aria-labelledby="yaakov-asher-683-20261229-title" dir="rtl" style="margin:32px 0;padding:20px;border:1px solid #c9a44c">
<h2 id="yaakov-asher-683-20261229-title">יעקב אשר</h2>
<p style="font-size:14px"><time datetime="2026-12-29">נוסף לפוסט ב־29.12.2026</time></p>
<p data-expression="יעקב אשר" data-method="רגיל" data-result="683">יעקב אשר = 683</p>
<p data-expression="בנימין נתניהו" data-method="רגיל" data-result="683">בנימין נתניהו = 683</p>
<p>טקסט חופשי של הכותב.</p>
</section>
<p>סיום הפוסט.</p>
H
)
Q -c "insert into public.posts (id, title, content, slug, date, tags, source) values (5107, 'פוסט 5107', \$html\$$A_HTML\$html\$, 'post-5107', now() - interval '1 day', '{}', 'wp')"
is "$(Q -c "select count(*) || ' row: ' || string_agg(concat_ws('|', kind, value, array_to_string(terms, '+'), engine_verified, status, privacy_scope, source, source_ref, statement), ' ; ') from public.research_objects")" \
   "1 row: relation|683|יעקב אשר+בנימין נתניהו|t|candidate|private|posts|$REF|«יעקב אשר» = «בנימין נתניהו» = 683 · רגיל" \
   'A1 saving the post creates exactly one row: a verified relation of 683 with both terms, a private candidate, addressed by the unit id'
is "$(Q -c "select meta::text from public.research_objects where source_ref = '$REF'")" \
   "$(Q -c "select jsonb_build_object('governance', jsonb_build_object('human_gate', 'ZURIEL', 'published', false, 'canonicalized', false, 'verification_preserved', true), 'ext', jsonb_build_object('post_unit', jsonb_build_object('intake', 'post_unit_intake_v1', 'unit_id', '$U', 'unit_ref', '$REF', 'title_id', '$U-title', 'label', 'יעקב אשר', 'added_on', '2026-12-29', 'update_fragment', 'update:2026-12-29:יעקב-אשר', 'in_stack', false, 'fingerprint', md5('בנימין נתניהו|רגיל|683' || E'\n' || 'יעקב אשר|רגיל|683'))))::text")" \
   'A2 its meta is exactly the designed one: the heading, the date as written, the dated-update name as provenance, the fingerprint'
is "$(Q -c "select (engine_detail - 'verified_at')::text || ' ' || (engine_detail ? 'verified_at') || ' ' || confidence || ' ' || coalesce(contributor, 'nobody') from public.research_objects where source_ref = '$REF'")" \
   "$(Q -c "select jsonb_build_object('verification_state', 'match', 'engine', 'gematria_method_resolve_v1', 'claimed_value', 683, 'method', 'רגיל', 'claimed_method', 'רגיל', 'results', jsonb_build_array(jsonb_build_object('expression', 'יעקב אשר', 'method', 'רגיל', 'label', 'רגיל', 'value', 683, 'basis', 'stated', 'stated', 'רגיל'), jsonb_build_object('expression', 'בנימין נתניהו', 'method', 'רגיל', 'label', 'רגיל', 'value', 683, 'basis', 'stated', 'stated', 'רגיל')))::text") true 100 nobody" \
   'A3 the engine answer of every expression is recorded; no credit is invented'
is "$(Q -c "set role anon; select count(*) from public.research_objects")/$(Q -c "$MEMBER select count(*) from public.research_objects")/$(Q -c "$ADMIN select count(*) from public.research_objects")/$(Q -c "select count(*) from public.fn_research_open_findings_v1()")" 0/0/1/0 \
   'A4 a visitor and a member read nothing, the administrator reads it, and the open-findings reader does not return it'

# --- B. saving again writes nothing
S0=$(state)
Q -c "update public.posts set content = content where id = 5107; update public.posts set content = content, title = title, modified = now() where id = 5107"
B=$(Q -c "set role service_role; select public.post_unit_intake_v1(5107) #>> '{units,0,groups,0,result}'; select public.post_unit_intake_v1(5107) #>> '{units,0,groups,0,result}'" | tr '\n' ' ')
is "$(state) rows=$(rows 5107) revisions=$(Q -c 'select count(*) from public.research_object_revisions') $B" "$S0 rows=1 revisions=0 same same " \
   'B1 two more saves and two direct runs change nothing: one row, no revision row, both runs answer "same"'

# --- C. the owner approval
RID=$(Q -c "select id from public.research_objects where source_ref = '$REF'"); RIDS=$(ids "$RID")
is "$(sqlstate "$MEMBER select public.admin_post_unit_publish_v1($RIDS, false)")/$(sqlstate "set role anon; select public.admin_post_unit_publish_v1($RIDS, false)")" 42501/42501 \
   'C1 a member and a visitor are refused the approval (42501)'
is "$(Q -c "select string_agg(r || ':' || (select count(*) from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname in $OURS and has_function_privilege(r, p.oid, 'execute')), ' ' order by r) from unnest(array['anon', 'authenticated']) r") $(Q -c "select has_function_privilege('service_role', 'public.post_unit_intake_v1(bigint)', 'execute')") $(sqlstate "set role anon; select public.post_unit_intake_v1(5107)")/$(sqlstate "$MEMBER select public.post_unit_intake_v1(5107)")" \
   'anon:0 authenticated:2 t 42501/42501' 'C2 a visitor may run none of the eight functions and a member only the two of the administrator, which refuse him; neither can run the intake, the service role can'
S0=$(state); P=$(Q -c "$ADMIN select public.admin_post_unit_publish_v1($RIDS, false)"); CODE=$(echo "$P" | g code | tr -d '"')
is "$(echo "$P" | g applied done refused receipt) code:${#CODE} $(state)" "false 1 {} null code:32 $S0" 'C3 the preview shows one row would be published, returns a code and changes nothing'
is "$(Q -c "$ADMIN select public.admin_post_unit_publish_v1($RIDS, false, 'not-the-code')" | g ok error) $(Q -c "$ADMIN select public.admin_post_unit_publish_v1($RIDS, true, '$CODE')" | g ok error) $(state)" \
   "false \"selection_changed_since_preview\" false \"selection_changed_since_preview\" $S0" 'C4 a wrong code, and the code of another decision, are refused'
R1=$(Q -c "$ADMIN select public.admin_post_unit_publish_v1($RIDS, false, '$CODE')"); REC1=$(echo "$R1" | g receipt | tr -d '"')
is "$(echo "$R1" | g applied done items.0.published) $(Q -c "select concat_ws('|', status, privacy_scope, meta #>> '{governance,published}', meta #>> '{governance,publication_rule}', (meta #>> '{governance,published_at}') is not null, meta #>> '{governance,approved_by}', promoted_node_id is null) from public.research_objects where id = '$RID'")" \
   "true 1 true approved|public|true|owner_publication_approval|t|$AD|t" 'C5 with the code the row is approved, open and marked published by the owner approval; nothing is placed'
is "$(Q -c "set role anon; select statement from public.research_objects")/$(Q -c "select count(*) from public.fn_research_open_findings_v1() f where f.id = '$RID'")" \
   '«יעקב אשר» = «בנימין נתניהו» = 683 · רגיל/1' 'C6 a visitor reads it, and the open-findings reader returns it'
is "$(Q -c "select count(*) || ' record: ' || string_agg(concat_ws('|', source, rid = 'research:$RID', here, state, calc, research, relation, promo), ';') from public.fn_research_finding_records_v1(683)")" \
   '1 record: research|t|t|approved|t|t|t|t' 'C7 fn_research_finding_records_v1(683), the number page reader, returns it with here = true, verified and approved'
is "$(Q -c "select count(*) from public.research_objects where id = '$RID' and privacy_scope = 'public' and status in ('approved', 'canonical') and meta #>> '{governance,published}' = 'true' and coalesce(meta #>> '{governance,published_at}', meta #>> '{governance,approved_at}') is not null")" 1 \
   'C8 the conditions of the discovery feed hold on it (the conditions only; the feed function itself is not loaded here)'
R2=$(publish "$RIDS" true)
is "$(echo "$R2" | g applied done items.0.tree) $(Q -c "select concat_ws('|', status, privacy_scope, promoted_node_id, engine_detail->>'verification_state', meta #>> '{governance,published}') from public.research_objects where id = '$RID'")" \
   'true 1 "placed" canonical|public|20000000-0000-0000-0000-000000000683|match|true' 'C9 asked to place, with the number 683 in the tree: canonical and pointing at that number'
newpost 5109; save 5109 "$(unit mixed-17 'שתי שיטות' - 'טוב|רגיל|17' 'אב|אטבח|17')"
MID=$(Q -c "select id from public.research_objects where source_ref = 'posts:5109#mixed-17'")
R3=$(publish "$(ids "$MID")" true)
is "$(echo "$R3" | g applied done items.0.published items.0.tree) $(row "$MID")" 'true 1 true "number_not_in_tree" canonical|public|true|-|-|no place' \
   'C10 asked to place, with no such number in the tree: published all the same, reported number_not_in_tree, no place'

# --- D. the World reader
STACK=$(printf '<p>פתיחה</p>\n<div class="updates" data-sod-update-stack data-reading-timeline="newest-first">\n%s</div>\n' "$(unit stack-41 'בתוך הערימה' 2026-12-30 'אם|רגיל|41' 'אלי|רגיל|41')")
newpost 5111; save 5111 "$STACK"
SID=$(Q -c "select id from public.research_objects where source_ref = 'posts:5111#stack-41'"); R4=$(publish "$(ids "$SID")" true)
is "$(echo "$R4" | g done items.0.in_stack items.0.world) $(Q -c "select count(*) from public.research_objects where id = '$SID' and source_ref like 'posts:%#%' and engine_verified = true and promoted_node_id is not null and split_part(source_ref, '#', 2) ~ '^[A-Za-z0-9][A-Za-z0-9_-]{0,120}\$' and split_part(source_ref, '#', 1) = 'posts:5111' and (meta #>> '{ext,post_unit,in_stack}')::boolean")" \
   '1 true null 1' 'D1 a unit inside the update stack: address posts:<id>#<unit id>, engine verified, placed, a valid unit id, in_stack true, and no note'
is "$(echo "$R1" | g items.0.in_stack items.0.world) $(echo "$R2" | g items.0.in_stack items.0.world) $(Q -c "select count(*) from public.research_objects where id = '$RID' and source_ref like 'posts:%#%' and engine_verified = true and promoted_node_id is not null and split_part(source_ref, '#', 2) ~ '^[A-Za-z0-9][A-Za-z0-9_-]{0,120}\$' and not (meta #>> '{ext,post_unit,in_stack}')::boolean")" \
   'false "needs_stack_or_registry" false "needs_stack_or_registry" 1' 'D2 the top-level 683 unit holds the same four conditions, is not in the stack, and was published with the note needs_stack_or_registry'
D3_HTML='<div data-sod-update-stack><section id="a1" data-sod-unit="a1"></section></div><section id="a2" data-sod-unit="a2" data-sod-update-stack data-reading-timeline></section><div data-reading-timeline="x" data-sod-update-stack><div><p>t</p></div><section id="a3" data-sod-unit="a3"></section></div><section id="a4" data-sod-unit="a4"></section><div data-sod-update-stack data-reading-timeline><p>never closed<section id="a5" data-sod-unit="a5"></section>'
is "$(Q -c "select string_agg(unit_id || ':' || in_stack, ' ') from public.fn_post_units_v1(\$html\$$D3_HTML\$html\$)")" 'a1:false a2:true a3:true a4:false a5:true' \
   'D3 in_stack follows the reader: both attributes on one element (the unit itself or one that holds it); one attribute alone, or a unit after the stack, is not in it'

# --- E. an edit that does not change what the unit says
E_HTML=$(printf '<p>פתיחה חדשה.</p>\n<section id="%s" data-sod-unit="%s" aria-labelledby="%s-title" dir="rtl" style="margin:8px 0;padding:4px;background:#fffdf5">\n<h2 id="%s-title" class="t">יעקב אשר &amp; עדכון</h2>\n<p><time datetime="2026-12-29">נוסף לפוסט ב־29.12.2026</time></p>\n<p style="color:#333" data-result="683" data-method="רגיל" data-expression="בנימין נתניהו">בנימין נתניהו = 683</p>\n<p data-expression="יעקב אשר" data-method="רגיל" data-result="683">יעקב אשר = 683</p>\n<p>פסקה חופשית שנוספה.</p>\n<p>טקסט חופשי.</p>\n</section>\n' "$U" "$U" "$U" "$U")
save 5107 "$E_HTML"
is "$(rows 5107) $(seen 5107) $(Q -c "select concat_ws('|', id = '$RID', statement, meta #>> '{ext,post_unit,label}') from public.research_objects where source_ref = '$REF'") $(row "$RID")" \
   '1 1 t|«יעקב אשר» = «בנימין נתניהו» = 683 · רגיל|יעקב אשר & עדכון canonical|public|true|-|-|placed' \
   'E1 a new heading, new styles, the two expressions in the other order and one more paragraph: the same single row, still public, only its heading follows'

# --- F. an edit that changes what a published unit says
save 5107 "$(unit "$U" 'יעקב אשר' 2026-12-29 'יעקב אשר|רגיל|683' 'חסד תורה|רגיל|683')"
NID=$(Q -c "select id from public.research_objects where source_ref = '$REF' and id <> '$RID'")
is "$(rows 5107) $(seen 5107) $(row "$RID") $(Q -c "select meta #>> '{ext,post_unit,closed,was,privacy_scope}' from public.research_objects where id = '$RID'") / $(Q -c "select concat_ws('|', status, privacy_scope, parent_id = '$RID', statement) from public.research_objects where id = '$NID'")" \
   '2 0 canonical|private|false|claim_changed|-|placed public / candidate|private|t|«יעקב אשר» = «חסד תורה» = 683 · רגיל' \
   'F1 an expression replaced: the published row is closed and no visitor reads it; a new private candidate names it as its parent'
save 5107 "$E_HTML"
is "$(rows 5107) $(seen 5107) $(row "$RID") / $(row "$NID")" '2 1 canonical|public|true|-|-|placed / candidate|private|false|claim_changed|-|no place' \
   'F2 edited back to the original: the original row is public again and the other one is closed'
save 5107 "$(unit "$U" 'יעקב אשר' 2026-12-29 'יעקב אשר|רגיל|683' 'בנימין נתניהו|רגיל|683' 'תרפג|רגיל|683')"
is "$(rows 5107) $(seen 5107) $(row "$RID") / $(row "$NID") $(Q -c "select concat_ws('|', parent_id = '$RID', array_to_string(terms, '+')) from public.research_objects where id = '$NID'")" \
   '2 0 canonical|private|false|claim_changed|-|placed / candidate|private|false|-|-|no place t|יעקב אשר+בנימין נתניהו+תרפג' \
   'F3 a third expression added: the published row is closed again; the one waiting candidate now says all three and still names its parent'
save 5107 "$E_HTML"
is "$(rows 5107) $(seen 5107) $(row "$RID") / $(row "$NID")" '2 1 canonical|public|true|-|-|placed / candidate|private|false|claim_changed|-|no place' 'F4 edited back again: restored again, no third row'

# --- G. the unit removed, the unit returned
save 5107 '<p>הפוסט בלי היחידה.</p>'
G1="$(seen 5107) $(row "$RID")"; save 5107 "$E_HTML"
is "$G1 / $(rows 5107) $(seen 5107) $(row "$RID")" '0 canonical|private|false|unit_removed|-|placed / 2 1 canonical|public|true|-|-|placed' 'G1 the unit removed: closed. The unit returned unchanged: restored'

# --- H. the post leaves the public, each way separately
Q -c "insert into public.research_objects (kind, statement, source, source_ref, status, privacy_scope) values ('observation', 'שורה של כותב אחר, לבדיקת הקורא', 'posts', 'posts:5107#probe', 'approved', 'public')"
agree() { Q -c "select public.fn_post_is_public_v1(5107) || '=' || exists (select 1 from public.fn_research_open_findings_v1() f where f.source_ref = 'posts:5107#probe')"; }
hway() { # hway <name> <the change that unpublishes> <the change that republishes>
  Q -c "update public.posts set $2 where id = 5107"; local a; a="$(seen 5107) $(row "$RID") $(agree)"
  Q -c "update public.posts set $3 where id = 5107"
  is "$a / $(seen 5107) $(row "$RID") $(agree)" '0 canonical|private|false|post_unpublished|-|placed false=false / 1 canonical|public|true|-|-|placed true=true' "$1"; }
hway 'H1 the draft tag: closed and unread by a visitor; the tag removed: restored; both times the rule equals the reader' "tags = '{טיוטה}'" "tags = '{}'"
hway 'H2 hidden from the home: closed; shown again: restored' 'home_hidden = true' 'home_hidden = false'
hway 'H3 a date in the future: closed; a date in the past: restored' "date = now() + interval '1 day'" "date = now() - interval '1 day'"
hway 'H4 the source gpt-draft: closed; the source wp: restored' "source = 'gpt-draft'" "source = 'wp'"
hway 'H5 an empty slug: closed; the slug returned: restored' "slug = ''" "slug = 'post-5107'"
H6=""; for s in "tags = '{פורום}'" "source = 'web'" "source = 'GPT-Draft'" "slug = null" "slug = '   '" "date = null" "tags = null, home_hidden = null" "tags = '{אחר}'"; do
  Q -c "update public.posts set $s where id = 5107"; H6="$H6$(agree) "; Q -c "update public.posts set tags = '{}', source = 'wp', slug = 'post-5107', date = now() - interval '1 day', home_hidden = false where id = 5107"; done
is "$H6$(seen 5107) $(row "$RID")" 'false=false false=false false=false false=false false=false false=false true=true true=true 1 canonical|public|true|-|-|placed' \
   'H6 in eight further states (forum tag, source web, capital letters, no slug, blank slug, no date, empty fields, another tag) fn_post_is_public_v1 equals the reader'

# --- I. the post deleted
newpost 5108; save 5108 "$(unit i-unit 'פוסט שיימחק' - 'חסד תורה|רגיל|683' 'תרפג|רגיל|683')"
IID=$(Q -c "select id from public.research_objects where source_ref = 'posts:5108#i-unit'"); publish "$(ids "$IID")" false >/dev/null
I1="$(seen 5108) $(row "$IID")"; Q -c "delete from public.posts where id = 5108"
is "$I1 / $(rows 5108) $(seen 5108) $(row "$IID")" '1 approved|public|true|-|-|no place / 1 0 approved|private|false|post_missing|-|no place' 'I1 the post deleted: its row stays, closed, and no visitor reads it'

# --- C, again: what the approval refuses
PROBE=$(Q -c "select id from public.research_objects where source_ref = 'posts:5107#probe'"); S0=$(state)
C11=$(publish "$(ids "$NID" "$IID" "$PROBE" 00000000-0000-0000-0000-00000000dead)" true)
is "$(echo "$C11" | g applied done refused receipt) $([ "$(state)" = "$S0" ] && echo 'nothing changed')" \
   'true 0 {"not_a_post_unit": 1, "not_found": 1, "not_in_the_post": 1, "post_not_public": 1} null nothing changed' \
   'C11 the approval refuses a row the post no longer says, a row whose post is gone, a row of another writer and an unknown id; nothing changes and no receipt is written'
newpost 5112; save 5112 "$(unit c12-unit 'שיטה שהושבתה' - 'אב|אטבח|17')"; XID=$(Q -c "select id from public.research_objects where source_ref = 'posts:5112#c12-unit'")
Q -c "update public.gematria_methods set active = false where method_key = 'אטבח'"; C12=$(publish "$(ids "$XID")" false)
Q -c "update public.gematria_methods set active = true where method_key = 'אטבח'"; C12="$(echo "$C12" | g done refused) $(row "$XID")"; save 5112 "$(unit c12-unit 'שיטה שהושבתה' - 'אב|אטבח|17')"
is "$C12 / $(row "$XID")" '0 {"not_in_the_post": 1} candidate|private|false|claim_changed|-|no place / candidate|private|false|-|-|no place' \
   'C12 a claim the engine no longer confirms at the moment of approval is refused and stays a private candidate'

# --- J. claims the engine does not confirm
LONG='אבגדהוזחטי כלמנסעפצקר שתאבגדהוזח טיכלמנסעפצ קרשתאבגדהו זחטיכלמנסע פצקרשתאבגד הוזחטיכלמנ'
J_HTML="$(unit j-mixed 'טענות שלא אומתו' - 'חסד|רגיל|72' 'חסד|רגיל|73' 'תורה|שיטה שאינה קיימת|611' 'hello world|רגיל|100' 'אמת|רגיל|abc' "$LONG|רגיל|5")$(unit j-empty 'אף טענה לא אומתה' - 'שלום|רגיל|1')"
Q -c "insert into public.word_review_queue (original_text, extracted, reason, kind, word_count, flags, source) values ('שלום', 'שלום', 'mismatch', 'phrase', 1, '{\"update_id\": \"from another intake\"}', 'channel_updates')"
newpost 5110; Q -c "$MEMBER update public.posts set content = \$html\$$J_HTML\$html\$ where id = 5110"
is "$(rows 5110) $(Q -c "select concat_ws('|', kind, statement, meta #>> '{ext,post_unit,unit_id}', status, privacy_scope) from public.research_objects where split_part(source_ref, '#', 1) = 'posts:5110'")" \
   '1 fact|«חסד» = 72 · רגיל|j-mixed|candidate|private' 'J1 only the confirmed claim becomes a finding; the unit with no confirmed claim creates no row (saved by a member who may not run the intake)'
is "$(Q -c "select string_agg(left(extracted, 12) || ':' || reason || ':' || hits || ':' || (flags #>> '{post_unit,unit_id}'), ' ' order by reason collate \"C\", extracted collate \"C\") from public.word_review_queue where flags #>> '{post_unit,post_id}' = '5110'")" \
   'אמת:claim_not_read:1:j-mixed תורה:method_unknown:1:j-mixed חסד:mismatch:1:j-mixed שלום:mismatch:2:j-empty hello world:phrase_not_computable:1:j-mixed אבגדהוזחטי כ:too_long:1:j-mixed' \
   'J2 each unconfirmed claim is one row in the review queue with its reason: a wrong result, an unknown method, not Hebrew, an unread number, too long; a phrase that already waited there from another intake gets one more hit, not a second row'
is "$(intake 5110 | g units.0.groups.0.result units.0.review.0.reason units.0.review.1.reason units.0.review.2.reason units.1.groups units.1.review.0.reason)" \
   '"same" "mismatch" "method_unknown" "phrase_not_computable" [] "mismatch"' 'J3 the report of the intake lists them'
S0=$(state); save 5110 "$J_HTML"; intake 5110 >/dev/null
is "$(state) $(Q -c "select count(*) || ' rows, kept: ' || (select flags->>'update_id' from public.word_review_queue where extracted = 'שלום') from public.word_review_queue")" "$S0 7 rows, kept: from another intake" \
   'J4 saving the same post again adds no review row and no hit, also for the phrase another intake had queued'

# --- K. one unit, several numbers; two methods; a unit inside a unit
K_HTML=$(cat <<'H'
<section id="g38-sprout-138" data-sod-unit="g38-sprout-138" dir="rtl">
<h3 class="k">צמח</h3>
<p><a id="g38-a" href="/number/38?from=post" data-expression="לח" data-method="רגיל" data-method-version="1" data-result="38" data-reading-calculation="38" aria-label="לח = 38 > 37">לח</a></p>
<p><a id="g38-b" href="/number/138?from=post" data-expression="צמח" data-method="רגיל" data-method-version="1" data-result="138" data-reading-calculation="138" aria-label="צמח = 138">צמח</a>
<a data-result="138" id="g38-c" href='/number/138' data-expression='מנחם'>מנחם</a>
<a id="g38-d" href="/number/138" data-expression="חלק" data-method="רגיל" data-result="138">חלק</a></p>
</section>
H
)
newpost 5120; save 5120 "$K_HTML"
is "$(Q -c "select count(*) || ' rows, ' || count(distinct source_ref) || ' address: ' || string_agg(concat_ws('|', kind, value, statement, coalesce(meta #>> '{ext,post_unit,label}', '-'), coalesce(meta #>> '{ext,post_unit,added_on}', 'no date'), meta #> '{ext,post_unit}' ? 'update_fragment'), ' ; ' order by value) from public.research_objects where source_ref = 'posts:5120#g38-sprout-138'") $(Q -c "select engine_detail #>> '{results,1,basis}' from public.research_objects where source_ref = 'posts:5120#g38-sprout-138' and value = 138")" \
   '2 rows, 1 address: fact|38|«לח» = 38 · רגיל|צמח|no date|f ; relation|138|«צמח» = «מנחם» = «חלק» = 138 · רגיל|צמח|no date|f engine_unique' \
   'K1 one claim of 38 and three of 138 in one unit: two rows under one address; no date is invented; a claim with no method is settled by the engine'
is "$(Q -c "select concat_ws('|', kind, statement, engine_detail ? 'method', engine_detail #>> '{results,1,method}') from public.research_objects where id = '$MID'")" 'relation|«טוב» (רגיל) = «אב» (אטבח) = 17|f|אטבח' \
   'K2 two expressions by two methods: each method is written beside its expression'
newpost 5121; save 5121 "$(printf '<section id="outer-u" data-sod-unit="outer-u">\n<h2>חיצונית</h2>\n<p data-expression="חסד" data-method="רגיל" data-result="72">חסד</p>\n<section id="inner-u" data-sod-unit="inner-u">\n<h3>פנימית</h3>\n<p data-expression="תורה" data-method="רגיל" data-result="611">תורה</p>\n</section>\n<section><p>מקטע רגיל</p></section>\n</section>\n')"
is "$(Q -c "select string_agg(concat_ws('|', meta #>> '{ext,post_unit,unit_id}', statement, meta #>> '{ext,post_unit,label}'), ' ; ' order by value) from public.research_objects where split_part(source_ref, '#', 1) = 'posts:5121'")" \
   'outer-u|«חסד» = 72 · רגיל|חיצונית ; inner-u|«תורה» = 611 · רגיל|פנימית' 'K3 a unit inside a unit: each gets only its own claim and its own heading'

# --- L. rows other writers already wrote for the same post
# other <id> <address> <statement> <terms> <number> <status> <privacy> [engine_detail]   in the shapes such rows have in the live store
other() { local d=null; [ -z "${8:-}" ] || d="\$j\$$8\$j\$::jsonb"
  Q -c "insert into public.research_objects (id, kind, statement, terms, value, source, source_ref, contributor, status, privacy_scope, engine_verified, engine_detail) values ('$1', 'relation', '$3', '$4', $5, 'posts', '$2', 'חוקר צ', '$6', '$7', true, $d)"; }
by() { local m=$1 v=$2 o="" x; shift 2; for x in "$@"; do o="$o${o:+, }{\"phrase\": \"$x\", \"result\": $v}"; done; echo "{\"engine\": \"fn_method_value\", \"method\": \"$m\", \"results\": [$o], \"claimed_value\": $v, \"verification_state\": \"match\"}"; }
oid() { echo "10000000-0000-4000-8000-00000000$1"; }
stack() { printf '<div data-sod-update-stack data-reading-timeline="newest-first">\n%s</div>\n' "$1"; }
mark() { Q -c "select concat_ws('|', source_ref, status, privacy_scope, coalesce(meta #>> '{ext,post_unit,unit_id}', 'no mark'), coalesce(meta #>> '{ext,post_unit,basis}', '-'), coalesce(meta #>> '{ext,post_unit,closed,reason}', '-')) from public.research_objects where id = '$1'"; }
own() { Q -c "select coalesce(string_agg(concat_ws('|', source_ref, statement, status, privacy_scope), ' ; ' order by source_ref, value), 'none') from public.research_objects where split_part(source_ref, '#', 1) = 'posts:$1' and meta #>> '{ext,post_unit,intake}' = 'post_unit_intake_v1' and meta #> '{ext,post_unit,adopted}' is null and meta #> '{ext,post_unit,closed}' is null"; }
said() { intake "$1" | python3 -I -c 'import json, sys
print(" ".join(":".join([u["unit_id"], str(g["value"]), g["result"]] + ([g["reason"], "+".join(x[-4:] for x in g["rows"])] if "reason" in g else [])) for u in json.load(sys.stdin)["units"] for g in u["groups"]))'; }
again() { local a; a=$(state); save "$1" "$2"; intake "$1" >/dev/null; if [ "$(state)" = "$a" ]; then echo 'later saves write nothing'; else echo 'A LATER SAVE WROTE'; fi; }
asked() { Q -c "select coalesce(string_agg(concat_ws('|', extracted, reason, kind, status, hits, case when decided_by = '$AD' then 'by the administrator' end), ' ; ' order by extracted), 'nothing asked') from public.word_review_queue where source = 'posts:$1' and kind = 'post_unit_decision'"; }
answer() { # answer <post> <unit> <number> <same|separate> [row] [code]: without a code it previews and then applies with the code of the preview
  local a="$1, '$2', $3, '$4', ${5:+'$5'}" c; [ -n "${5:-}" ] || a="$1, '$2', $3, '$4', null"
  c=${6:-$(Q -c "$ADMIN select public.admin_post_unit_decide_v1($a)" | g code | tr -d '"')}; Q -c "$ADMIN select public.admin_post_unit_decide_v1($a, '$c')"; }
native() { newpost "$1"; Q -c "update public.posts set source = 'sod1820' where id = $1"; }
CASES=""   # the rows of the reader's test (reader-rows.json), each as it is at that moment: case <name> <row id> <post>
case_row() { CASES="$CASES$(Q -c "select jsonb_build_object('case', '$1', 'row', to_jsonb(r), 'post', (select to_jsonb(p) from public.posts p where p.id = $3)) from public.research_objects r where r.id = '$2'")"$'\n'; }

native 5130; L1_HTML=$(stack "$(unit l-unit 'כותרת' 2026-12-29 'חסד תורה|רגיל|683' 'תרפג|רגיל|683')"); L1=$(oid 5130)
other "$L1" 'posts:5130#update:2026-12-29:כותרת' 'תרפג = חסד תורה = 683' '{תרפג,"חסד תורה"}' 683 approved public "$(by רגיל 683 תרפג 'חסד תורה')"
words() { Q -c "select md5((to_jsonb(r) - 'meta')::text) from public.research_objects r where id = '$1'"; }
W0=$(words "$L1"); save 5130 "$L1_HTML"
is "$(rows 5130) $(mark "$L1") $([ "$(words "$L1")" = "$W0" ] && echo 'as it was') $(Q -c "select concat_ws('|', meta #>> '{ext,post_unit,unit_ref}', meta #>> '{ext,post_unit,row_ref}', meta #>> '{ext,post_unit,own_visibility}') from public.research_objects r where id = '$L1'") $(said 5130) $(again 5130 "$L1_HTML") $(asked 5130)" \
   '1 posts:5130#update:2026-12-29:כותרת|approved|public|l-unit|segment_and_claims|- as it was posts:5130#l-unit|posts:5130#update:2026-12-29:כותרת|true l-unit:683:same later saves write nothing nothing asked' \
   'L1 a row under the dated name of the same segment, with the same expressions, method and number: adopted; its address and all it says stay, the unit id is written beside it, no second row, and later saves write nothing'
case_row l1 "$L1" 5130; save 5130 '<p>היחידה הוסרה</p>'; L2=$(mark "$L1"); case_row removed "$L1" 5130; save 5130 "$L1_HTML"
is "$L2 / $(mark "$L1") / $(rows 5130)" 'posts:5130#update:2026-12-29:כותרת|approved|public|l-unit|segment_and_claims|unit_removed / posts:5130#update:2026-12-29:כותרת|approved|public|l-unit|segment_and_claims|- / 1' \
   'L2 an adopted row that was already public keeps its own publication: the unit removed only marks it closed, the unit returned clears the mark'
newpost 5131; L3_HTML=$(unit l-private 'ט״ו כסלו "התש״פ"' 2026-12-13 'חסד|רגיל|72' 'אמת|רגיל|441' 'אם|רגיל|41' 'אלי|רגיל|41')
other "$(oid 5131)" 'posts:5131#l-private' 'חסד = 72 (רגיל)' '{חסד}' 72 candidate private '{"engine": "fn_method_value", "method": "רגיל", "result": 72}'
other "$(oid 5231)" 'posts:5131#update:2026-12-13:טו-כסלו-התשפ' 'אמת = 441' '{441,אמת}' 441 candidate private '{"verified_terms": [{"value": 441, "method": "ragil", "phrase": "אמת"}]}'
other "$(oid 5331)" 'posts:5131#l-private-title#batch2' '«אם» = «אלי» = 41 · רגיל' '{אם,אלי}' 41 candidate private
other "$(oid 5431)" 'posts:5131' 'אמת = 441' '{אמת}' 441 candidate private   # a doubtful row beside the proven one
save 5131 "$L3_HTML"
is "$(rows 5131) $(said 5131) $(mark "$(oid 5131)") $(mark "$(oid 5231)") $(mark "$(oid 5331)") $(mark "$(oid 5431)") $(again 5131 "$L3_HTML")" \
   '4 l-private:72:same l-private:441:same l-private:41:same posts:5131#l-private|candidate|private|l-private|segment_and_claims|- posts:5131#update:2026-12-13:טו-כסלו-התשפ|candidate|private|l-private|segment_and_claims|- posts:5131#l-private-title#batch2|candidate|private|l-private|segment_and_claims|- posts:5131|candidate|private|no mark|-|- later saves write nothing' \
   'L3 the other names of the same segment (the unit id, its title id, the dated name without quotation marks) and the other ways a row states its method (one for the row, a list, the claim identity of its statement): adopted, what was private stays private, and a doubtful row beside a proven one is left alone'

native 5132; L4_HTML=$(stack "$(unit two-second 'שני' 2026-12-29 'צמח|רגיל|138' 'חלק|רגיל|138')$(unit two-first 'ראשון' 2026-12-28 'צמח|רגיל|138' 'חלק|רגיל|138')")
other "$(oid 5132)" 'posts:5132#update:2026-12-28:ראשון' 'צמח = חלק = 138' '{צמח,חלק}' 138 approved public "$(by רגיל 138 צמח חלק)"
save 5132 "$L4_HTML"
is "$(rows 5132) $(mark "$(oid 5132)") / $(own 5132) / $(said 5132) $(again 5132 "$L4_HTML") $(asked 5132)" \
   '2 posts:5132#update:2026-12-28:ראשון|approved|public|two-first|segment_and_claims|- / posts:5132#two-second|«צמח» = «חלק» = 138 · רגיל|candidate|private / two-second:138:same two-first:138:same later saves write nothing nothing asked' \
   'L4 two segments of one post say the same: the row of the first segment belongs to the first unit only, and the second unit gets its own private candidate'
TWO=$(Q -c "select id from public.research_objects where source_ref = 'posts:5132#two-second'"); publish "$(ids "${TWO:-$(oid 5232)}" "$(oid 5132)")" true >/dev/null
case_row first "$(oid 5132)" 5132; case_row second "${TWO:-$(oid 5232)}" 5132

newpost 5133; L5_HTML=$(unit l-method 'שיטה אחרת' 2026-12-29 'גז|רגיל|10' 'דו|רגיל|10')
other "$(oid 5133)" 'posts:5133#l-method' 'גז = דו = 10 (אטבח)' '{גז,דו}' 10 approved public "$(by אטבח 10 גז דו)"
save 5133 "$L5_HTML"
is "$(rows 5133) $(mark "$(oid 5133)") / $(own 5133) / $(again 5133 "$L5_HTML") $(asked 5133)" \
   '2 posts:5133#l-method|approved|public|no mark|-|- / posts:5133#l-method|«גז» = «דו» = 10 · רגיל|candidate|private / later saves write nothing nothing asked' \
   'L5 the same expressions and number at the same address, by another method: another finding; the row is not touched and the unit gets its own private candidate'

# rows about which it cannot be told: each waits for an answer, and until then nothing is taken and nothing is added
P683="$(by רגיל 683 תרפג 'חסד תורה')"
native 5134; L6_HTML=$(stack "$(unit q-unit 'שאלה' 2026-12-29 'תרפג|רגיל|683' 'חסד תורה|רגיל|683')")
other "$(oid 5134)" 'posts:5134' 'תרפג = חסד תורה = 683' '{683,תרפג,"חסד תורה"}' 683 candidate public_candidate "$P683"
newpost 5135; L7_HTML=$L6_HTML
other "$(oid 5135)" 'posts:5135#family:683' 'תרפג = חסד תורה = 683' '{תרפג,"חסד תורה"}' 683 approved public "$P683"
newpost 5136
other "$(oid 5136)" 'posts:5136#q-unit' 'תרפג = חסד תורה = 683' '{תרפג,"חסד תורה"}' 683 approved public '{"engine": "fn_ragil"}'
newpost 5137
other "$(oid 5137)" 'posts:5137#q-unit' 'תרפג = חסד תורה = 683' '{תרפג,"חסד תורה"}' 683 approved public "$P683"
other "$(oid 5237)" 'posts:5137#update:2026-12-29:שאלה' 'חסד תורה = תרפג = 683' '{תרפג,"חסד תורה"}' 683 approved public "$P683"
newpost 5129
other "$(oid 5129)" 'posts:5129#q-unit' 'תרפג = חסד תורה = 683' '{תרפג,"חסד תורה"}' 683 approved public "$(by רגיל 683 תרפג 'חסד תורה' 'מילה שלישית')"
L6=""; for p in 5134 5135 5136 5129 5137; do W0="$W0 $(words "$(oid $p)")"; save $p "$L6_HTML"; L6="$L6$(rows $p) $(said $p) own:$(own $p) $(mark "$(oid $p)") $(asked $p) $(again $p "$L6_HTML") / "; done
is "$L6" \
   '1 q-unit:683:needs_decision:no_segment:5134 own:none posts:5134|candidate|public_candidate|no mark|-|- posts:5134#q-unit = 683|no_segment|post_unit_decision|pending|1 later saves write nothing / 1 q-unit:683:needs_decision:segment_unknown:5135 own:none posts:5135#family:683|approved|public|no mark|-|- posts:5135#q-unit = 683|segment_unknown|post_unit_decision|pending|1 later saves write nothing / 1 q-unit:683:needs_decision:claims_unclear:5136 own:none posts:5136#q-unit|approved|public|no mark|-|- posts:5136#q-unit = 683|claims_unclear|post_unit_decision|pending|1 later saves write nothing / 1 q-unit:683:needs_decision:claims_unclear:5129 own:none posts:5129#q-unit|approved|public|no mark|-|- posts:5129#q-unit = 683|claims_unclear|post_unit_decision|pending|1 later saves write nothing / 2 q-unit:683:needs_decision:several_rows:5137+5237 own:none posts:5137#q-unit|approved|public|no mark|-|- posts:5137#q-unit = 683|several_rows|post_unit_decision|pending|1 later saves write nothing / ' \
   'L6 no fragment, a fragment of no unit, no stated method, a list that speaks of other words than the terms, two rows that fit: nothing is adopted, no second row is made, the case is one line in the review queue with its reason and rows, and later saves add nothing'
S0=$(state)
is "$(sqlstate "$MEMBER select public.admin_post_unit_decide_v1(5134, 'q-unit', 683, 'separate')")/$(sqlstate "set role anon; select public.admin_post_unit_decide_v1(5134, 'q-unit', 683, 'separate')") $(answer 5134 q-unit 683 same "$(oid 5135)" x | g error) $(answer 5134 q-unit 683 same '' x | g error) $(answer 5134 q-unit 683 maybe '' x | g error) $(answer 5134 q-unit 684 separate '' x | g error) $(answer 5130 l-unit 683 separate '' x | g error) $(answer 5134 q-unit 683 separate '' x | g error) $(publish "$(ids "$(oid 5134)")" false | g done refused) $([ "$(state)" = "$S0" ] && echo 'nothing changed')" \
   '42501/42501 "row_not_in_the_case" "same_with_a_row_or_separate_without" "same_with_a_row_or_separate_without" "no_decision_waits" "no_decision_waits" "selection_changed_since_preview" 0 {"not_a_post_unit": 1} nothing changed' \
   'L7 the answer is refused to a member and a visitor, for a row of another case, without a row, for an unknown answer, where nothing waits and with a wrong code; a waiting row cannot be approved as a unit; nothing changes'
A1=$(Q -c "$ADMIN select public.admin_post_unit_decide_v1(5134, 'q-unit', 683, 'same', '$(oid 5134)')"); L8="$(echo "$A1" | g applied answer result rows.0.source_ref receipt) $([ "$(state)" = "$S0" ] && echo 'nothing changed')"
W0=$(words "$(oid 5134)"); A1=$(answer 5134 q-unit 683 same "$(oid 5134)")
is "$L8 / $(echo "$A1" | g applied result) $(rows 5134) $(mark "$(oid 5134)") $([ "$(words "$(oid 5134)")" = "$W0" ] && echo 'as it was') $(said 5134) $(again 5134 "$L6_HTML") $(asked 5134)" \
   'false "same" "adopted" "posts:5134" null nothing changed / true "adopted" 1 posts:5134|candidate|public_candidate|q-unit|administrator_decision|- as it was q-unit:683:same later saves write nothing posts:5134#q-unit = 683|no_segment|post_unit_decision|merged|1|by the administrator' \
   'L8 "the same finding": the preview changes nothing; then the row gets the unit mark, keeps its address, its words and who sees it, is not published by the answer, and later saves follow it'
A2=$(answer 5135 q-unit 683 separate)
is "$(echo "$A2" | g applied result) $(rows 5135) $(mark "$(oid 5135)") / $(own 5135) / $(said 5135) $(again 5135 "$L7_HTML") $(asked 5135)" \
   'true "created" 2 posts:5135#family:683|approved|public|no mark|-|- / posts:5135#q-unit|«תרפג» = «חסד תורה» = 683 · רגיל|candidate|private / q-unit:683:same later saves write nothing posts:5135#q-unit = 683|segment_unknown|post_unit_decision|rejected|1|by the administrator' \
   'L9 "a separate finding": the row is not touched and the unit gets its own private candidate, which is not published by the answer'
is "$(Q -c "select string_agg(concat_ws('|', decision_type, status, decided_by = '$AD', created_at is not null, candidate #>> '{args,unit_ref}', candidate #>> '{args,value}', candidate #>> '{args,answer}', candidate #>> '{args,fingerprint}' = md5('חסד תורה|רגיל|683' || E'\n' || 'תרפג|רגיל|683'), candidate #>> '{args,rows,0}', jsonb_array_length(candidate->'findings'), jsonb_array_length(candidate->'created')), ' ; ' order by candidate #>> '{args,unit_ref}') from public.decision_ledger where subject_ref = 'post_unit_decision'")" \
   "material_bulk|executed|t|t|posts:5134#q-unit|683|same|t|$(oid 5134)|1|0 ; material_bulk|executed|t|t|posts:5135#q-unit|683|separate|t|$(oid 5135)|0|1" \
   'L10 the receipt remembers who answered, when, the unit, the claims by their fingerprint, the rows and the answer, in the format of the desk; a preview leaves no receipt'
Q -c "delete from public.research_objects where source_ref = 'posts:5135#q-unit'"; save 5135 "$L7_HTML"; L11="$(own 5135) $(asked 5135)"
save 5134 '<p>היחידה הוסרה</p>'; L11="$L11 / $(mark "$(oid 5134)")"; save 5134 "$(unit q-unit 'שאלה' 2026-12-29 'תרפג|רגיל|683')"; L11="$L11 $(mark "$(oid 5134)")"; save 5134 "$L6_HTML"
is "$L11 / $(mark "$(oid 5134)") $(asked 5134) $(rows 5134)" \
   'posts:5135#q-unit|«תרפג» = «חסד תורה» = 683 · רגיל|candidate|private posts:5135#q-unit = 683|segment_unknown|post_unit_decision|rejected|1|by the administrator / posts:5134|candidate|public_candidate|q-unit|administrator_decision|unit_removed posts:5134|candidate|public_candidate|q-unit|administrator_decision|unit_removed / posts:5134|candidate|public_candidate|q-unit|administrator_decision|- posts:5134#q-unit = 683|no_segment|post_unit_decision|merged|1|by the administrator 2' \
   'L11 an answer is remembered: a unit whose own row is gone gets it again without a question, and a unit removed, changed and returned finds the row the administrator named'
U1=$(desk undo "$(ids "$(oid 5135)")" "{\"receipt\":\"$(echo "$A2" | g receipt | tr -d '"')\"}" | g applied refused); Q -c "delete from public.research_objects where source_ref = 'posts:5135#q-unit'"; save 5135 "$L7_HTML"
A3=$(answer 5136 q-unit 683 same "$(oid 5136)" | g receipt | tr -d '"'); L12="$(mark "$(oid 5136)")"; U2=$(desk undo "$(ids "$(oid 5136)")" "{\"receipt\":\"$A3\"}" | g applied done refused); L12="$L12 $(mark "$(oid 5136)")"; save 5136 "$L6_HTML"
A4=$(answer 5135 q-unit 683 separate | g receipt | tr -d '"'); L12="$L12 $(own 5135)"; U3=$(desk undo "$(ids "$(oid 5135)")" "{\"receipt\":\"$A4\"}" | g applied done refused); save 5135 "$L7_HTML"
is "$L12 / $U1 / $U2 / $U3 / $(own 5135) $(said 5135) $(asked 5135) / $(said 5136) $(asked 5136)" \
   'posts:5136#q-unit|approved|public|q-unit|administrator_decision|- posts:5136#q-unit|approved|public|no mark|-|- posts:5135#q-unit|«תרפג» = «חסד תורה» = 683 · רגיל|candidate|private / true {"changed_later": 1} / true 1 {} / true 1 {} / none q-unit:683:needs_decision:segment_unknown:5135 posts:5135#q-unit = 683|segment_unknown|post_unit_decision|pending|3 / q-unit:683:needs_decision:claims_unclear:5136 posts:5136#q-unit = 683|claims_unclear|post_unit_decision|pending|2' \
   'L12 the existing desk undoes an answer: the mark, or the untouched candidate it created, goes, and the case waits again'
A5=$(answer 5137 q-unit 683 same "$(oid 5237)" | g result); L13="$A5 $(mark "$(oid 5137)") $(mark "$(oid 5237)") $(rows 5137)"
P5=$(publish "$(ids "$(oid 5237)")" true | g done items.0.tree)
is "$L13 / $P5 $(mark "$(oid 5237)")" \
   '"adopted" posts:5137#q-unit|approved|public|no mark|-|- posts:5137#update:2026-12-29:שאלה|approved|public|q-unit|administrator_decision|- 2 / 1 "placed" posts:5137#update:2026-12-29:שאלה|canonical|public|q-unit|administrator_decision|-' \
   'L13 of two rows that fit, the one the administrator names is the finding and the other is left alone; placing it is the separate act of approval, as for every unit'
newpost 5138; other "$(oid 5138)" 'posts:5138#q-unit' '«תרפג» = «חסד תורה» = 683 · רגיל' '{תרפג,"חסד תורה"}' 683 approved public "$(by אטבח 683 תרפג 'חסד תורה')"; save 5138 "$L6_HTML"
is "$(rows 5138) $(said 5138) $(answer 5138 q-unit 683 separate '' "$(Q -c "$ADMIN select public.admin_post_unit_decide_v1(5138, 'q-unit', 683, 'same', '$(oid 5138)')" | g code)" | g error) $(Q -c "$ADMIN select public.admin_post_unit_decide_v1(5138, 'q-unit', 683, 'separate')" | g error) $(answer 5138 q-unit 683 same "$(oid 5138)" | g result) $(said 5138) $(again 5138 "$L6_HTML")" \
   '1 q-unit:683:needs_decision:address_taken:5138 "selection_changed_since_preview" "address_taken" "adopted" q-unit:683:same later saves write nothing' \
   'L14 a row with the unit address and the very same words that states another method: the identity law holds one row there, so nothing is added; "separate" is refused with the reason, "the same" is possible'
Q -c "update public.research_objects set source_ref = 'posts:5131#elsewhere' where id = '$(oid 5131)'; update public.research_objects set terms = '{אם}', statement = 'אם = 41', engine_detail = '{\"method\": \"רגיל\", \"result\": 41}' where id = '$(oid 5331)'"; save 5131 "$L3_HTML"
is "$(said 5131) $(mark "$(oid 5131)") $(mark "$(oid 5331)") $(own 5131) $(again 5131 "$L3_HTML")" \
   'l-private:72:needs_decision:segment_unknown:5131 l-private:441:same l-private:41:same posts:5131#elsewhere|candidate|private|no mark|-|- posts:5131#l-private-title#batch2|candidate|private|no mark|-|- posts:5131#l-private|«אם» = «אלי» = 41 · רגיל|candidate|private later saves write nothing' \
   'L15 a row its own writer later moved to another place or changed to say something else loses the mark of the unit and is weighed again'
newpost 5139; save 5139 "$(unit q-unit 'שאלה' 2026-12-29 'צמח|רגיל|138' 'חלק|רגיל|138')"; other "$(oid 5139)" 'posts:5139' 'צמח = מנחם = 138' '{צמח,מנחם}' 138 candidate private "$(by רגיל 138 צמח מנחם)"
save 5139 "$(unit q-unit 'שאלה' 2026-12-29 'צמח|רגיל|138' 'מנחם|רגיל|138')"
is "$(rows 5139) $(said 5139) $(own 5139) $(Q -c "select concat_ws('|', statement, meta #>> '{ext,post_unit,closed,reason}') from public.research_objects where source_ref = 'posts:5139#q-unit'")" \
   '2 q-unit:138:needs_decision:no_segment:5139 none «צמח» = «חלק» = 138 · רגיל|claim_changed' \
   'L16 a candidate of the unit is not turned into a second row either: while the new words wait for an answer it is only closed'
native 5140; Q -c "update public.posts set tags = '{טיוטה}' where id = 5140"; other "$(oid 5140)" 'posts:5140#update:2026-12-29:כותרת' 'תרפג = חסד תורה = 683' '{תרפג,"חסד תורה"}' 683 approved public "$P683"
L17_HTML=$(stack "$(unit l-unit 'כותרת' 2026-12-29 'חסד תורה|רגיל|683' 'תרפג|רגיל|683')"); save 5140 "$L17_HTML"; L17="$(rows 5140) $(mark "$(oid 5140)") $(asked 5140) $(Q -c "$ADMIN select public.admin_post_unit_decide_v1(5140, 'l-unit', 683, 'separate')" | g error)"
Q -c "update public.posts set tags = '{}' where id = 5140"; L17="$L17 / $(mark "$(oid 5140)")"; Q -c "update public.posts set tags = '{טיוטה}' where id = 5140"; case_row private "$(oid 5140)" 5140
is "$L17 / $(mark "$(oid 5140)") $(Q -c "select count(*) from public.fn_research_open_findings_v1() where source_ref like 'posts:5140#%'")" \
   '1 posts:5140#update:2026-12-29:כותרת|approved|public|no mark|-|- nothing asked "no_decision_waits" / posts:5140#update:2026-12-29:כותרת|approved|public|l-unit|segment_and_claims|- / posts:5140#update:2026-12-29:כותרת|approved|public|l-unit|segment_and_claims|post_unpublished 0' \
   'L17 a post that is not public: nothing is adopted, asked or answered; once public the row is adopted, and when the post leaves the public again the mark is closed and the reader of open findings does not return the row'
# the same post gives the same answer, whatever was saved before it. T_MOVED: the heading and the date of l-unit went to moved-unit; T_TWICE: both have them
T683=('תרפג|רגיל|683' 'חסד תורה|רגיל|683')
T_FIRST=$(stack "$(unit l-unit 'כותרת' 2026-12-29 "${T683[@]}")$(unit moved-unit 'לפני כן' 2026-12-27 "${T683[@]}")")
T_MOVED=$(stack "$(unit moved-unit 'כותרת' 2026-12-29 "${T683[@]}")$(unit l-unit 'שם אחר' 2026-12-28 "${T683[@]}")")
T_TWICE=$(stack "$(unit moved-unit 'כותרת' 2026-12-29 "${T683[@]}")$(unit l-unit 'כותרת' 2026-12-29 "${T683[@]}")")
T_GONE=$(stack "$(unit moved-unit 'כותרת' 2026-12-29 "${T683[@]}")")
dated() { native "$1"; other "$(oid "$1")" "posts:$1#update:2026-12-29:כותרת" 'תרפג = חסד תורה = 683' '{תרפג,"חסד תורה"}' 683 "$2" "$3" "$P683"; }
rel() { sed "s/$1/POST/g"; }   # what is said of one post, without its number, so that two posts can be compared
story() { echo "$(mark "$(oid "$1")") / $(own "$1") / $(said "$1")" | rel "$1"; }
dated 5180 approved public; save 5180 "$T_FIRST"; L19=$(story 5180); W0=$(words "$(oid 5180)"); save 5180 "$T_MOVED"; dated 5181 approved public; save 5181 "$T_MOVED"
is "$L19 // $(story 5180) // $([ "$(story 5180)" = "$(story 5181)" ] && echo 'as in a first reading') $([ "$(words "$(oid 5180)")" = "$W0" ] && echo 'as it was') $(again 5180 "$T_MOVED") $(asked 5180)" \
   'posts:POST#update:2026-12-29:כותרת|approved|public|l-unit|segment_and_claims|- / posts:POST#moved-unit|«תרפג» = «חסד תורה» = 683 · רגיל|candidate|private / l-unit:683:same moved-unit:683:same // posts:POST#update:2026-12-29:כותרת|approved|public|moved-unit|segment_and_claims|- / posts:POST#l-unit|«תרפג» = «חסד תורה» = 683 · רגיל|candidate|private / moved-unit:683:same l-unit:683:same // as in a first reading as it was later saves write nothing nothing asked' \
   'L19 an adopted row is weighed again on every save: when the heading and the date it names move to another unit, it is that unit'"'"'s, exactly as in a first reading of the same post; its address and its words stay'
case_row moved "$(oid 5180)" 5180; case_row moved_first "$(oid 5181)" 5181
save 5180 "$T_TWICE"; L20=$(story 5180); dated 5182 approved public; save 5182 "$T_TWICE"; case_row twice "$(oid 5180)" 5180
is "$L20 // $([ "$L20" = "$(story 5182)" ] && echo 'as in a first reading') $(again 5180 "$T_TWICE") $(asked 5180)" \
   'posts:POST#update:2026-12-29:כותרת|approved|public|no mark|-|- / none / moved-unit:683:needs_decision:segment_unknown:POST l-unit:683:needs_decision:segment_unknown:POST // as in a first reading later saves write nothing posts:5180#l-unit = 683|segment_unknown|post_unit_decision|pending|1 ; posts:5180#moved-unit = 683|segment_unknown|post_unit_decision|pending|1' \
   'L20 two units with the same heading and date: a row that one of them had already is no longer its row, and the case waits for an answer, exactly as in a first reading'
answer 5180 l-unit 683 same "$(oid 5180)" >/dev/null; L21=$(story 5180); save 5180 "$T_MOVED"; L21="$L21 // $(story 5180)"; save 5180 "$T_GONE"; L21="$L21 // $(story 5180)"; save 5180 "$T_TWICE"; L21="$L21 // $(story 5180)"
is "$L21" \
   'posts:POST#update:2026-12-29:כותרת|approved|public|l-unit|administrator_decision|- / posts:POST#moved-unit|«תרפג» = «חסד תורה» = 683 · רגיל|candidate|private / moved-unit:683:same l-unit:683:same // posts:POST#update:2026-12-29:כותרת|approved|public|l-unit|administrator_decision|- / posts:POST#moved-unit|«תרפג» = «חסד תורה» = 683 · רגיל|candidate|private / moved-unit:683:same l-unit:683:same // posts:POST#update:2026-12-29:כותרת|approved|public|moved-unit|segment_and_claims|- / none / moved-unit:683:same // posts:POST#update:2026-12-29:כותרת|approved|public|l-unit|administrator_decision|- / posts:POST#moved-unit|«תרפג» = «חסד תורה» = 683 · רגיל|candidate|private / moved-unit:683:same l-unit:683:same' \
   'L21 an answer names the unit by its id and wins wherever its heading goes; while that unit is not in the post the row is weighed as any other; when the unit is back with the same claims, so is the answer'
save 5180 "$(stack "$(unit renamed-unit 'כותרת' 2026-12-29 "${T683[@]}")$(unit moved-unit 'כותרת' 2026-12-29 "${T683[@]}")")"; L22=$(story 5180); save 5180 "$(stack "$(unit l-unit 'כותרת' 2026-12-29 'תרפג|רגיל|683')$(unit moved-unit 'כותרת' 2026-12-29 "${T683[@]}")")"
is "$L22 // $(story 5180)" \
   'posts:POST#update:2026-12-29:כותרת|approved|public|l-unit|administrator_decision|unit_removed / none / renamed-unit:683:needs_decision:segment_unknown:POST moved-unit:683:needs_decision:segment_unknown:POST // posts:POST#update:2026-12-29:כותרת|approved|public|l-unit|administrator_decision|unit_removed / posts:POST#l-unit|«תרפג» = 683 · רגיל|candidate|private / l-unit:683:same moved-unit:683:needs_decision:segment_unknown:POST' \
   'L22 the answered unit is there under another id, or says something else: the answer does not pass to another unit or to other claims, and the case waits again'

dated 5183 candidate private; save 5183 "$T_FIRST"; publish "$(ids "$(oid 5183)")" false >/dev/null; L23=$(mark "$(oid 5183)" | rel 5183)
for h in "$T_MOVED" "$T_TWICE" '<p>שתי היחידות הוסרו</p>' "$T_MOVED"; do save 5183 "$h"; L23="$L23 / $(mark "$(oid 5183)" | rel 5183) $(seen 5183)"; [ "$h" != "$T_TWICE" ] || L23="$L23 $(publish "$(ids "$(oid 5183)")" true | g refused) $(again 5183 "$h")"; done
is "$L23" \
   'posts:POST#update:2026-12-29:כותרת|approved|public|l-unit|segment_and_claims|- / posts:POST#update:2026-12-29:כותרת|approved|public|moved-unit|segment_and_claims|- 1 / posts:POST#update:2026-12-29:כותרת|approved|public|moved-unit|segment_and_claims|needs_decision 1 {"not_in_the_post": 1} later saves write nothing / posts:POST#update:2026-12-29:כותרת|approved|private|moved-unit|segment_and_claims|unit_removed 0 / posts:POST#update:2026-12-29:כותרת|approved|public|moved-unit|segment_and_claims|- 1' \
   'L23 a row that was published through its unit: it follows the heading to the other unit; while its place is in doubt it has no place and who sees it does not change; when the post stops saying it, it is closed, and it returns with it'

newpost 5184; save 5184 "$T_GONE"; O5=$(Q -c "select id from public.research_objects where source_ref = 'posts:5184#moved-unit'"); late() { other "$(oid "$1")" "posts:$1#update:2026-12-29:כותרת" 'תרפג = חסד תורה = 683' '{תרפג,"חסד תורה"}' 683 approved public "$P683"; save "$1" "$T_GONE"; }
late 5184; L24="$(story 5184) $(Q -c "select meta #>> '{ext,post_unit,closed,reason}' from public.research_objects where id = '$O5'")"; Q -c "update public.research_objects set source_ref = 'posts:5184#update:2026-12-01:כותרת' where id = '$(oid 5184)'"; save 5184 "$T_GONE"; L24="$L24 / $(said 5184) $(own 5184)"
A6=$(answer 5184 moved-unit 683 separate); L24="$L24 / $(echo "$A6" | g result) $(own 5184)"; U6=$(desk undo "$(ids "$(oid 5184)")" "{\"receipt\":\"$(echo "$A6" | g receipt | tr -d '"')\"}" | g applied done refused); save 5184 "$T_GONE"
newpost 5185; save 5185 "$T_GONE"; O6=$(Q -c "select id from public.research_objects where source_ref = 'posts:5185#moved-unit'"); publish "$(ids "$O6")" false >/dev/null; late 5185
is "$L24 / $U6 $(said 5184) $(rows 5184) // $(story 5185)" \
   'posts:POST#update:2026-12-29:כותרת|approved|public|moved-unit|segment_and_claims|- / none / moved-unit:683:same not_this_unit / moved-unit:683:needs_decision:segment_unknown:5184 none / "restored" posts:5184#moved-unit|«תרפג» = «חסד תורה» = 683 · רגיל|candidate|private / true 1 {} moved-unit:683:needs_decision:segment_unknown:5184 2 // posts:POST#update:2026-12-29:כותרת|approved|public|no mark|-|- / posts:POST#moved-unit|«תרפג» = «חסד תורה» = 683 · רגיל|approved|public / moved-unit:683:same' \
   'L24 a row recorded after the unit had its own candidate is weighed like any other and the untouched candidate is closed; undoing "separate" returns that candidate and does not delete it; a row of the unit the administrator approved stays the unit'"'"'s'

L25=$(Q <<'S'
begin;
create function pg_temp.u(p_id text, p_title text, p_head text, p_day text, p_words text[]) returns text language sql as $f$
  select format('<section id="%s" data-sod-unit="%s" aria-labelledby="%s"><h2 id="%s">%s</h2><time datetime="%s">x</time>', p_id, p_id, p_title, p_title, p_head, p_day)
    || (select string_agg(format('<p data-expression="%s" data-method="רגיל" data-result="683">x</p>', w), '') from unnest(p_words) w) || '</section>' $f$;
create temp table c as select row_number() over () as n, x as html from unnest(array[
  pg_temp.u('l', 'l-t', 'כותרת', '2026-12-29', '{תרפג,חסד תורה}') || pg_temp.u('m', 'm-t', 'אחרת', '2026-12-27', '{תרפג,חסד תורה}'),
  pg_temp.u('m', 'm-t', 'כותרת', '2026-12-29', '{תרפג,חסד תורה}') || pg_temp.u('l', 'l-t', 'חדשה', '2026-12-28', '{תרפג,חסד תורה}'),
  pg_temp.u('l', 'l-t', 'כותרת', '2026-12-29', '{תרפג,חסד תורה}') || pg_temp.u('m', 'm-t', 'כותרת', '2026-12-29', '{תרפג,חסד תורה}'),
  pg_temp.u('m', 'm-t', 'כותרת', '2026-12-29', '{תרפג,חסד תורה}'),
  pg_temp.u('l', 'l-t', 'חדשה', '2026-12-28', '{תרפג,חסד תורה}') || pg_temp.u('m', 'm-t', 'אחרת', '2026-12-27', '{תרפג,חסד תורה}'),
  pg_temp.u('l', 'l-t', 'כותרת', '2026-12-29', '{תרפג}') || pg_temp.u('m', 'm-t', 'אחרת', '2026-12-27', '{תרפג,חסד תורה}'),
  pg_temp.u('l', 'l-2', 'חדשה', '2026-12-28', '{תרפג,חסד תורה}') || pg_temp.u('m', 'l-t', 'אחרת', '2026-12-27', '{תרפג,חסד תורה}'),
  '<p>אין יחידה</p>']) x;
create temp table w as select row_number() over () as n, x.* from (values ('{#update:2026-12-29:כותרת}'::text[], 'approved', 'public'), ('{#update:2026-12-29:כותרת}', 'candidate', 'private'), ('{#l-t}', 'approved', 'public'),
  ('{#l}', 'approved', 'public'), ('{""}', 'approved', 'public'), ('{#update:2026-12-29:כותרת,#l-t}', 'approved', 'public')) x(refs, status, privacy);
create function pg_temp.reading(p_id bigint, p_w bigint, p_saves bigint[]) returns text language plpgsql as $f$
declare v bigint; v_w record; r jsonb;
begin
  select * into v_w from w where n = p_w;
  insert into public.posts (id, title, slug, date, tags, source) values (p_id, 'x', 'x-' || p_id, now() - interval '1 day', '{}', 'wp');
  insert into public.research_objects (kind, statement, terms, value, source, source_ref, status, privacy_scope, engine_verified, engine_detail, created_at)
    select 'relation', 'תרפג = חסד תורה = 683', '{תרפג,חסד תורה}', 683, 'posts', 'posts:' || p_id || x, v_w.status, v_w.privacy, true, '{"method": "רגיל"}', now() + o * interval '1 second' from unnest(v_w.refs) with ordinality q(x, o);
  foreach v in array p_saves loop update public.posts set content = (select html from c where n = v) where id = p_id; end loop;
  r := public.post_unit_intake_v1(p_id);
  return replace((select string_agg(concat_ws(':', u->>'unit_id', g->>'value', g->>'result', g->>'reason', jsonb_array_length(g->'rows'), (select o.source_ref || o.privacy_scope from public.research_objects o where o.id = (g->>'id')::uuid)), ' ')
                    from jsonb_array_elements(r->'units') u, jsonb_array_elements(u->'groups') g)
    || ' | ' || (select string_agg(concat_ws(':', o.source_ref, o.status, o.privacy_scope, case when o.meta #> '{ext,post_unit,closed}' is null then (o.meta #>> '{ext,post_unit,unit_id}') || coalesce(o.meta #>> '{ext,post_unit,basis}', '') end), ' ' order by o.source_ref, o.statement)
                   from public.research_objects o where split_part(o.source_ref, '#', 1) = 'posts:' || p_id
                    and (o.meta #> '{ext,post_unit,closed}' is null or o.meta #> '{ext,post_unit,adopted}' is not null or o.meta #> '{ext,post_unit,intake}' is null)), p_id::text, 'P');
end $f$;
create temp table h as select w.n as w, a.n as a, b.n as b, pg_temp.reading(100000 + w.n * 1000 + a.n * 10 + b.n, w.n, array[a.n, b.n]) as got from w, c a, c b;
create temp table f as select w.n as w, b.n as b, pg_temp.reading(200000 + w.n * 1000 + b.n, w.n, array[b.n]) as want from w, c b where b.n < 8;
create temp table t as select h.*, f.want from h join f using (w, b) where a < 8;
select count(*) || ' histories, ' || count(*) filter (where got is distinct from want) || ' end otherwise than a first reading of the same post, ' || count(distinct (w, want)) || ' readings' from t;
rollback;
S
)
is "$L25" '294 histories, 0 end otherwise than a first reading of the same post, 29 readings' \
   'L25 every pair of seven posts, saved one after the other, over six sets of rows of other writers (their addresses, open or private, one or two): the last post alone decides which row belongs to which unit, what waits and who sees it'

# what one word is said to be by another method is never hidden by what is not said of the other word
part() { newpost "$1"; other "$(oid "$1")" "posts:$1$2" '«גז» = «דו» = 10 · רגיל' '{גז,דו}' 10 approved public "$3"; save "$1" "$(unit l-method 'שיטה' 2026-12-29 'גז|רגיל|10' 'דו|רגיל|10')"; story "$1"; }
w() { echo "{\"phrase\": \"$1\", \"result\": ${3:-10}${2:+, \"method\": \"$2\"}}"; }
L26=""; i=5186
for d in "{\"results\": [$(w גז אטבח), $(w דו רגיל)]}" "{\"results\": [$(w גז אטבח), $(w דו)]}" "{\"results\": [$(w דו), $(w גז אטבח)]}" "{\"results\": [$(w גז רגיל), $(w דו)]}" "{\"results\": [$(w גז), $(w דו)]}"; do L26="$L26$(part $i '#l-method' "$d")"$'\n'; i=$((i+1)); done
is "$L26$(part 5191 '#update:2026-12-29:שיטה' "{\"results\": [$(w גז אטבח), $(w דו)]}")" \
   "$(for x in 1 2 3; do echo 'posts:POST#l-method|approved|public|no mark|-|- / none / l-method:10:needs_decision:address_taken:POST'; done; for x in 1 2; do echo 'posts:POST#l-method|approved|public|l-method|segment_and_claims|- / none / l-method:10:same'; done)
posts:POST#update:2026-12-29:שיטה|approved|public|no mark|-|- / posts:POST#l-method|«גז» = «דו» = 10 · רגיל|candidate|private / l-method:10:same" \
   'L26 a row whose sentence is the unit'"'"'s, with one word by another method: never adopted, whether the method of the other word is written or missing and in whichever order; where nothing contradicts it, a missing method is still read from the sentence'
L27=""; i=5192
for d in "{\"verified\": [$(w גז אטבח)]}" "{\"checks\": {\"first\": $(w גז אטבח)}}" "{\"facts\": [{\"phrases\": [\"גז\", \"דו\"], \"method\": \"אטבח\", \"value\": 10}]}" "{\"results\": [$(w גז רגיל 11), $(w דו)]}" "{\"results\": [$(w גז 'שיטה עלומה'), $(w דו)]}" \
         '{"facts": {"גז": {"method": "אטבח", "value": 10}, "דו": {"value": 10}}}' '{"גז": {"אטבח": 10}, "דו": {"רגיל": 10}}' '{"by_method": {"אטבח": {"גז": 10}, "רגיל": {"דו": 10}}}' '{"אטבח": 10}' '{"גז": 11, "דו": 10}' \
         "{\"method\": \"אטבח\", \"results\": [$(w גז רגיל), $(w דו רגיל)]}" "{\"claimed_method\": \"אטבח\", \"method\": \"רגיל\"}" "{\"engine\": \"fn_atbach\", \"results\": [$(w גז), $(w דו)]}"; do L27="$L27$(part $i '#l-method' "$d" | cut -d/ -f1,3 | cut -d'|' -f4-)"$'\n'; i=$((i+1)); done
newpost 5210; other "$(oid 5210)" 'posts:5210#l-method' 'גז = דו = 10 (באטב״ח)' '{גז,דו}' 10 approved public "$(by רגיל 10 גז דו)"; save 5210 "$(unit l-method 'שיטה' 2026-12-29 'גז|רגיל|10' 'דו|רגיל|10')"
newpost 5211; other "$(oid 5211)" 'posts:5211#l-method' 'גז = דו = 11' '{גז,דו}' 10 approved public "$(by רגיל 10 גז דו)"; save 5211 "$(unit l-method 'שיטה' 2026-12-29 'גז|רגיל|10' 'דו|רגיל|10')"
newpost 5212; other "$(oid 5212)" 'posts:5212#l-method' 'הביטוי גז שווה לדו: שניהם 10 בגימטריה רגילה (שני ביטויים, 29.12.2026)' '{גז,דו}' 10 approved public "{\"method\": \"ragil\", \"results\": [$(w גז רגיל), $(w דו רגיל), $(w גז אטבח 99), $(w תורה רגיל 611)], \"engine\": \"fn_ragil\"}"; save 5212 "$(unit l-method 'שיטה' 2026-12-29 'גז|רגיל|10' 'דו|רגיל|10')"
newpost 5213; other "$(oid 5213)" 'posts:5213#l-method' 'שני הביטויים שווים 10' '{גז,דו}' 10 approved public '{"checked": {"גז": {"רגיל": 10, "אטבח": 99}, "דו": {"method": "ragil", "value": 10}}}'; save 5213 "$(unit l-method 'שיטה' 2026-12-29 'גז|רגיל|10' 'דו|רגיל|10')"
is "$L27$(said 5210) $(said 5211)"$'\n'"$(story 5212)"$'\n'"$(story 5213)" \
   "$(for x in address_taken address_taken address_taken claims_unclear claims_unclear address_taken address_taken address_taken claims_unclear claims_unclear claims_unclear claims_unclear claims_unclear; do echo "no mark|-|- / l-method:10:needs_decision:$x:POST"; done)
l-method:10:needs_decision:claims_unclear:5210 l-method:10:needs_decision:claims_unclear:5211
posts:POST#l-method|approved|public|l-method|segment_and_claims|- / none / l-method:10:same
posts:POST#l-method|approved|public|l-method|segment_and_claims|- / none / l-method:10:same" \
   'L27 the other places a row can contradict itself: another list or object of its details, one method for several words, a word or a method written as a key, another number, an unknown method, the method of the whole row, the engine, the method or the number in its sentence: each waits and none is adopted; a row that only says more elsewhere, or says the same with its words as keys, is still adopted'

publish "$(ids "$(oid 5134)")" false >/dev/null; case_row decided "$(oid 5134)" 5134
# The World reader's test (reader-unit-locator.test.mjs) runs on exactly these rows. POST_UNITS_WRITE_ROWS=1 writes the file anew.
ROWS=$(echo -n "$CASES" | python3 -I -c '
import json, sys
def still(o):   # what differs from run to run: times, and the ids the database gave
    if isinstance(o, dict): return {k: still(v) for k, v in o.items() if k not in ("verified_at", "at", "decision", "published_at", "approved_at", "canonicalized_at", "attached_at", "private_reason", "owner_person_id", "modified")}
    return [still(v) for v in o] if isinstance(o, list) else o
out = {}
for line in sys.stdin:
    c = json.loads(line); r = still(c["row"]); p = still(c["post"])
    r["created_at"] = "2026-12-30T10:00:00+00:00"; p["date"] = "2026-12-29T10:00:00+00:00"
    if not r["id"].startswith("10000000-"): r["id"] = "10000000-0000-4000-8000-000000005232"
    out[c["case"]] = {"row": r, "post": p}
print(json.dumps(out, ensure_ascii=False, sort_keys=True, indent=1))')
[ -z "${POST_UNITS_WRITE_ROWS:-}" ] || echo "$ROWS" > "$HERE/reader-rows.json"
if [ "$ROWS" = "$(cat "$HERE/reader-rows.json" 2>/dev/null)" ]; then ok 'L18 reader-rows.json, on which the test of the World reader runs, is exactly the rows and posts of L1, L2, L4, L8, L17, L19 and L20'
else no 'L18 reader-rows.json, on which the test of the World reader runs, is exactly the rows and posts of L1, L2, L4, L8, L17, L19 and L20' "$(diff <(echo "$ROWS") "$HERE/reader-rows.json" 2>&1 | head -12)"; fi

# --- M. credit
m() { newpost "$1" "${2:-}" "${3:-}"; save "$1" "$(unit "m-$1" 'קרדיט' - 'חסד|רגיל|72')"; }
m 5141 author "'חוקר צ'"; m 5142 authors "'{contributor:hoker-sh}'"; m 5143 author "'שם משותף'"; m 5144 author "'חוקר פרטי'"; m 5145 author "'חוקר נעול'"; m 5146; m 5147 authors "'{חוקר צ,חוקר ש}'"; m 5148 author "'מערכת האתר'"
is "$(Q -c "select string_agg(substr(source_ref, 7, 4) || ':' || coalesce(contributor, 'nobody'), ' ' order by source_ref) from public.research_objects where source_ref ~ '^posts:514[0-9]#m-'")" \
   '5141:חוקר צ 5142:חוקר ש 5143:nobody 5144:nobody 5145:nobody 5146:nobody 5147:nobody 5148:nobody' \
   'M1 one public researcher named by the post: that name. A shared name, a private or locked researcher, no writer, two writers, a system label: nobody'

# The standing approval of one researcher (trg_00_zvi_standing_approve_research_object) covers his own messages and contributions, never a post.
# Who he is comes from the loaded trigger function itself at run time; the stand-in row gets an invented name.
ZV=$(Q -c "select (regexp_match(pg_get_functiondef('public.fn_zvi_standing_approve_research_object()'::regprocedure), 'contributor_id = ''([0-9a-f-]{36})'''))[1]")
Q -c "insert into public.contributors (id, slug, display_name) values ('$ZV', 'hoker-standing', 'חוקר ק'); insert into public.channel_updates (id, contributor_id, text) values ('30000000-0000-0000-0000-000000000001', '$ZV', 'הודעה'); insert into public.research_objects (kind, statement, source, source_ref) values ('observation', 'שורת בקרה', 'channel_updates', 'channel_updates:30000000-0000-0000-0000-000000000001')"
m 5149 author "'חוקר ק'"
is "$(Q -c "select status || '|' || coalesce(meta #>> '{governance,standing_approval}', '-') from public.research_objects where source_ref = 'channel_updates:30000000-0000-0000-0000-000000000001'") / $(Q -c "select concat_ws('|', status, privacy_scope, contributor, coalesce(meta #>> '{governance,standing_approval}', '-'), meta #>> '{governance,published}') from public.research_objects where source_ref = 'posts:5149#m-5149'")" \
   'approved|true / candidate|private|חוקר ק|-|false' \
   'M2 the researcher whose own messages are approved on arrival (the control row is) writes a post: its unit is still a private candidate, credited to him, never approved'

# --- N. markup that is refused, and a failing intake
N_HTML=$(cat <<'H'
<section id="n-a" data-sod-unit="n-b"><p data-expression="חסד" data-method="רגיל" data-result="72">חסד</p></section>
<section id="n-twice" data-sod-unit="n-twice"><p data-expression="חסד" data-method="רגיל" data-result="72">חסד</p></section><p id="n-twice">שוב אותו מזהה</p>
<section id="n-hidden" data-sod-unit="n-hidden" hidden><p data-expression="חסד" data-method="רגיל" data-result="72">חסד</p></section>
<section data-sod-unit="n-aria" aria-hidden="true" id="n-aria"><p data-expression="חסד" data-method="רגיל" data-result="72">חסד</p></section>
<section id="n bad" data-sod-unit="n bad"><p data-expression="חסד" data-method="רגיל" data-result="72">חסד</p></section>
<section id="n-good" data-sod-unit="n-good" title="a > b, id='n-a'"><p data-expression="חסד" data-method="רגיל" data-result="72">חסד</p></section>
<section id="n-open" data-sod-unit="n-open"><p data-expression="תורה" data-method="רגיל" data-result="611">תורה</p>
H
)
WANT='n-b:id_mismatch n-twice:id_not_unique n-hidden:hidden n-aria:hidden n bad:id_invalid n-good:ok n-open:not_closed'
newpost 5150; save 5150 "$N_HTML"
is "$(Q -c "select string_agg(unit_id || ':' || coalesce(problem, 'ok'), ' ') from public.fn_post_units_v1(\$html\$$N_HTML\$html\$)") / $(intake 5150 | Q -c "select string_agg((u->>'unit_id') || ':' || coalesce(u->>'problem', 'ok'), ' ' order by o) from jsonb_array_elements((select public.post_unit_intake_v1(5150))->'units') with ordinality x(u, o)") / $(rows 5150) $(Q -c "select string_agg(meta #>> '{ext,post_unit,unit_id}', ',') from public.research_objects where split_part(source_ref, '#', 1) = 'posts:5150'")" \
   "$WANT / $WANT / 1 n-good" 'N1 an id that differs, an id written twice, a hidden unit, an invalid id and a section that never closes: no row, and the problem is in the report'
N5_HTML=$(cat <<'H'
<SECTION ID='cap-u' DATA-SOD-UNIT='cap-u'><H3 class="x">כותרת &quot;א&quot;  &amp;amp;
<b>ב</b></H3><TIME DATETIME='2026-12-30'>x</TIME><P DATA-RESULT='72' DATA-EXPRESSION='חסד'>z</P><a data-expression="ח&quot;ן &amp; ח&#39;" data-method="" data-result=" 58 ">y</a></SECTION>
H
)
is "$(Q -c "select concat_ws('|', u.unit_id, coalesce(u.problem, 'ok'), u.label, u.added_on, (select string_agg(concat_ws(':', c.ord, c.expression, coalesce(c.method, 'no method'), c.result_text), ';') from public.fn_post_unit_claims_v1(u.body) c)) from public.fn_post_units_v1(\$html\$$N5_HTML\$html\$) u")" \
   'cap-u|ok|כותרת "א" &amp; ב|2026-12-30|1:חסד:no method:72;2:ח"ן & ח'"'"':no method: 58 ' \
   'N5 tag and attribute names in capital letters, single quotes, any attribute order and the basic entities are read as a browser reads them'
N7_HTML="$(unit a7 'שם שמור' - 'חסד|רגיל|72')$(unit Same-id 'אות גדולה' - 'חסד|רגיל|72')$(unit same-id 'אות קטנה' - 'חסד|רגיל|72')$(unit a7b 'שם רגיל' - 'חסד|רגיל|72')"
newpost 5153; save 5153 "$N7_HTML"
is "$(intake 5153 | g units.0.problem units.1.problem units.2.problem units.3.groups.0.result) $(own 5153)" '"id_reserved" "id_not_unique" "id_not_unique" "same" posts:5153#a7b|«חסד» = 72 · רגיל|candidate|private' \
   'N7 an id the identity law would drop from the address (a7), and two ids that differ only in capital letters, would give two units one address: refused and reported'
Q <<'S'
begin;
alter function public.gematria_method_resolve_v1(text, bigint, text) rename to gematria_method_resolve_v1_kept;
create function public.gematria_method_resolve_v1(p_phrase text, p_value bigint, p_stated text default null) returns jsonb language plpgsql as $f$ begin raise exception 'the engine is down (test)'; end $f$;
commit;
S
S0=$(state)
N2=$(QE -c "update public.posts set title = 'נשמר בזמן תקלה', content = content || \$html\$$(unit n-later 'נוספה בזמן תקלה' - 'תורה|רגיל|611')\$html\$ where id = 5150 returning title")
Q -c "begin; drop function public.gematria_method_resolve_v1(text, bigint, text); alter function public.gematria_method_resolve_v1_kept(text, bigint, text) rename to gematria_method_resolve_v1; commit"
is "$(echo "$N2" | grep -c 'WARNING:  post_unit_intake_v1 did not complete for post 5150: the engine is down (test)') $(echo "$N2" | grep -c '^נשמר בזמן תקלה$') $(Q -c "select title || '|' || (position('n-later' in content) > 0) from public.posts where id = 5150") $([ "$(state)" = "$S0" ] && echo 'findings untouched')" \
   '1 1 נשמר בזמן תקלה|true findings untouched' 'N2 the engine raises inside the intake: the post is saved all the same, with a warning, and no finding is touched'
Q -c "update public.posts set content = content where id = 5150"
is "$(rows 5150) $(Q -c "select string_agg(meta #>> '{ext,post_unit,unit_id}', ',' order by created_at) from public.research_objects where split_part(source_ref, '#', 1) = 'posts:5150'")" '2 n-good,n-later' 'N3 the next save, with the engine back, catches up'
N4=$(QE <<'S'
begin;
create or replace function public.post_unit_intake_v1(p_post_id bigint) returns jsonb language plpgsql as $f$ begin raise exception 'the intake was called'; end $f$;
insert into public.posts (id, title, content, slug, date, source) values (5151, 'בלי יחידה', '<p>פוסט בלי יחידה</p>', 'post-5151', now(), 'wp');
update public.posts set content = '<p>עדיין בלי יחידה</p>', tags = '{}' where id = 5151;
delete from public.posts where id = 5151;
update public.posts set content = content where id = 5150;
rollback;
S
)
is "$(echo "$N4" | grep -c 'did not complete for post 5151') $(echo "$N4" | grep -c 'did not complete for post 5150: the intake was called')" '0 1' \
   'N4 a post with no unit and no row is not read at all (insert, update, delete); a post with a unit is'

# A save that runs into the statement timeout while the intake works (the engine is made slow for this one save)
Q -c "insert into public.posts (id, title, content, slug, date, tags, source) values (5152, 'לפני', '<p>עדיין בלי יחידה</p>', 'post-5152', now() - interval '1 day', '{}', 'wp')"
Q <<'S'
begin;
alter function public.gematria_method_resolve_v1(text, bigint, text) rename to gematria_method_resolve_v1_kept;
create function public.gematria_method_resolve_v1(p_phrase text, p_value bigint, p_stated text default null) returns jsonb language plpgsql as $f$ begin perform pg_sleep(0.6); return public.gematria_method_resolve_v1_kept(p_phrase, p_value, p_stated); end $f$;
commit;
S
N6_HTML="$(unit t-first 'נכתבת לפני העצירה' - 'חסד|רגיל|72')$(unit t-second 'נעצרת באמצע' - 'תורה|רגיל|611' 'צמח|רגיל|138' 'מנחם|רגיל|138')"
N6=$(QE <<S
set statement_timeout = '1500ms';
update public.posts set title = 'נשמר למרות העצירה', content = \$html\$$N6_HTML\$html\$ where id = 5152 returning title;
S
)
Q -c "begin; drop function public.gematria_method_resolve_v1(text, bigint, text); alter function public.gematria_method_resolve_v1_kept(text, bigint, text) rename to gematria_method_resolve_v1; commit"
N6="$(echo "$N6" | grep -c 'WARNING:  post_unit_intake_v1 did not complete for post 5152: canceling statement due to statement timeout') $(echo "$N6" | grep -c '^נשמר למרות העצירה$') $(Q -c "select title || '|' || (position('t-second' in content) > 0) from public.posts where id = 5152") rows=$(rows 5152) queue=$(Q -c "select count(*) from public.word_review_queue where flags #>> '{post_unit,post_id}' = '5152'")"
Q -c "update public.posts set content = content where id = 5152"
is "$N6 / $(Q -c "select string_agg((meta #>> '{ext,post_unit,unit_id}') || ':' || value, ' ' order by value) from public.research_objects where split_part(source_ref, '#', 1) = 'posts:5152'")" \
   '1 1 נשמר למרות העצירה|true rows=0 queue=0 / t-first:72 t-second:138 t-second:611' \
   'N6 the statement timeout fires while the intake works: the post is saved with a warning, nothing half-written stays, and the next save catches up'

# --- O. the administrator's own decision wins
desk close "$RIDS" >/dev/null; S0=$(state); save 5107 "$E_HTML"; O1=$(intake 5107 | g units.0.groups.0.result)
is "$(row "$RID") $(seen 5107) $O1 $([ "$(state)" = "$S0" ] && echo 'nothing written')" 'canonical|private|true|-|-|placed 0 "same" nothing written' \
   'O1 the administrator closed the published row: a later save of the unchanged post does not reopen it and writes nothing'
Q -c "update public.posts set home_hidden = true where id = 5111"; O2="$(row "$SID")"
desk withhold "$(ids "$SID")" '{"reason":"personal"}' >/dev/null; Q -c "update public.posts set home_hidden = false where id = 5111"; O2="$O2 / $(row "$SID") $(intake 5111 | g units.0.groups.0.result)"
desk release "$(ids "$SID")" >/dev/null; save 5111 "$STACK"; Q -c "update public.posts set home_hidden = true where id = 5111; update public.posts set home_hidden = false where id = 5111"
is "$O2 / $(row "$SID") $(seen 5111)" 'canonical|private|false|post_unpublished|-|placed / canonical|private|false|-|personal|placed "same" / canonical|private|false|-|-|placed 0' \
   'O2 a row withheld while its post was away is not restored when the post returns, nor after the administrator releases it: it waits for the administrator'

# --- P. the receipt is undone by the existing desk
newpost 5160; save 5160 "$(unit p-unit 'יחידה לביטול' - 'צמח|רגיל|138' 'חלק|רגיל|138')"
PID=$(Q -c "select id from public.research_objects where source_ref = 'posts:5160#p-unit'"); R5=$(publish "$(ids "$PID")" true); REC=$(echo "$R5" | g receipt | tr -d '"')
P1="$(row "$PID") $(Q -c "select concat_ws('|', decision_type, status, subject_ref, candidate->>'action', candidate->'findings' = jsonb_build_array('$PID'), candidate ?& array['args', 'at', 'ids', 'messages', 'created', 'done', 'refused']) from public.decision_ledger where id = '$REC'")"
P2=$(desk undo "$(ids "$PID")" "{\"receipt\":\"$REC\"}" | g applied done refused)
is "$P1 / $P2 $(row "$PID") $(seen 5160) $(Q -c "select status || '|' || human_reason from public.decision_ledger where id = '$REC'")" \
   'canonical|public|true|-|-|placed material_bulk|executed|post_unit_publish|post_unit_publish|t|t / true 1 {} candidate|private|false|-|-|no place 0 rejected|undone' \
   'P1 the publication leaves one receipt in the format of the desk, and admin_material_bulk_v1 undo returns the row: a private candidate with no place'

# --- R, again: the file over existing rows. Q: the rollback
S0=$(state); Q -f "$SQL" >/dev/null || true
is "$(objects) $([ "$(state)" = "$S0" ] && echo 'no row changed')" '8 functions, 2 triggers no row changed' 'R3 a third apply, over the rows of every scenario, changes no row and adds no object'
Q -f "$HERE/01-intake.rollback.sql" >/dev/null || true
Q -c "update public.posts set content = \$html\$$(unit "$U" 'אחרי ההסרה' - 'תרפג|רגיל|683')\$html\$, tags = '{טיוטה}' where id = 5107; insert into public.posts (id, title, content, slug, date, source) values (5170, 'אחרי ההסרה', \$html\$$(unit q-unit 'אחרי ההסרה' - 'חסד|רגיל|72')\$html\$, 'post-5170', now(), 'wp'); delete from public.posts where id = 5160"
is "$(objects) $([ "$(state)" = "$S0" ] && echo 'rows remain as they were') $(Q -c "select count(*) from public.posts where id in (5107, 5170) and content like '%אחרי ההסרה%'") $(rows 5170)" \
   '0 functions, 0 triggers rows remain as they were 2 0' 'Q1 the rollback removes the eight functions and the two triggers; posts are saved and deleted as before; every row remains'
Q -c "do \$\$ begin execute replace(pg_get_functiondef('public.fn_research_open_findings_v1()'::regprocedure), '''gpt-draft'', ''web''', '''gpt-draft'', ''web'', ''later'''); end \$\$"
S1=$(QE -f "$SQL" || true)
is "$(echo "$S1" | grep -c 'the public-post rule of fn_research_open_findings_v1 changed') $(objects)" '1 0 functions, 0 triggers' \
   'S1 when the reader changes its rule of a public post, the file refuses to apply instead of keeping an old copy of the rule'

[ "$n" = "$EXPECTED" ] || { echo "not ok $((n+1)) - $n checks ran, $EXPECTED were expected: a scenario did not run"; exit 1; }
[ "$bad" = 0 ] || { echo "FAILED: $bad of $n checks"; exit 1; }
echo "ALL CHECKS PASSED ($n)"
