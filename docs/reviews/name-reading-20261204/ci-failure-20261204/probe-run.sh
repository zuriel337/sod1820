#!/bin/bash
# usage: probe-run.sh <worktree> <runs> <load-procs>
S=$S
NODE=$S/ci-env/node_modules/.bin/node
name=$1; runs=$2; load=${3:-0}
export NODE_PATH=$S/ci-env/node_modules CHROMIUM_PATH=/opt/pw-browsers/chromium-1243/chrome-linux64/chrome
pids=""
for i in $(seq 1 $load); do (while :; do :; done) & pids="$pids $!"; done
cd $S/wt-$name
for i in $(seq 1 $runs); do $NODE --test test/zz-probe.browser.mjs 2>&1 | grep -E "^PROBE|✖|not ok" | head -2 | cut -c1-300; done
[ -n "$pids" ] && kill $pids 2>/dev/null
echo "done $name runs=$runs load=$load"
