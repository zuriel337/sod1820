#!/usr/bin/env bash
# Test of the head lease in cleanup-lib.sh against a LOCAL bare repository (no network, no GitHub, never touches the real remote).
# Scenario: branches are verified (head read), then one head moves BEFORE the deletion runs. The leased delete must keep it; a plain delete would not.
set -euo pipefail
HERE=$(cd "$(dirname "$0")" && pwd)
. "$HERE/cleanup-lib.sh"
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
git init -q --bare -b main "$T/origin.git"
git init -q -b main "$T/a"; cd "$T/a"; git config user.email t@example.test; git config user.name t
git remote add origin "$T/origin.git"
mk() { echo "$1" > f; git add f; git commit -q -m "$1"; }
mk base; git push -q origin main
for b in b1 b2 b3 b4; do git checkout -q -b "$b" main; mk "$b"; git push -q origin "$b"; done
pass=0; check() { if [ "$1" = "$2" ]; then pass=$((pass+1)); echo "PASS $3"; else echo "FAIL $3 (got '$1', want '$2')"; exit 1; fi; }
sha() { git ls-remote origin "refs/heads/$1" | cut -f1; }
V1=$(sha b1); V2=$(sha b2); V3=$(sha b3); V4=$(sha b4)         # "verification": the heads as read
# between verification and deletion another writer pushes to b2, and b4 is force-moved to another commit
git clone -q "$T/origin.git" "$T/other"; cd "$T/other"; git config user.email o@example.test; git config user.name o
git checkout -q b2; echo more > g; git add g; git commit -q -m late; git push -q origin b2
git checkout -q b4; git reset -q --hard main; echo other > h; git add h; git commit -q -m forced; git push -q -f origin b4
cd "$T/a"
N2=$(sha b2); N4=$(sha b4)
check "$([ "$N2" != "$V2" ] && echo moved)" moved "setup: b2 moved after verification"
delete_verified origin "b1=$V1" "b2=$V2" "b3=$V3" "b4=$V4" >/dev/null
check "$LEASE_DELETED" 2 'leased delete: the two unchanged branches (b1, b3) were deleted'
check "$(sha b1)|$(sha b3)" "|" 'b1 and b3 are gone from the server'
check "$(sha b2)" "$N2" 'b2 (a new commit after verification) is KEPT at its new head'
check "$(sha b4)" "$N4" 'b4 (force-moved after verification) is KEPT at its new head'
check "${#LEASE_MOVED[@]}" 2 'both are reported as "kept: head moved"'
check "$(printf '%s\n' "${LEASE_MOVED[@]}" | grep -c 'verified')" 2 'the report names the verified and the current head'
check "${#LEASE_FAILED[@]}" 0 'nothing is reported as a failure'
# control: without the lease the same stale list would have deleted the moved branches
git push -q origin --delete b2 b4
check "$(sha b2)|$(sha b4)" "|" 'control: a plain delete on the stale list removes the moved branches (this is what the lease prevents)'
# all unchanged: everything goes, in one batch
for b in c1 c2 c3; do git checkout -q -b "$b" main; mk "$b"; git push -q origin "$b"; done
delete_verified origin "c1=$(sha c1)" "c2=$(sha c2)" "c3=$(sha c3)" >/dev/null
check "$LEASE_DELETED|${#LEASE_MOVED[@]}|${#LEASE_FAILED[@]}|$(git ls-remote origin 'refs/heads/c*' | wc -l | tr -d ' ')" '3|0|0|0' 'unchanged branches are deleted normally'
# a branch that is already gone is not a failure
delete_verified origin "c1=$V1" >/dev/null
check "$LEASE_DELETED|${#LEASE_FAILED[@]}" '1|0' 'an already deleted branch is not reported as a failure'
# main is never touched by the lease helper unless it is named (the script never names it; PAUSED.md and the protected-name check come first)
check "$(sha main | wc -c | tr -d ' ')" 41 'main is still there'
echo "ALL PASS ($pass)"
