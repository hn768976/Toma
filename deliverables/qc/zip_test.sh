#!/bin/bash
# Fresh-folder ZIP test: unzip, npm ci, render one 4K frame of each composition (with timing).
# usage: zip_test.sh <zip> <short-name> <frame> <workdir>
set -e
Z=$1; S=$2; F=$3; W=$4
rm -rf $W && mkdir -p $W && cd $W
unzip -q $Z
cd $S
echo "files: $(find . -type f | wc -l)"
t0=$(date +%s)
npm ci --no-audit --no-fund --loglevel=error > npm-ci.log 2>&1 && echo "npm ci: OK ($(( $(date +%s) - t0 )) s)" || { echo "npm ci: FAILED"; tail -20 npm-ci.log; exit 1; }
for C in V1-$S V2-$S LookDev-$S; do
  f=$F; [ $C = LookDev-$S ] && f=1
  t0=$(date +%s.%N)
  npx remotion still $C out/4k-$C.png --frame=$f --scale=1 --gl=angle --log=error > still-$C.log 2>&1 && ok=OK || ok=FAILED
  t1=$(date +%s.%N)
  dims=$(python3 -c "from PIL import Image; print('x'.join(map(str, Image.open('out/4k-$C.png').size)))" 2>/dev/null || echo none)
  echo "$C frame $f: $ok, $dims, $(echo "$t1 - $t0" | bc) s (includes bundling + browser start)"
done
# same frame at 1080p, to separate the fixed bundling/browser overhead from per-frame cost
t0=$(date +%s.%N)
npx remotion still V1-$S out/1080-V1-$S.png --frame=$F --scale=0.5 --gl=angle --log=error > still-1080.log 2>&1 && ok=OK || ok=FAILED
t1=$(date +%s.%N)
echo "V1-$S frame $F at 1080p (reference for overhead): $ok, $(echo "$t1 - $t0" | bc) s"
