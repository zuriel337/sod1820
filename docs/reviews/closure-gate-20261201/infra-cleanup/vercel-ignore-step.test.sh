#!/usr/bin/env bash
# S-66 / V1: local test of the exact-SHA allowlist for the Vercel Ignored Build Step. Read-only: it only evaluates a shell snippet in a clean
# environment; it calls no Vercel API, changes no setting and writes no file.
#
# Vercel semantics: the ignore command exits 1 = BUILD, exit 0 = SKIP.
# The command under test is read from vercel-create-deployment-request-TEMPLATE.json (projectSettings.commandForIgnoringBuildStep),
# not from a copy, with <EXACT_SHA> replaced by a 40-hex test SHA. The previous ("today") command, from the executed request, is evaluated
# for contrast only (INFO lines); it does not decide the exit code.
#
# Usage: bash vercel-ignore-step.test.sh        (exit 0 = all cases PASS, exit 1 = at least one FAIL)
set -u

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
TEMPLATE="$HERE/vercel-create-deployment-request-TEMPLATE.json"
EXECUTED="$HERE/../../main-live-state-reconciliation-20261104/live-969-release/executed-production-request.json"

APPROVED="aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"      # the SHA ZURIEL approved (synthetic test value)
OTHER="bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb"         # any other commit
MERGE_ON_MAIN="cccccccccccccccccccccccccccccccccccccccc" # a later merge commit on main (merge is not deploy)
KINGDOM="4b9e31d3749a0954ecf32952585be4e22f4317e7"       # head of archive/kingdom-source-6e4cc6d3 (the commit that was built by mistake)

fail=0; total=0

get_cmd() { python3 -c 'import json,sys; print(json.load(open(sys.argv[1]))["projectSettings"]["commandForIgnoringBuildStep"], end="")' "$1"; }

[ -f "$TEMPLATE" ] || { echo "FAIL  template missing: $TEMPLATE"; exit 1; }
TEMPLATE_CMD="$(get_cmd "$TEMPLATE")" || { echo "FAIL  cannot read the ignore command from the template"; exit 1; }
OLD_CMD=""
[ -f "$EXECUTED" ] && OLD_CMD="$(get_cmd "$EXECUTED")"

# the placeholder must occur exactly once, and the replacement must be a 40-hex SHA (an empty replacement would make an empty SHA match)
case "$APPROVED" in *[!0-9a-f]*|"") echo "FAIL  test SHA is not hex"; exit 1;; esac
[ "${#APPROVED}" -eq 40 ] || { echo "FAIL  test SHA is not 40 chars"; exit 1; }
occ=$(printf '%s' "$TEMPLATE_CMD" | grep -o '<EXACT_SHA>' | wc -l)
[ "$occ" -eq 1 ] || { echo "FAIL  expected exactly one <EXACT_SHA> in the ignore command, found $occ"; exit 1; }
NEW_CMD="${TEMPLATE_CMD//<EXACT_SHA>/$APPROVED}"

# run <command> <VERCEL_ENV> <VERCEL_GIT_COMMIT_REF> <VERCEL_GIT_COMMIT_SHA|-unset-> -> prints the exit code of the command in a clean environment
run() {
  local cmd="$1" venv="$2" ref="$3" sha="$4"
  if [ "$sha" = "-unset-" ]; then
    env -i PATH="$PATH" VERCEL_ENV="$venv" VERCEL_GIT_COMMIT_REF="$ref" bash -c "$cmd" >/dev/null 2>&1
  else
    env -i PATH="$PATH" VERCEL_ENV="$venv" VERCEL_GIT_COMMIT_REF="$ref" VERCEL_GIT_COMMIT_SHA="$sha" bash -c "$cmd" >/dev/null 2>&1
  fi
  echo $?
}
word() { [ "$1" = "1" ] && echo BUILD || { [ "$1" = "0" ] && echo SKIP || echo "exit=$1"; }; }

