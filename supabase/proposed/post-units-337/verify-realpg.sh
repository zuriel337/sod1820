#!/usr/bin/env bash
# post-units-337: 01-intake.sql and its rollback on a throwaway local PostgreSQL. No shared database, no address, no credentials: the cluster is
# created here, listens on a private socket only and is removed at the end. Every row is invented.
# Real here: every function of the live system the package calls or is read by, loaded from the repository files that hold them (README.md lists each).
# Each scenario prints "ok <n> - <name>" or "not ok <n> - <name>". Any failure, or a check that did not run, ends with a non-zero exit.
set -euo pipefail
HERE=$(cd "$(dirname "$0")" && pwd); ROOT=$(cd "$HERE/../../.." && pwd)
PG=${PG_BIN:-$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -1)}
[ -x "$PG/initdb" ] || { echo "PostgreSQL server binaries not found: set PG_BIN"; exit 2; }
PORT=${POST_UNITS_PG_PORT:-54415}; EXPECTED=62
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
OURS="('fn_post_units_v1','fn_post_unit_claims_v1','fn_post_is_public_v1','post_unit_intake_v1','trg_post_unit_intake_v1','admin_post_unit_publish_v1')"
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
if Q -f "$HERE/01-intake.sql" >/dev/null && Q -f "$HERE/01-intake.sql" >/dev/null; then ok 'R1 01-intake.sql applies, and a second apply right after it succeeds'; else no 'R1 01-intake.sql applies, and a second apply right after it succeeds'; fi
is "$(objects)" '6 functions, 2 triggers' 'R2 after two applies there are six functions and two triggers, each once'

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
   'anon:0 authenticated:1 t 42501/42501' 'C2 a visitor may run none of the six functions and a member only the approval; neither can run the intake, the service role can'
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

# --- L. a row another writer already wrote for the same post
newpost 5130
Q -c "insert into public.research_objects (kind, statement, terms, value, source, source_ref, contributor, status, privacy_scope, engine_verified) values ('relation', 'תרפג = חסד תורה = 683', '{תרפג,\"חסד תורה\"}', 683, 'posts', 'posts:5130#update:2026-12-29:כותרת', 'חוקר צ', 'approved', 'public', true)"
save 5130 "$(unit l-unit 'כותרת' 2026-12-29 'חסד תורה|רגיל|683' 'תרפג|רגיל|683')"; S0=$(state); L=$(intake 5130); save 5130 "$(unit l-unit 'כותרת' 2026-12-29 'חסד תורה|רגיל|683' 'תרפג|רגיל|683')"
is "$(rows 5130) $(Q -c "select concat_ws('|', statement, source_ref, contributor, status, privacy_scope, meta #>> '{ext,post_unit,unit_id}', meta #>> '{ext,post_unit,adopted}') from public.research_objects where split_part(source_ref, '#', 1) = 'posts:5130'") $(echo "$L" | g units.0.groups.0.result) $([ "$(state)" = "$S0" ] && echo unchanged)" \
   '1 תרפג = חסד תורה = 683|posts:5130#update:2026-12-29:כותרת|חוקר צ|approved|public|l-unit|true "same" unchanged' \
   'L1 the same number and the same terms under another fragment: that row is adopted as it is, no second row, and later saves write nothing'
LS() { Q -c "select concat_ws('|', status, privacy_scope, coalesce(meta #>> '{ext,post_unit,closed,reason}', 'said'), meta #>> '{ext,post_unit,own_visibility}') from public.research_objects where source_ref = '$1'"; }
save 5130 '<p>היחידה הוסרה</p>'; L_GONE=$(LS 'posts:5130#update:2026-12-29:כותרת'); save 5130 "$(unit l-unit 'כותרת' 2026-12-29 'חסד תורה|רגיל|683' 'תרפג|רגיל|683')"
is "$L_GONE / $(LS 'posts:5130#update:2026-12-29:כותרת') / $(rows 5130)" 'approved|public|unit_removed|true / approved|public|said|true / 1' \
   'L2 an adopted row that was already public keeps its own publication: the unit removed only marks it, the unit returned clears the mark'
newpost 5131
Q -c "insert into public.research_objects (kind, statement, terms, value, source, source_ref, contributor, status, privacy_scope, engine_verified) values ('fact', 'חסד = 72', '{חסד}', 72, 'posts', 'posts:5131#older', 'חוקר צ', 'candidate', 'private', true)"
save 5131 "$(unit l-private 'כותרת' - 'חסד|רגיל|72')"
is "$(rows 5131) $(LS 'posts:5131#older')" '1 candidate|private|said|false' 'L3 an adopted row that was private stays private and follows the unit like any other'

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
S0=$(state); Q -f "$HERE/01-intake.sql" >/dev/null || true
is "$(objects) $([ "$(state)" = "$S0" ] && echo 'no row changed')" '6 functions, 2 triggers no row changed' 'R3 a third apply, over the rows of every scenario, changes no row and adds no object'
Q -f "$HERE/01-intake.rollback.sql" >/dev/null || true
Q -c "update public.posts set content = \$html\$$(unit "$U" 'אחרי ההסרה' - 'תרפג|רגיל|683')\$html\$, tags = '{טיוטה}' where id = 5107; insert into public.posts (id, title, content, slug, date, source) values (5170, 'אחרי ההסרה', \$html\$$(unit q-unit 'אחרי ההסרה' - 'חסד|רגיל|72')\$html\$, 'post-5170', now(), 'wp'); delete from public.posts where id = 5160"
is "$(objects) $([ "$(state)" = "$S0" ] && echo 'rows remain as they were') $(Q -c "select count(*) from public.posts where id in (5107, 5170) and content like '%אחרי ההסרה%'") $(rows 5170)" \
   '0 functions, 0 triggers rows remain as they were 2 0' 'Q1 the rollback removes the six functions and the two triggers; posts are saved and deleted as before; every row remains'
Q -c "do \$\$ begin execute replace(pg_get_functiondef('public.fn_research_open_findings_v1()'::regprocedure), '''gpt-draft'', ''web''', '''gpt-draft'', ''web'', ''later'''); end \$\$"
S1=$(QE -f "$HERE/01-intake.sql" || true)
is "$(echo "$S1" | grep -c 'the public-post rule of fn_research_open_findings_v1 changed') $(objects)" '1 0 functions, 0 triggers' \
   'S1 when the reader changes its rule of a public post, the file refuses to apply instead of keeping an old copy of the rule'

[ "$n" = "$EXPECTED" ] || { echo "not ok $((n+1)) - $n checks ran, $EXPECTED were expected: a scenario did not run"; exit 1; }
[ "$bad" = 0 ] || { echo "FAILED: $bad of $n checks"; exit 1; }
echo "ALL CHECKS PASSED ($n)"
