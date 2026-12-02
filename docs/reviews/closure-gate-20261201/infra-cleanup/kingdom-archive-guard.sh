#!/usr/bin/env bash
# Adds the Vercel guard to the Kingdom preservation ref so that Vercel's Git integration never builds it again.
# Why: archive/kingdom-source-6e4cc6d3 (commit 4b9e31d3) carries only the source package, so its tree has no public-reading-deploy/ directory and
# therefore no vercel.json with git.deploymentEnabled=false. Vercel built it at once and failed at build-container-init with
# NOW_SANDBOX_WORKER_ROOTDIR_NOT_EXIST (dpl_98DmZEJS3SHjuZVHNtvSVkeTbALS). The five archive/closed-* refs carry main's tree, which has the file: no build.
# This is a FAST-FORWARD (a child commit); nothing is rewritten. Default is a dry run that only rebuilds the commit and prints its id.
set -euo pipefail
K=4b9e31d3749a0954ecf32952585be4e22f4317e7           # the preservation commit (parent 6e4cc6d3 plus the source package)
WANT=aeb888a0d7934ab5d8bd140d8a825c75d50e9b84        # the guard commit this script must reproduce
git cat-file -e "$K^{commit}" 2>/dev/null || git fetch -q origin refs/heads/archive/kingdom-source-6e4cc6d3
G=$(printf '{\n  "git": { "deploymentEnabled": false }\n}\n' | git hash-object -w --stdin)
SUB=$(printf '100644 blob %s\tvercel.json\n' "$G" | git mktree)
NEW=$( (git ls-tree "$K^{tree}"; printf '040000 tree %s\tpublic-reading-deploy\n' "$SUB") | git mktree)
export GIT_AUTHOR_NAME="SOD1820 closure archive" GIT_AUTHOR_EMAIL=noreply@sod1820.invalid GIT_COMMITTER_NAME="SOD1820 closure archive" GIT_COMMITTER_EMAIL=noreply@sod1820.invalid
export GIT_AUTHOR_DATE="2026-12-02T14:00:00+00:00" GIT_COMMITTER_DATE="2026-12-02T14:00:00+00:00"
C=$(git commit-tree "$NEW" -p "$K" -m "Archive guard: Vercel must not build this preservation ref (public-reading-deploy/vercel.json: git.deploymentEnabled=false)")
[ "$C" = "$WANT" ] || { echo "MISMATCH: built $C, expected $WANT"; exit 1; }
echo "guard commit reproduced: $C"
if [ "${1:-}" = "--execute" ]; then
  git push origin "$C:refs/heads/archive/kingdom-source-6e4cc6d3"
  echo "pushed. Verify: Vercel lists NO new deployment for this ref (list_deployments branch=archive/kingdom-source-6e4cc6d3), and the six refs are unchanged otherwise."
else
  echo "dry run. Re-run with --execute to push the fast-forward."
fi
