#!/usr/bin/env bash
# Throwaway local PostgreSQL 16: no live address, no credentials, no production data. Applies 02-finding-identity.sql, then checks every frozen statement of the
# preview against the JS twin (exact string parity) and the counts of one finding per rule. Run from the repository root.
echo "SUPERSEDED: 02-finding-identity.sql is withdrawn (see its header). Nothing was run."; exit 0
set -euo pipefail
ROOT=$(git rev-parse --show-toplevel); HERE=$ROOT/supabase/proposed/research-findings-list-337-20261224
PG=${PG_BIN:-$(ls -d /usr/lib/postgresql/*/bin | sort -V | tail -1)}; T=$(mktemp -d); chmod 755 "$T"; [ "$(id -u)" != 0 ] || chown postgres "$T"
as() { if [ "$(id -u)" = 0 ]; then su postgres -s /bin/bash -c "$1"; else bash -c "$1"; fi; }
as "$PG/initdb -D $T/data -A trust -U postgres >/dev/null"; as "$PG/pg_ctl -D $T/data -o '-k $T -p 54412 -c listen_addresses=' -l $T/log -w start >/dev/null"
trap 'as "$PG/pg_ctl -D $T/data -m immediate stop >/dev/null" || true; rm -rf "$T"' EXIT
Q() { "$PG/psql" -h "$T" -p 54412 -U postgres -v ON_ERROR_STOP=1 -qtAX "$@"; }
n=0; is() { if [ "$1" = "$2" ]; then n=$((n+1)); echo "PASS $3"; else echo "FAIL $3 (got '$1', want '$2')"; exit 1; fi; }
Q -c "create role anon; create role authenticated;"
Q -f "$HERE/02-finding-identity.sql" >/dev/null
node --input-type=module -e '
import fs from "node:fs"; import { findingIdentity } from "'"$ROOT"'/src/lib/community/communityFindingIdentity2029.js";
const d = JSON.parse(fs.readFileSync("'"$ROOT"'/src/lib/community/communityFindingsListSnapshot2029.json", "utf8"));
const q = s => "$q$" + s + "$q$"; const rows = [];
for (const [num, list] of Object.entries(d.numbers)) for (const f of list) rows.push(`(${num}, ${q(f.t)}, ${q(findingIdentity(f.t))})`);
console.log("create table frozen(num int, t text, js text); insert into frozen values " + rows.join(",") + ";");' > "$T/frozen.sql"
Q -f "$T/frozen.sql" >/dev/null
is "$(Q -c "select count(*) from frozen where fn_finding_identity_v1(t) <> js")" 0 'the SQL identity equals the JS twin on every frozen statement'
is "$(Q -c "select string_agg(num||':'||c, ' ' order by num) from (select num, count(distinct fn_finding_identity_v1(t)) c from frozen group by num) x")" '14:7 16:1 45:5 358:8 1237:11' 'findings per number: 14 7, 16 1, 45 5, 358 8, 1237 11'
is "$(Q -c "select fn_finding_identity_v1('«שבנו» והמילה «משיח» חולקות גימטריה זהה') = fn_finding_identity_v1('ערך הגימטריה של «משיח» שווה ל«שבנו»')")" t 'the same pair of expressions, worded differently, is one finding'
is "$(Q -c "select fn_finding_identity_v1('המילה «משיח» עולה בגימטריה') = fn_finding_identity_v1('«שבנו» והמילה «משיח» חולקות גימטריה זהה')")" f 'one expression and a pair of expressions are two findings'
is "$(Q -c "select fn_finding_identity_v1('«משיח» = 358') = fn_finding_identity_v1('«נחש» = 358')")" f 'two expressions that share a gematria value are not merged'
is "$(Q -c "select fn_finding_identity_v1('«מָחַץ רֹאשׁ»') = fn_finding_identity_v1('«מחץ ראש»')")" t 'niqqud and final letters do not split a finding'
is "$(Q -c "select fn_finding_identity_v1('בתנ\"ך מופיע «עתה שבנו»') <> fn_finding_identity_v1('«שבנו»')")" t 'a Hebrew abbreviation with a plain quote is not read as a quotation'
is "$(Q -c "select fn_finding_identity_v1(null)")" 'text:' 'null is safe'
is "$(Q -c "select provolatile::text from pg_proc where proname='fn_finding_identity_v1'")" i 'immutable: it can read and write nothing'
Q -f "$HERE/02-finding-identity.rollback.sql" >/dev/null
is "$(Q -c "select count(*) from pg_proc where proname like 'fn_finding_%_v1'")" 0 'rollback removes exactly the three functions'
echo "ALL $n PASSED"
