#!/usr/bin/env bash
# B1 follow-up (ZURIEL 2.12.2026): the REAL work-log export query against an isolated PostgreSQL. Proves that a branch named only in a recorded approval's scope
# is not owned by the approval's task, while a real claim on that branch stays the owner (also when a newer approval of ANOTHER task names the branch, and
# when the claim group's latest row is itself an approval). No live URL or credentials; the table is created here.
set -euo pipefail
ROOT=$(cd "$(dirname "$0")/.." && pwd)
PG_BIN=${PG_BIN:-/usr/lib/postgresql/16/bin}
TMP=$(mktemp -d); chmod 755 "$TMP"
RUN=(); if [ "$(id -u)" = 0 ]; then RUN=(su "${PG_USER:-postgres}" -s /bin/bash -c); chown "${PG_USER:-postgres}" "$TMP"; fi
as() { if [ ${#RUN[@]} -gt 0 ]; then "${RUN[@]}" "$1"; else bash -c "$1"; fi; }
as "$PG_BIN/initdb -D $TMP/data -A trust -U postgres >/dev/null"
as "$PG_BIN/pg_ctl -D $TMP/data -o '-k $TMP -p 54398 -c listen_addresses=' -l $TMP/log -w start >/dev/null"
trap 'as "$PG_BIN/pg_ctl -D $TMP/data -m immediate stop >/dev/null" || true; rm -rf "$TMP"' EXIT
"$PG_BIN/psql" -h "$TMP" -p 54398 -U postgres -qc 'create database gate'
Q() { "$PG_BIN/psql" -h "$TMP" -p 54398 -U postgres -d gate -v ON_ERROR_STOP=1 -qtAX "$@"; }
Q -c "create table work_log (id uuid primary key default gen_random_uuid(), created_at timestamptz not null default now(), task_key text, from_actor text, status text, topic text, what_we_did text, open_threads text, assignment_scope text, dispatch_session_id text, archived boolean not null default false, superseded_by_id uuid, parent_assignment_id uuid)"
Q <<'SQL'
insert into work_log (created_at, task_key, from_actor, status, topic, what_we_did, assignment_scope) values
 -- REAL_OWNER claims the branch ccr-abcd1234-wxyz12 (and #1700) at 12:00
 (now() - interval '7 hours', 'REAL_OWNER', 'CLAUDE', 'IN_PROGRESS; BEFORE; CLAIM', 'בעלות', 'ענף ccr-abcd1234-wxyz12, PR #1700, קובץ src/a.js', ''),
 -- OTHER_TASK held a claim earlier (on something else) and its LATEST row is an approval that lists ccr-abcd1234-wxyz12 in its scope (the incident)
 (now() - interval '9 hours', 'OTHER_TASK', 'GPT', 'IN_PROGRESS; BEFORE; CLAIM', 'עבודה אחרת', 'ענף codex/other', ''),
 (now() - interval '2 hours', 'OTHER_TASK', 'GPT', 'ZURIEL_APPROVAL_RECORDED', 'אישור', E'ציטוט: ...\nתחום: ccr-abcd1234-wxyz12 src/b.js\nראש: abc', ''),
 -- OTHER_GROUP2 claimed something else long ago and its LATEST row is an AFTER summary that names PR #1700 (a newer summary than the real claim)
 (now() - interval '10 hours', 'OTHER_GROUP2', 'GPT', 'IN_PROGRESS; BEFORE; CLAIM', 'עבודה נוספת', 'ענף codex/other2', ''),
 (now() - interval '1 hour', 'OTHER_GROUP2', 'GPT', 'AFTER_RELEASE_REVIEW; BRANCH_ONLY', 'סיכום', 'סיכום קבלה: PR #1700 ממתין לשילוב מפת הפעולות', '');
SQL
node --input-type=module -e '
import { WORKLOG_QUERY, ownerRecord } from "'"$ROOT"'/scripts/closure-gate-2029.mjs";
process.stdout.write(WORKLOG_QUERY.trim().replace(/;\s*$/, ""));' > "$TMP/q.sql"
JSON=$(Q -c "select coalesce(json_agg(q), '[]'::json) from ($(cat "$TMP/q.sql")) q")
RES=$(JSON="$JSON" node --input-type=module -e '
import { ownerRecord } from "'"$ROOT"'/scripts/closure-gate-2029.mjs";
const rows = JSON.parse(process.env.JSON);
const o = ownerRecord({ branch: "ccr-abcd1234-wxyz12", kind: "branch", number: null }, rows);
const p = ownerRecord({ branch: "ccr-abcd1234-pr1700", kind: "pr", number: 1700 }, rows);
const agg = rows.find(r => r.task_key === "OTHER_TASK" && r.status === "ZURIEL_APPROVAL_RECORDED" && r.had_claim === true);
console.log(JSON.stringify({ branchOwner: o && o.taskKey, prOwner: p && p.taskKey, otherAggregateMentionsBranch: !!(agg && /ccr-abcd1234-wxyz12/.test(agg.what_we_did)) }));')
pass=0; check() { if [ "$1" = "$2" ]; then pass=$((pass+1)); echo "PASS $3"; else echo "FAIL $3 (got '$1', want '$2')"; exit 1; fi; }
check "$(echo "$RES" | node -p 'JSON.parse(require("fs").readFileSync(0,"utf8")).branchOwner')" REAL_OWNER 'the branch is owned by the task that claimed it, not by the approval that lists it'
check "$(echo "$RES" | node -p 'JSON.parse(require("fs").readFileSync(0,"utf8")).prOwner')" REAL_OWNER 'the PR number is owned by its live claim, not by a newer AFTER summary of another group that names it'
check "$(echo "$RES" | node -p 'JSON.parse(require("fs").readFileSync(0,"utf8")).otherAggregateMentionsBranch')" false 'the aggregate of the approval task no longer carries the approval scope'
echo "ALL $pass PASSED"