# case <n> <label> <expected: BUILD|SKIP> <VERCEL_ENV> <ref> <sha|-unset->
case_() {
  local n="$1" label="$2" want="$3" venv="$4" ref="$5" sha="$6" got old
  total=$((total + 1))
  got="$(word "$(run "$NEW_CMD" "$venv" "$ref" "$sha")")"
  old=""
  [ -n "$OLD_CMD" ] && old=" | today: $(word "$(run "${OLD_CMD//969b51423d8b67b7b8061d067b5366e1e2a1c5e4/$APPROVED}" "$venv" "$ref" "$sha")")"
  if [ "$got" = "$want" ]; then
    printf 'PASS  %d. %-62s expected %-5s got %-5s%s\n' "$n" "$label" "$want" "$got" "$old"
  else
    printf 'FAIL  %d. %-62s expected %-5s got %-5s%s\n' "$n" "$label" "$want" "$got" "$old"; fail=1
  fi
}

echo "ignore command under test (<EXACT_SHA> = $APPROVED):"
echo "  $NEW_CMD"
echo

#     n  label                                                              want   VERCEL_ENV  ref                                  SHA
case_ 1 "approved SHA"                                                      BUILD  preview     claude/approved-branch               "$APPROVED"
case_ 2 "other SHA"                                                         SKIP   preview     claude/other-branch                  "$OTHER"
case_ 3 "empty SHA (variable set to empty)"                                 SKIP   preview     claude/other-branch                  ""
case_ 4 "push to main, a later merge commit (merge is not deploy)"          SKIP   production  main                                 "$MERGE_ON_MAIN"
case_ 5 "VERCEL_ENV=production with the approved SHA"                       BUILD  production  main                                 "$APPROVED"
case_ 6 "VERCEL_ENV=preview with the approved SHA (protected Preview)"      BUILD  preview     claude/approved-branch               "$APPROVED"
case_ 7 "archive branch (Kingdom source, 4b9e31d3)"                         SKIP   preview     archive/kingdom-source-6e4cc6d3      "$KINGDOM"
case_ 8 "draft branch"                                                      SKIP   preview     draft/wip-experiment                 "$OTHER"

echo
echo "extra safety checks (not among the 8 cases):"
# unset variable behaves like empty; an unreplaced placeholder must fail closed (skip every real commit, including the approved one)
total=$((total + 1)); got="$(word "$(run "$NEW_CMD" preview x -unset-)")"
if [ "$got" = "SKIP" ]; then echo "PASS  S1. VERCEL_GIT_COMMIT_SHA unset -> SKIP"; else echo "FAIL  S1. VERCEL_GIT_COMMIT_SHA unset -> $got (expected SKIP)"; fail=1; fi
total=$((total + 1)); got="$(word "$(run "$TEMPLATE_CMD" production main "$APPROVED")")"
if [ "$got" = "SKIP" ]; then echo "PASS  S2. placeholder left unreplaced -> SKIP (fails closed)"; else echo "FAIL  S2. placeholder left unreplaced -> $got (expected SKIP)"; fail=1; fi
# the template differs from the executed request in exactly one line
total=$((total + 1))
if [ -f "$EXECUTED" ]; then
  changed=$(diff "$EXECUTED" "$TEMPLATE" | grep -c '^>')
  only=$(diff "$EXECUTED" "$TEMPLATE" | grep '^>' | grep -c 'commandForIgnoringBuildStep')
  if [ "$changed" -eq 1 ] && [ "$only" -eq 1 ]; then echo "PASS  S3. template differs from executed-production-request.json in exactly one line (commandForIgnoringBuildStep)"
  else echo "FAIL  S3. template differs from the executed request in $changed line(s) ($only of them the ignore command)"; fail=1; fi
else
  echo "FAIL  S3. executed request not found: $EXECUTED"; fail=1
fi

echo
if [ "$fail" -eq 0 ]; then echo "RESULT: all $total checks PASS"; exit 0; else echo "RESULT: at least one check FAILED"; exit 1; fi
