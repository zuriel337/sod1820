#!/usr/bin/env bash
# traffic_intelligence_law v17 -> v18 and back (337, 31.12.2026), on a throwaway local PostgreSQL that carries the live rule guard. The live text of v17 is not in this
# repository, so v17 is a stand-in and, in a temporary copy, the two pinned digests are replaced by the stand-in's. No live URL, no credentials.
set -euo pipefail
ROOT=$(cd "$(dirname "$0")/.." && pwd); D=$ROOT/supabase/proposed/pulse-floor-per-measure-337-20261229
PG_BIN=${PG_BIN:-/usr/lib/postgresql/16/bin}; PORT=${PORT:-54396}
OLD=77c623fb7798c6fc9e3eb6b734ba9b77; NEW=00831db7a7eb4b929c4535c29013f818
TMP=$(mktemp -d); chmod 755 "$TMP"; chown postgres "$TMP"
as() { su postgres -s /bin/bash -c "$1"; }
as "$PG_BIN/initdb -D $TMP/data -A trust -U postgres >/dev/null"
as "$PG_BIN/pg_ctl -D $TMP/data -o '-k $TMP -p $PORT -c listen_addresses=' -l $TMP/log -w start >/dev/null"
trap 'as "$PG_BIN/pg_ctl -D $TMP/data -m immediate stop >/dev/null" || true; rm -rf "$TMP"' EXIT
Q() { "$PG_BIN/psql" -h "$TMP" -p "$PORT" -U postgres -v ON_ERROR_STOP=1 -qtAX "$@"; }
n=0; check() { if [ "$1" = "$2" ]; then n=$((n+1)); echo "PASS $3"; else echo "FAIL $3 (got '$1', want '$2')"; exit 1; fi; }
refused() { if Q -f "$1" >/dev/null 2>"$TMP/err"; then echo "FAIL $3 (not refused)"; exit 1; fi; grep -q "$2" "$TMP/err" || { echo "FAIL $3 (another error)"; cat "$TMP/err"; exit 1; }; n=$((n+1)); echo "PASS $3"; }
Q <<'SQL'
create table public.nodes (id uuid primary key default gen_random_uuid(), type text not null, label text not null, description text, metadata jsonb default '{}'::jsonb,
  is_active boolean default true, created_at timestamptz default now(), rule_id text, rule_version integer default 1, depends_on text[], supersedes_version integer,
  weight smallint default 1, hebrew_date text, axis_theme text, gallery_id uuid, identity_key text);
create unique index on public.nodes (rule_id, rule_version) where type='rule' and rule_id is not null;
create unique index on public.nodes (rule_id) where type='rule' and is_active and rule_id is not null;
create table public.work_log (id uuid primary key, topic text, what_we_did text);
create table public.project_codex (id serial primary key, slug text unique);
SQL
Q -f "$ROOT/tests/sql/fixtures/g1_rule_guard_live_base_20261112/fn_and_trigger.sql" >/dev/null
Q -f "$ROOT/supabase/proposed/20261112200000_g1_rule_guard_cl16.sql" >/dev/null
check "$(Q -c "select md5(pg_get_functiondef('public.fn_rule_compaction_integrity_guard_v1()'::regprocedure))")" 90b5917b1412be02f66d1f805241018c "the guard is the live one (read 31.12.2026)"
Q <<'SQL'
alter table public.nodes disable trigger trg_rule_compaction_integrity_guard_v1;
insert into public.nodes(type,label,description,metadata,rule_id,rule_version,weight) values
 ('rule','v17','STAND-IN V17','{"owner_routing":{"canonical_owner":"traffic_intelligence_law","resolution":"RESOLVED"},"g3_disposition_v1":{"classification":"KEEP_CANONICAL_OWNER"},"compaction_v1":{"canonical_owner":"traffic_intelligence_law"},"kept":"yes","change":"PRIVATE_RESEARCH_COUNT"}','traffic_intelligence_law',17,1),
 ('rule','other','OTHER','{}','other_law',1,1);
alter table public.nodes enable trigger trg_rule_compaction_integrity_guard_v1;
SQL
refused "$D/law-v18.apply.sql" "changed since it was read" "another text of v17 stops the file as committed"
A() { Q -c "select $1 from public.nodes where rule_id='traffic_intelligence_law' and ${2:-is_active}"; }
old=$(A "md5(description)")
ADD=$(python3 - "$D/law-v18.apply.sql" <<'PY'
import sys; print(open(sys.argv[1], encoding="utf-8").read().split("$text$")[1], end="")
PY
)
new=$(printf 'STAND-IN V17\n\n%s' "$ADD" | md5sum | cut -d' ' -f1)
check "$(grep -c "$OLD" "$D/law-v18.apply.sql")$(grep -c "$NEW" "$D/law-v18.apply.sql")$(grep -c "$OLD" "$D/law-v18.rollback.sql")" 111 "the digests are pinned once each"
sed "s/$OLD/$old/;s/$NEW/$new/" "$D/law-v18.apply.sql" > "$TMP/apply.sql"; sed "s/$OLD/$old/" "$D/law-v18.rollback.sql" > "$TMP/back.sql"
sed "s/$OLD/$old/" "$D/law-v18.apply.sql" > "$TMP/wrong.sql"
refused "$TMP/wrong.sql" "not the approved text" "a text other than the approved one is refused"
check "$(A rule_version)" 17 "the refusals changed nothing"
Q -f "$TMP/apply.sql"
check "$(A "rule_version||'/'||supersedes_version")" 18/17 "v18 is active and follows v17"
check "$(A "left(description,12)")$(A "md5(description)")" "STAND-IN V17$new" "v18 is v17 with the addition after it"
check "$(A "metadata->>'kept'||(metadata->>'change')||(metadata ? 'rule_guard')")" yesFLOOR_PER_MEASUREfalse "what v17 recorded is kept, and the change is named"
check "$(A "is_active||md5(description)" rule_version=17)" "false$old" "v17 stays as history, word for word"
refused "$TMP/apply.sql" "changed since it was read" "a second run is refused"
Q -f "$TMP/back.sql"
check "$(A "rule_version||md5(description)")" "19$old" "the way back returns the exact text of v17 as v19"
check "$(A "count(*)" true)$(Q -c "select count(*) from public.nodes where rule_id='other_law' and is_active")" 31 "three versions are kept and no other law is touched"
echo "$n checks passed"
