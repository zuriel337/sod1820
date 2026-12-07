#!/bin/bash
# Interleaved A/B/C runs of the REAL, unmodified test (head, last green, main) under identical conditions: same node, same Playwright, same browser,
# same machine, same moment, two background CPU loops.
S=$S
NODE=$S/ci-env/node_modules/.bin/node
export NODE_PATH=$S/ci-env/node_modules CHROMIUM_PATH=/opt/pw-browsers/chromium-1243/chrome-linux64/chrome
N=${1:-100}; LOAD=${2:-2}
pids=""; for i in $(seq 1 $LOAD); do (while :; do :; done) & pids="$pids $!"; done
: > $S/ab-results.tsv
for i in $(seq 1 $N); do
  for n in head green main; do
    out=$(cd $S/wt-$n && $NODE --test --test-name-pattern='guest home: timer opens' test/guest-newsletter-restoration-20261115.browser.mjs 2>&1)
    if echo "$out" | grep -q "ℹ fail 0" && echo "$out" | grep -q "ℹ pass 1"; then r=pass; else r=FAIL; echo "$out" > $S/ab-fail-$n-$i.log; fi
    printf "%s\t%s\t%s\n" "$i" "$n" "$r" >> $S/ab-results.tsv
  done
done
kill $pids 2>/dev/null
echo ALLDONE >> $S/ab-results.tsv
