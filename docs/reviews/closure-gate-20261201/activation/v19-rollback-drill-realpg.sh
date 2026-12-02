#!/usr/bin/env bash
# 337 (2.12.2026): isolated drill of the ROLLBACK PATH of inter_agent_coordination_law v19 against the REAL rule guard.
# NOT production: a throwaway local PostgreSQL carrying the live guard (function md5 90b5917b1412be02f66d1f805241018c, read from production
# 2.12.2026, identical to the repository's fixture + CL-16 file). Nothing here touches Supabase.
# Seed only: the stand-in v17/v18 rows are inserted with the guard disabled (they stand for history that already exists in production,
# exactly as test/contract-v14-realpg.sh does). The guard is re-enabled and ASSERTED enabled before every step that follows;
# the apply of v19 and every rollback attempt run with the guard on, and the drill never disables, drops or replaces it.
set -euo pipefail
ROOT=$(cd "$(dirname "$0")/../../../.." && pwd)
HERE=$(cd "$(dirname "$0")" && pwd)
PG_BIN=${PG_BIN:-/usr/lib/postgresql/16/bin}
TMP=$(mktemp -d); chmod 755 "$TMP"
RUN=(); if [ "$(id -u)" = 0 ]; then RUN=(su "${PG_USER:-postgres}" -s /bin/bash -c); fi
as() { if [ ${#RUN[@]} -gt 0 ]; then "${RUN[@]}" "$1"; else bash -c "$1"; fi; }
chown "${PG_USER:-postgres}" "$TMP" 2>/dev/null || true
as "$PG_BIN/initdb -D $TMP/data -A trust -U postgres >/dev/null"
as "$PG_BIN/pg_ctl -D $TMP/data -o '-k $TMP -p 54398 -c listen_addresses=' -l $TMP/log -w start >/dev/null"
trap 'as "$PG_BIN/pg_ctl -D $TMP/data -m immediate stop >/dev/null" || true; rm -rf "$TMP"' EXIT
PSQL=("$PG_BIN/psql" -h "$TMP" -p 54398 -U postgres -d postgres -v ON_ERROR_STOP=1)
Q() { "${PSQL[@]}" -qtAX "$@"; }
F() { "${PSQL[@]}" -qX -f "$1" >/dev/null; }
pass=0
check() { if [ "$1" = "$2" ]; then pass=$((pass+1)); echo "PASS $3"; else echo "FAIL $3 (got '$1', want '$2')"; exit 1; fi; }
# a statement the guard must refuse: prints the guard's own message
refused() { if Q -c "$1" >/dev/null 2>"$TMP/err.txt"; then echo "FAIL $2 (was not refused)"; exit 1; fi; pass=$((pass+1)); echo "PASS $2"; echo "     guard: $(grep -m1 -o 'ERROR:.*' "$TMP/err.txt" | cut -c1-220)"; }
# the same, for a file (a file may carry comments, so it is run as a file)
refused_file() { if "${PSQL[@]}" -qX -f "$1" >/dev/null 2>"$TMP/err.txt"; then echo "FAIL $2 (was not refused)"; exit 1; fi; pass=$((pass+1)); echo "PASS $2"; echo "     guard: $(grep -m1 -o 'ERROR:.*' "$TMP/err.txt" | cut -c1-220)"; }
guard_on() { check "$(Q -c "select string_agg(tgenabled::text, ',' order by tgname) from pg_trigger where tgrelid='public.nodes'::regclass and not tgisinternal")" 'O,O' "the guard is enabled (both triggers) $1"; }

Q <<'SQL'
create table public.nodes (id uuid primary key default gen_random_uuid(), type text not null, label text not null, description text,
  metadata jsonb default '{}'::jsonb, is_active boolean default true, created_at timestamptz default now(), rule_id text, rule_version integer default 1,
  depends_on text[], supersedes_version integer, weight smallint default 1, hebrew_date text, axis_theme text, gallery_id uuid, identity_key text);
create unique index nodes_identity_rule_uidx on public.nodes (rule_id, rule_version) where type='rule' and rule_id is not null;
create unique index nodes_one_active_rule_per_id_uidx on public.nodes (rule_id) where type='rule' and is_active and rule_id is not null;
create table public.work_log (id uuid primary key, topic text, what_we_did text);
create table public.project_codex (id serial primary key, slug text unique);
SQL
F "$ROOT/tests/sql/fixtures/g1_rule_guard_live_base_20261112/fn_and_trigger.sql"
F "$ROOT/supabase/proposed/20261112200000_g1_rule_guard_cl16.sql"
check "$(Q -c "select md5(pg_get_functiondef('public.fn_rule_compaction_integrity_guard_v1()'::regprocedure))")" 90b5917b1412be02f66d1f805241018c 'the isolated database carries the live guard (same md5 as production 2.12.2026)'

# SEED ONLY (guard disabled for the seed alone): v17 retired, v18 active, with the REAL v18 routing metadata (resolution RESOLVED, no human_gate)
Q <<'SQL'
alter table public.nodes disable trigger trg_rule_compaction_integrity_guard_v1;
insert into public.nodes(type,label,description,metadata,is_active,rule_id,rule_version,depends_on,supersedes_version,weight) values
 ('rule','IAC v17','STAND-IN V17 BODY',
  '{"compaction_v1":{"gate":"G2_CANONICAL_COMPACTION_ACTIVE_TREE_FREEZE_V1","owner_family":"agent_governance","classified_at":"2026-09-15","classification":"OWNER","canonical_owner":"inter_agent_coordination_law"},"owner_routing":{"domain":"agent_governance","version":1,"confidence":"high","resolution":"RESOLVED","canonical_owner":"inter_agent_coordination_law"},"g3_disposition_v1":{"gate":"G3_IMPLEMENTATION_COMPACTION_ARCHIVE_PASS","reason":"canonical owner survives into G3 unless explicitly superseded through owner gate","classified_at":"2026-09-15","classification":"KEEP_CANONICAL_OWNER","normal_startup":true,"no_automatic_runtime_inheritance":true}}'::jsonb,
  false,'inter_agent_coordination_law',17,'{live_state_resolution_law}',16,1),
 ('rule','IAC v18','STAND-IN V18 BODY',
  '{"compaction_v1":{"gate":"G2_CANONICAL_COMPACTION_ACTIVE_TREE_FREEZE_V1","owner_family":"agent_governance","classified_at":"2026-09-15","classification":"OWNER","canonical_owner":"inter_agent_coordination_law"},"owner_routing":{"domain":"agent_governance","version":1,"confidence":"high","resolution":"RESOLVED","canonical_owner":"inter_agent_coordination_law"},"g3_disposition_v1":{"gate":"G3_IMPLEMENTATION_COMPACTION_ARCHIVE_PASS","reason":"canonical owner survives into G3 unless explicitly superseded through owner gate","classified_at":"2026-09-15","classification":"KEEP_CANONICAL_OWNER","normal_startup":true,"no_automatic_runtime_inheritance":true},"v18_2029_production_explicit_release":{"human_gate":"ZURIEL 2026-11-10","explicit_approval_per_merge_and_deploy":true}}'::jsonb,
  true,'inter_agent_coordination_law',18,'{live_state_resolution_law}',17,1),
 ('rule','Deploy on request','STAND-IN DEPLOY ON REQUEST V4',
  '{"owner_routing":{"canonical_owner":"deploy_on_request","resolution":"RESOLVED"},"g3_disposition_v1":{"classification":"KEEP_CANONICAL_OWNER"},"compaction_v1":{"canonical_owner":"deploy_on_request"}}'::jsonb,
  true,'deploy_on_request',4,null,null,1);
alter table public.nodes enable trigger trg_rule_compaction_integrity_guard_v1;
SQL
guard_on 'after the seed'
V18=$(Q -c "select md5(description) from public.nodes where rule_id='inter_agent_coordination_law' and rule_version=18")
DOR=$(Q -c "select md5(string_agg(concat_ws('|',id,is_active,md5(description),md5(metadata::text)),';' order by id)) from public.nodes where rule_id='deploy_on_request'")
# the exact approved file, with ONLY the md5 pin of the v18 body replaced by the stand-in's (as the v14 drill does)
sed "s/0ce1688c34a59353b42c2e1b53322c78/$V18/g" "$HERE/v19-apply-PROPOSAL.sql" > "$TMP/v19.sql"
check "$(grep -c 0ce1688c34a59353b42c2e1b53322c78 "$HERE/v19-apply-PROPOSAL.sql")" 1 'the committed file pins the live v18 description md5'
check "$(sha256sum "$HERE/v19-apply-PROPOSAL.sql" | cut -c1-64)" 868860527f45ee7102675994930a0031ec4ff914706dfaf89cc28b9193c4f279 'the file under test is the approved file (sha256)'

# ---- APPLY v19 (committed), guard on
F "$TMP/v19.sql"
guard_on 'after the v19 apply'
check "$(Q -c "select string_agg(rule_version::text||':'||is_active::text, ',' order by rule_version) from public.nodes where rule_id='inter_agent_coordination_law'")" '17:false,18:false,19:true' 'v19 applied: v19 active, v18 retired and kept'
check "$(Q -c "select metadata ? 'rule_guard' from public.nodes where rule_id='inter_agent_coordination_law' and rule_version=19")" f 'v19 carries no rule_guard (the fix)'
check "$(Q -c "select metadata ? 'rule_guard' from public.nodes where rule_id='inter_agent_coordination_law' and rule_version=18")" t 'the guard stamped the retirement of v18 itself'
check "$(Q -c "select md5(string_agg(concat_ws('|',id,is_active,md5(description),md5(metadata::text)),';' order by id)) from public.nodes where rule_id='deploy_on_request'")" "$DOR" 'deploy_on_request v4 untouched by the apply'
refused_file "$TMP/v19.sql" 'a second apply is refused'

# ---- ROLLBACK ATTEMPT 1: plain reactivation of v18 (retire v19, reactivate v18), two transactions or one
refused "begin; update public.nodes set is_active=false where rule_id='inter_agent_coordination_law' and rule_version=19; update public.nodes set is_active=true where rule_id='inter_agent_coordination_law' and rule_version=18; commit;" 'REACTIVATING v18 in place is refused (a revival needs owner_routing.resolution + human_gate)'
# ---- 2: a verdict but no approval reference
refused "begin; update public.nodes set is_active=false where rule_id='inter_agent_coordination_law' and rule_version=19; update public.nodes set is_active=true, metadata=jsonb_set(metadata,'{owner_routing,resolution}','\"SUPERSEDE_EXISTING\"') where rule_id='inter_agent_coordination_law' and rule_version=18; commit;" 'a revival with a verdict but no human_gate is refused'
# ---- 3: an approval reference that does not resolve to a work_log row naming the rule
refused "begin; update public.nodes set is_active=false where rule_id='inter_agent_coordination_law' and rule_version=19; update public.nodes set is_active=true, metadata=jsonb_set(jsonb_set(metadata,'{owner_routing,resolution}','\"SUPERSEDE_EXISTING\"'),'{owner_routing,human_gate}','\"work_log:11111111-1111-1111-1111-111111111111\"') where rule_id='inter_agent_coordination_law' and rule_version=18; commit;" 'a revival whose human_gate does not resolve to a work_log row naming the rule is refused'
check "$(Q -c "select string_agg(rule_version::text||':'||is_active::text, ',' order by rule_version) from public.nodes where rule_id='inter_agent_coordination_law'")" '17:false,18:false,19:true' 'every refused attempt left the state untouched (v19 still active)'
# ---- 4: the only way a revival is accepted: a verdict AND a resolvable approval row. Run inside a transaction that is rolled back; it REWRITES v18 metadata, so it is NOT the recommended path
Q -c "insert into public.work_log(id,topic,what_we_did) values ('22222222-2222-2222-2222-222222222222','inter_agent_coordination_law revival approval (drill row)','drill')" >/dev/null
R=$(Q <<'SQL'
begin;
update public.nodes set is_active=false where rule_id='inter_agent_coordination_law' and rule_version=19;
update public.nodes set is_active=true, metadata=jsonb_set(jsonb_set(metadata,'{owner_routing,resolution}','"SUPERSEDE_EXISTING"'),'{owner_routing,human_gate}','"work_log:22222222-2222-2222-2222-222222222222"') where rule_id='inter_agent_coordination_law' and rule_version=18;
select (select rule_version from public.nodes where rule_id='inter_agent_coordination_law' and is_active)::text || '|' ||
       (select metadata#>>'{owner_routing,resolution}' from public.nodes where rule_id='inter_agent_coordination_law' and rule_version=18);
rollback;
SQL
)
check "$(echo "$R" | tail -1)" '18|SUPERSEDE_EXISTING' 'a revival WITH verdict + resolvable approval row is accepted (v18 active again) but rewrites the retired row metadata: not recommended; rolled back here'
check "$(Q -c "select string_agg(rule_version::text||':'||is_active::text, ',' order by rule_version) from public.nodes where rule_id='inter_agent_coordination_law'")" '17:false,18:false,19:true' 'the accepted-revival experiment was rolled back (v19 active)'
check "$(Q -c "select (metadata#>>'{owner_routing,resolution}')||'|'||coalesce(metadata#>>'{owner_routing,human_gate}','none') from public.nodes where rule_id='inter_agent_coordination_law' and rule_version=18")" 'RESOLVED|none' 'v18 metadata is exactly as before the experiment'
# history cannot be deleted
refused "delete from public.nodes where rule_id='inter_agent_coordination_law' and rule_version=19" 'deleting v19 is refused (history is never erased)'

# ---- THE ROLLBACK PATH: a SUCCESSOR version v20 that carries the v18 body exactly; v19 is retired in the SAME transaction (a supersession, not a revival)
# the committed rollback file, with ONLY the md5 pin of the v18 body replaced by the stand-in's (as for the v19 apply)
sed "s/0ce1688c34a59353b42c2e1b53322c78/$V18/g" "$HERE/v19-rollback-successor-v20-PROPOSAL.sql" > "$TMP/v20.sql"
check "$(grep -c 0ce1688c34a59353b42c2e1b53322c78 "$HERE/v19-rollback-successor-v20-PROPOSAL.sql")" 2 'the committed rollback file pins the v18 description md5 (precondition and final check)'
# negative control: the same insert WITHOUT stripping rule_guard is what the original v19 draft did wrong
sed "s/(v19.metadata - 'rule_guard') ||/v19.metadata ||/" "$TMP/v20.sql" > "$TMP/v20-nostrip.sql"
refused_file "$TMP/v20-nostrip.sql" 'negative control: a successor that copies rule_guard is refused (so the strip is required)'
check "$(Q -c "select string_agg(rule_version::text||':'||is_active::text, ',' order by rule_version) from public.nodes where rule_id='inter_agent_coordination_law'")" '17:false,18:false,19:true' 'the failed attempt left the state untouched'
guard_on 'before the successor rollback'
F "$TMP/v20.sql"
guard_on 'after the successor rollback'
check "$(Q -c "select string_agg(rule_version::text||':'||is_active::text, ',' order by rule_version) from public.nodes where rule_id='inter_agent_coordination_law'")" '17:false,18:false,19:false,20:true' 'v20 active; v17, v18 and v19 remain as history (nothing deleted)'
check "$(Q -c "select count(*) from public.nodes where rule_id='inter_agent_coordination_law' and is_active")" 1 'exactly one active version'
check "$(Q -c "select md5(description) from public.nodes where rule_id='inter_agent_coordination_law' and rule_version=20")" "$V18" 'v20 body equals the v18 body exactly (md5)'
check "$(Q -c "select supersedes_version from public.nodes where rule_id='inter_agent_coordination_law' and rule_version=20")" 19 'v20 records that it supersedes v19'
check "$(Q -c "select metadata ? 'rule_guard' from public.nodes where rule_id='inter_agent_coordination_law' and rule_version=20")" f 'v20 carries no copied rule_guard'
check "$(Q -c "select metadata ? 'rule_guard' from public.nodes where rule_id='inter_agent_coordination_law' and rule_version=19")" t 'the guard stamped the retirement of v19 itself'
check "$(Q -c "select md5(string_agg(concat_ws('|',id,is_active,md5(description),md5(metadata::text)),';' order by id)) from public.nodes where rule_id='deploy_on_request'")" "$DOR" 'deploy_on_request v4 untouched by the whole drill'
check "$(Q -c "select count(*) from public.nodes where rule_id='inter_agent_coordination_law'")" 4 'four rows: nothing was deleted or overwritten'
# the guard was never bypassed after the seed: no 'disable trigger' appears in any statement this drill ran after the seed
check "$(grep -c 'disable trigger' "$TMP/v19.sql" "$TMP/v20.sql" | awk -F: '{s+=$2} END{print s+0}')" 0 'neither the v19 apply nor the rollback file disables the guard'
echo "ALL PASS ($pass)"
