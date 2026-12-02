#!/usr/bin/env bash
# Head-lease deletion for cleanup-delete.sh (ZURIEL 2.12.2026: "protection against a branch-head change between verification and deletion").
# The verification reads each branch head once. Deletion must happen ONLY if the head is still exactly that commit: a branch that moved after the
# verification (a new commit, a force-push, a new owner) is KEPT and reported, never deleted on the strength of an old check.
# Mechanism: `git push --force-with-lease=refs/heads/<b>:<full verified sha> origin :refs/heads/<b>` = "delete <b> only if the server still has <sha>".
# Branch names and shas are passed as `branch=fullsha` pairs. Nothing here runs unless cleanup-delete.sh --execute is used (PAUSED.md blocks that).

# delete_leased <remote> <branch=sha>...   -> one push, one lease per branch. Exit 0 only if every ref was deleted.
delete_leased() {
  local remote=$1; shift
  local args=() p b sha
  for p in "$@"; do b=${p%%=*}; sha=${p#*=}; args+=("--force-with-lease=refs/heads/$b:$sha"); done
  for p in "$@"; do b=${p%%=*}; args+=(":refs/heads/$b"); done
  git push -q "$remote" "${args[@]}" 2>/dev/null
}

# delete_verified <remote> <branch=sha>...  -> batches of 50, then one by one for a failed batch. Sets:
#   LEASE_DELETED (count), LEASE_MOVED (array: "branch (verified sha -> now sha)"), LEASE_FAILED (array: branch)
delete_verified() {
  local remote=$1; shift
  LEASE_DELETED=0; LEASE_MOVED=(); LEASE_FAILED=()
  local all=("$@") i p b sha now batch
  for ((i=0; i<${#all[@]}; i+=50)); do
    batch=("${all[@]:i:50}")
    if delete_leased "$remote" "${batch[@]}"; then LEASE_DELETED=$((LEASE_DELETED+${#batch[@]})); continue; fi
    for p in "${batch[@]}"; do
      b=${p%%=*}; sha=${p#*=}
      if delete_leased "$remote" "$p"; then LEASE_DELETED=$((LEASE_DELETED+1)); continue; fi
      now=$(git ls-remote "$remote" "refs/heads/$b" 2>/dev/null | cut -f1)
      if [ -z "$now" ]; then LEASE_DELETED=$((LEASE_DELETED+1))                     # already gone (deleted by the batch, or by someone else): not a failure
      elif [ "$now" != "$sha" ]; then LEASE_MOVED+=("$b (verified ${sha:0:12} -> now ${now:0:12})")   # moved after verification: KEPT
      else LEASE_FAILED+=("$b"); fi                                                 # same head, deletion refused (permission): reported
    done
    echo "progress: $LEASE_DELETED deleted, ${#LEASE_MOVED[@]} kept (head moved), ${#LEASE_FAILED[@]} failed"
  done
}
