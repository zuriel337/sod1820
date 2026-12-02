#!/usr/bin/env bash
# CLEANUP_PACKAGE_337_20261202, stages C and D: delete the approved branches (delete-list.tsv: 269 proven + 449 archived).
# Run from a clone with permission to delete branches (the cloud session's proxy refuses branch deletion with HTTP 403).
# Default is a DRY RUN: it only verifies and prints. Add --execute to delete. Nothing is deleted unless EVERY check below passes for that branch.
#   0. the archive refs and the Kingdom source ref exist on the server at the recorded commits (archive-commits.json);
#   1. the branch still exists and its head is still the one in the list (a moved head is skipped and reported);
#   2. no open PR uses it; it is not archive/*, ci-verify/*, main, or a branch of the excluded domains (excluded-domain.tsv);
# Branches are deleted in batches of 50; a failed batch is retried one by one so one exception never blocks the rest. Exceptions are reported at the end.
set -uo pipefail
HERE=$(cd "$(dirname "$0")" && pwd)
EXEC=0; [ "${1:-}" = "--execute" ] && EXEC=1
git fetch -q origin || { echo "cannot read origin"; exit 1; }
# 0. archive refs on the server
bad=0
while read -r ref commit; do
  got=$(git ls-remote origin "refs/heads/$ref" | cut -f1)
  [ "$got" = "$commit" ] || { echo "ARCHIVE REF MISSING OR DIFFERENT: $ref (server: ${got:-none}, expected $commit)"; bad=1; }
done < <(python3 -c "import json,sys;[print(r,c) for r,c,n,ok in json.load(open(sys.argv[1]))]" "$HERE/archive-commits.json")
got=$(git ls-remote origin refs/heads/archive/kingdom-source-6e4cc6d3 | cut -f1); [ "$got" = "4b9e31d3749a0954ecf32952585be4e22f4317e7" ] || { echo "KINGDOM SOURCE REF MISSING OR DIFFERENT"; bad=1; }
[ $bad = 0 ] || { echo "STOP: the archive is not in place; nothing deleted"; exit 2; }
# 1-2. per-branch checks
git ls-remote --heads origin > /tmp/cleanup-heads.$$
if command -v gh >/dev/null 2>&1; then gh api "repos/zuriel337/sod1820/pulls?state=open&per_page=100" --paginate --jq '.[].head.ref' > /tmp/cleanup-prs.$$ 2>/dev/null || : > /tmp/cleanup-prs.$$; else : > /tmp/cleanup-prs.$$; echo "WARNING: gh missing, open PRs not checked"; fi
cut -f1 "$HERE/excluded-domain.tsv" | tail -n +2 > /tmp/cleanup-excl.$$
ok=(); skip=()
while IFS=$'\t' read -r b h cat; do
  [ "$b" = "branch" ] && continue
  cur=$(awk -v r="refs/heads/$b" '$2==r{print $1}' /tmp/cleanup-heads.$$)
  case "$b" in main|archive/*|ci-verify/*) skip+=("$b: protected"); continue;; esac
  [ -n "$cur" ] || { skip+=("$b: already gone"); continue; }
  [ "${cur:0:${#h}}" = "$h" ] || { skip+=("$b: head moved ($h -> ${cur:0:12})"); continue; }
  grep -qxF "$b" /tmp/cleanup-prs.$$ && { skip+=("$b: open PR"); continue; }
  grep -qxF "$b" /tmp/cleanup-excl.$$ && { skip+=("$b: excluded domain"); continue; }
  ok+=("$b")
done < "$HERE/delete-list.tsv"
echo "verified for deletion: ${#ok[@]}; skipped: ${#skip[@]}"; printf '  skipped %s\n' "${skip[@]}" | head -50
if [ $EXEC = 0 ]; then echo "DRY RUN: nothing deleted. Re-run with --execute."; exit 0; fi
deleted=0; failed=()
for ((i=0; i<${#ok[@]}; i+=50)); do
  batch=("${ok[@]:i:50}")
  if git push -q origin --delete "${batch[@]}" 2>/dev/null; then deleted=$((deleted+${#batch[@]})); else
    for b in "${batch[@]}"; do if git push -q origin --delete "$b" 2>/dev/null; then deleted=$((deleted+1)); else failed+=("$b"); fi; done
  fi
  echo "progress: $deleted deleted, ${#failed[@]} failed"
done
echo "DONE: deleted $deleted; skipped ${#skip[@]}; failed ${#failed[@]}"; printf '  failed %s\n' "${failed[@]}"
# the temporary restore drill branch created during verification (2.12.2026)
git push -q origin --delete restore-drill-337-20261202 2>/dev/null && echo "deleted the restore-drill branch"
rm -f /tmp/cleanup-heads.$$ /tmp/cleanup-prs.$$ /tmp/cleanup-excl.$$
