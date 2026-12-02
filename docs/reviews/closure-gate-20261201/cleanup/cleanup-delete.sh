#!/usr/bin/env bash
# CLEANUP_PACKAGE_337_20261202, stages C and D: delete the approved branches (delete-list.tsv: 269 proven + 449 archived).
# Run from a clone with permission to delete branches (the cloud session's proxy refuses branch deletion with HTTP 403).
# Default is a DRY RUN: it only verifies and prints. Add --execute to delete. Nothing is deleted unless EVERY check below passes for that branch.
#   0. the archive refs and the Kingdom source ref exist on the server at the recorded commits (archive-commits.json);
#   1. the branch still exists and its head is still the one in the list (a moved head is skipped and reported);
#   2. no open PR uses it; it is not archive/*, ci-verify/*, main, or a branch of the excluded domains (excluded-domain.tsv);
#   3. FAIL-CLOSED (2.12.2026, ZURIEL): if open PRs cannot be read (no gh, API error, empty answer) the script STOPS (exit 3). With --execute it also needs a fresh
#      live work_log export (--worklog <file>, the same JSON the closure gate reads, no older than 60 minutes, valid, non-empty); a branch named in a row whose status is
#      not PARKED/SUPERSEDED/CLOSED/AFTER is skipped as "log: active". An unreadable or stale log STOPS the run (exit 4). Stages C and D are PAUSED while PAUSED.md exists beside this script:
#      --execute then refuses (exit 5); the dry run still works. Nothing here is run by the agent: the cloud proxy refuses branch deletion and the permission limit is not bypassed.
# HEAD LEASE (2.12.2026): each deletion is `--force-with-lease=refs/heads/<b>:<full sha read in the verification>`, i.e. the server deletes the branch only if its head is STILL that commit.
#   A head that moved between verification and deletion is kept and reported ("kept: head moved"), never deleted. Tested against a local bare repository (test-cleanup-lease.sh).
# Branches are deleted in batches of 50; a failed batch is retried one by one so one exception never blocks the rest. Exceptions are reported at the end.
set -uo pipefail
HERE=$(cd "$(dirname "$0")" && pwd)
. "$HERE/cleanup-lib.sh"   # delete_verified: head-lease deletion (a branch that moved after verification is kept)
EXEC=0; WL=""
while [ $# -gt 0 ]; do case "$1" in --execute) EXEC=1;; --worklog) shift; WL="${1:-}";; *) echo "unknown argument: $1"; exit 1;; esac; shift; done
if [ $EXEC = 1 ] && [ -e "$HERE/PAUSED.md" ]; then echo "STOP: stages C and D are PAUSED (PAUSED.md). Remove it only on ZURIEL's explicit instruction. Nothing deleted."; exit 5; fi
git fetch -q origin || { echo "cannot read origin"; exit 1; }
# 0. archive refs on the server
bad=0
while read -r ref commit; do
  got=$(git ls-remote origin "refs/heads/$ref" | cut -f1)
  [ "$got" = "$commit" ] || { echo "ARCHIVE REF MISSING OR DIFFERENT: $ref (server: ${got:-none}, expected $commit)"; bad=1; }
done < <(python3 -c "import json,sys;[print(r,c) for r,c,n,ok in json.load(open(sys.argv[1]))]" "$HERE/archive-commits.json")
got=$(git ls-remote origin refs/heads/archive/kingdom-source-6e4cc6d3 | cut -f1); # the ref carries the preservation commit 4b9e31d3 (head 6e4cc6d3 inside) and, since 2.12.2026, the Vercel guard child aeb888a0 (fast-forward); either is intact
{ [ "$got" = "4b9e31d3749a0954ecf32952585be4e22f4317e7" ] || [ "$got" = "aeb888a0d7934ab5d8bd140d8a825c75d50e9b84" ]; } || { echo "KINGDOM SOURCE REF MISSING OR DIFFERENT"; bad=1; }
[ $bad = 0 ] || { echo "STOP: the archive is not in place; nothing deleted"; exit 2; }
# 1-2. per-branch checks
git ls-remote --heads origin > /tmp/cleanup-heads.$$
command -v gh >/dev/null 2>&1 || { echo "STOP: gh is missing, open PRs cannot be read; nothing deleted"; exit 3; }
gh api "repos/zuriel337/sod1820/pulls?state=open&per_page=100" --paginate --jq '.[].head.ref' > /tmp/cleanup-prs.$$ 2>/dev/null || { echo "STOP: reading open PRs failed; nothing deleted"; exit 3; }
[ -s /tmp/cleanup-prs.$$ ] || { echo "STOP: open PR list is empty (an unreadable answer is not 'no PRs'); nothing deleted"; exit 3; }
: > /tmp/cleanup-logactive.$$
if [ $EXEC = 1 ]; then
  [ -n "$WL" ] && [ -s "$WL" ] || { echo "STOP: --execute needs a live work_log export (--worklog <file>); nothing deleted"; exit 4; }
  python3 - "$WL" /tmp/cleanup-logactive.$$ <<'PY' || { echo "STOP: the work_log export is unreadable, empty or older than 60 minutes; nothing deleted"; exit 4; }
import json,sys,os,time,re
f,out=sys.argv[1],sys.argv[2]
if time.time()-os.path.getmtime(f)>3600: sys.exit(1)
rows=json.load(open(f,encoding="utf-8"))
if not isinstance(rows,list) or not rows: sys.exit(1)
done=re.compile(r"PARKED|SUPERSEDED|CLOSED|AFTER",re.I)
with open(out,"w",encoding="utf-8") as o:
    for r in rows:
        if done.search(r.get("status") or ""): continue
        m=re.search(r"branches:\s*(.*)",r.get("what_we_did") or "")
        for b in (m.group(1).replace(","," ").split() if m else []): o.write(b+"\n")
PY
fi
cut -f1 "$HERE/excluded-domain.tsv" | tail -n +2 > /tmp/cleanup-excl.$$
ok=(); okfull=(); skip=()
while IFS=$'\t' read -r b h cat; do
  [ "$b" = "branch" ] && continue
  cur=$(awk -v r="refs/heads/$b" '$2==r{print $1}' /tmp/cleanup-heads.$$)
  case "$b" in main|archive/*|ci-verify/*) skip+=("$b: protected"); continue;; esac
  [ -n "$cur" ] || { skip+=("$b: already gone"); continue; }
  [ "${cur:0:${#h}}" = "$h" ] || { skip+=("$b: head moved ($h -> ${cur:0:12})"); continue; }
  grep -qxF "$b" /tmp/cleanup-prs.$$ && { skip+=("$b: open PR"); continue; }
  grep -qxF "$b" /tmp/cleanup-excl.$$ && { skip+=("$b: excluded domain"); continue; }
  grep -qxF "$b" /tmp/cleanup-logactive.$$ && { skip+=("$b: log: active"); continue; }
  ok+=("$b"); okfull+=("$b=$cur")
done < "$HERE/delete-list.tsv"
echo "verified for deletion: ${#ok[@]}; skipped: ${#skip[@]}"; printf '  skipped %s\n' "${skip[@]}" | head -50
if [ $EXEC = 0 ]; then echo "DRY RUN: nothing deleted. Re-run with --execute."; exit 0; fi
# Last look right before deleting (a PR may have been opened since the first read): same fail-closed rule, then only the unchanged, PR-free branches go to the leased delete.
gh api "repos/zuriel337/sod1820/pulls?state=open&per_page=100" --paginate --jq '.[].head.ref' > /tmp/cleanup-prs2.$$ 2>/dev/null && [ -s /tmp/cleanup-prs2.$$ ] || { echo "STOP: the final read of open PRs failed; nothing deleted"; exit 3; }
final=(); for p in "${okfull[@]}"; do grep -qxF "${p%%=*}" /tmp/cleanup-prs2.$$ && { skip+=("${p%%=*}: open PR (appeared after verification)"); continue; }; final+=("$p"); done
delete_verified origin "${final[@]}"
echo "DONE: deleted $LEASE_DELETED; skipped ${#skip[@]}; kept because the head moved after verification ${#LEASE_MOVED[@]}; failed ${#LEASE_FAILED[@]}"
printf '  kept (head moved) %s\n' "${LEASE_MOVED[@]}"; printf '  failed %s\n' "${LEASE_FAILED[@]}"
# the temporary restore drill branch created during verification (2.12.2026)
git push -q origin --delete restore-drill-337-20261202 2>/dev/null && echo "deleted the restore-drill branch"
rm -f /tmp/cleanup-heads.$$ /tmp/cleanup-prs.$$ /tmp/cleanup-prs2.$$ /tmp/cleanup-excl.$$ /tmp/cleanup-logactive.$$
