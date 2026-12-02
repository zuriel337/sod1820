#!/usr/bin/env bash
# Restore ONE closed branch from its archive ref (after the package is executed). Usage: archive-restore.sh <branch-name>
# The register has: branch, head, kind, archive_ref. The archive ref keeps every head reachable (one commit with up to 100 parents).
set -euo pipefail
b="$1"; row=$(awk -F'\t' -v b="$b" '$1==b{print $2"\t"$4}' "$(dirname "$0")/archive-register.tsv")
[ -n "$row" ] || { echo "not in the register: $b" >&2; exit 1; }
sha=$(echo "$row" | cut -f1); ref=$(echo "$row" | cut -f2)
git fetch -q origin "$ref"
full=$(git rev-parse --verify -q "$sha^{commit}") || { git fetch -q origin "$ref"; full=$(git rev-parse "$sha^{commit}"); }
echo "restoring $b at $full from $ref"; git push origin "$full:refs/heads/$b"
