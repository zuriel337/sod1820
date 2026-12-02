#!/bin/bash
# runs the acceptance matrix (PR head on :4173, clean main on :4174); 3 browsers at a time
cd "$(dirname "$0")"
jobs=(
  "iPhone 13|dark|pr|http://127.0.0.1:4173"
  "iPhone 13|light|pr|http://127.0.0.1:4173"
  "iPhone 13|parchment|pr|http://127.0.0.1:4173"
  "Pixel 5|dark|pr|http://127.0.0.1:4173"
  "Pixel 5|light|pr|http://127.0.0.1:4173"
  "Pixel 5|parchment|pr|http://127.0.0.1:4173"
  "390x844|dark|pr|http://127.0.0.1:4173"
  "iPhone 13|dark|main|http://127.0.0.1:4174"
  "iPhone 13|parchment|main|http://127.0.0.1:4174"
)
printf '%s\n' "${jobs[@]}" | xargs -P3 -I{} bash -c 'IFS="|" read -r dev pre lab base <<< "{}"; fl=all; [ "$lab" = main ] && fl=research,research-long-token,follows,messages,quick,panel; BASE=$base node run.cjs "$dev" "$pre" "$fl" "$lab" > "logs/${lab}__${dev// /_}__${pre}.log" 2>&1'
echo MATRIX_DONE
