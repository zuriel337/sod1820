#!/usr/bin/env bash
# Validates 01-03 on a THROWAWAY local PostgreSQL (never a live project): a nodes/site_flags table of the live shape (unique indexes included), seeded to the live state
# that each file was written against, then: apply, verify, rollback, and the guard's refusal when the live state differs. Exit 1 on any difference.
set -euo pipefail
HERE=$(cd "$(dirname "$0")" && pwd)
BIN=$(ls -d /usr/lib/postgresql/*/bin | tail -1)
D=$(mktemp -d); W=$(mktemp -d); cp "$HERE"/0*.sql "$W"/; chmod -R a+rX "$W" "$D"
run() { if [ "$(id -u)" = 0 ]; then su postgres -c "$*"; else bash -c "$*"; fi; }
if [ "$(id -u)" = 0 ]; then chown postgres "$D"; fi
run "$BIN/initdb -D $D/data -A trust >/dev/null"
run "$BIN/pg_ctl -D $D/data -o '-p 55445 -k $D' -l $D/log -w start >/dev/null"
trap 'run "$BIN/pg_ctl -D '"$D"'/data -m immediate stop >/dev/null" || true; rm -rf "$D" "$W"' EXIT
run "$BIN/createdb -h $D -p 55445 t"
P() { run "cd $W && $BIN/psql -X -h $D -p 55445 -d t -v ON_ERROR_STOP=1 -q -At $*"; }
Q() { printf "%s\n" "$1" > "$W/q.sql"; chmod a+r "$W/q.sql"; P -f q.sql; }

cat > "$W/seed.sql" <<'SQL'
create table public.nodes (id uuid primary key default gen_random_uuid(), type text not null, label text not null, description text, metadata jsonb, is_active boolean default true,
  created_at timestamptz default now(), rule_id text, rule_version int, depends_on text[], supersedes_version int, weight int default 1 check (weight >= 1 and weight <= 5), identity_key text);
create unique index nodes_one_active_rule_per_id_uidx on public.nodes (rule_id) where type = 'rule' and is_active = true and rule_id is not null;
create unique index nodes_identity_rule_uidx on public.nodes (rule_id, rule_version) where type = 'rule' and rule_id is not null;
create table public.site_flags (key text primary key, enabled boolean, message text, updated_at timestamptz default now(), mode text);
insert into public.site_flags (key, enabled, mode, message) values ('lock_forum', true, 'all', 'x'), ('lock_heichal', true, 'all', 'y');
-- live shape: contract v1..v3 inactive, v4 active with a 5106-char description; quota law v2, v3 inactive (no active version)
insert into public.nodes (type, label, description, metadata, is_active, rule_id, rule_version, depends_on, supersedes_version)
select 'rule', 'חוזה מנוע ה-AI v2', repeat('א', 5106), '{"human_gate":"ZURIEL 2026-09-08"}'::jsonb, v = 4, 'ai_analyze_contract', v, '{}', nullif(v - 1, 0) from generate_series(1, 4) v;
insert into public.nodes (type, label, description, metadata, is_active, rule_id, rule_version, depends_on, supersedes_version)
select 'rule', 'מכסת-AI', repeat('ב', 2259), '{}'::jsonb, false, 'ai_quota_law', v, '{}', case when v = 3 then 2 end from generate_series(2, 3) v;
SQL
P -f seed.sql

fail() { echo "FAIL: $*" >&2; exit 1; }
# 01 flag: apply, verify, idempotent, rollback
P -f 01-site-flag-lock-name-reading.sql >/dev/null
[ "$(Q "select count(*) from site_flags where key='lock_name_reading' and enabled and mode='all'")" = 1 ] || fail "flag row"
P -f 01-site-flag-lock-name-reading.sql >/dev/null
[ "$(Q "select count(*) from site_flags where key='lock_name_reading'")" = 1 ] || fail "flag not idempotent"
Q "delete from site_flags where key='lock_name_reading'"; [ "$(Q "select count(*) from site_flags where key='lock_name_reading'")" = 0 ] || fail "flag rollback"
# 02 contract v5
P -f 02-ai-analyze-contract-v5.sql >/dev/null
[ "$(Q "select string_agg(rule_version||':'||is_active, ',' order by rule_version) from nodes where rule_id='ai_analyze_contract'")" = "1:false,2:false,3:false,4:false,5:true" ] || fail "contract versions"
[ "$(Q "select count(*) from nodes v5, nodes v4 where v5.rule_id='ai_analyze_contract' and v5.rule_version=5 and v4.rule_id='ai_analyze_contract' and v4.rule_version=4 and v5.description like v4.description||'%' and length(v5.description) > length(v4.description) and v5.supersedes_version=4 and v5.metadata->>'human_gate'='ZURIEL 2026-12-04'")" = 1 ] || fail "v5 = v4 + appended block"
# guard: running it again must refuse (v4 no longer the active 5106-char row), and leave the state untouched
if P -f 02-ai-analyze-contract-v5.sql >/dev/null 2>&1; then fail "guard 02 did not refuse"; fi
[ "$(Q "select string_agg(rule_version||':'||is_active, ',' order by rule_version) from nodes where rule_id='ai_analyze_contract'")" = "1:false,2:false,3:false,4:false,5:true" ] || fail "state changed after refusal"
# rollback of 02
Q "begin; update public.nodes set is_active=false where rule_id='ai_analyze_contract' and rule_version=5; update public.nodes set is_active=true where rule_id='ai_analyze_contract' and rule_version=4; commit;"
[ "$(Q "select string_agg(rule_version||':'||is_active, ',' order by rule_version) from nodes where rule_id='ai_analyze_contract'")" = "1:false,2:false,3:false,4:true,5:false" ] || fail "contract rollback"
# 03 quota law v4
P -f 03-ai-quota-law-v4.sql >/dev/null
[ "$(Q "select string_agg(rule_version||':'||is_active, ',' order by rule_version) from nodes where rule_id='ai_quota_law'")" = "2:false,3:false,4:true" ] || fail "quota versions"
if P -f 03-ai-quota-law-v4.sql >/dev/null 2>&1; then fail "guard 03 did not refuse"; fi
Q "update public.nodes set is_active=false where rule_id='ai_quota_law' and rule_version=4"
[ "$(Q "select count(*) from nodes where rule_id='ai_quota_law' and is_active")" = 0 ] || fail "quota rollback"
echo "release-package SQL: 01 apply/idempotent/rollback, 02 apply/guard/rollback, 03 apply/guard/rollback — all as expected (throwaway PostgreSQL, no live project)"
