#!/usr/bin/env bash
# Render the LookDev moments and compare them with the reference.
# Usage: scripts/lookdev.sh path/to/reference.mp4
set -euo pipefail
cd "$(dirname "$0")/.."
REF="$1"
TIMES=(1.0 10.0 7.0)
npx remotion render LookDev-satin-folds lookdev/frames --sequence --image-format=png --gl=angle --scale=0.5 >/dev/null
mkdir -p lookdev/ref
for i in 0 1 2; do
  t=${TIMES[$i]}
  ffmpeg -v error -y -ss "$t" -i "$REF" -frames:v 1 "lookdev/ref/ref-$t.png"
  echo "== moment t=$t s"
  python3 scripts/compare.py "lookdev/ref/ref-$t.png" "lookdev/frames/element-$i.png" "lookdev/compare-$t.png" \
    --exclude 0.3,0.57,0.7,0.72 --label "t=$t" > "lookdev/compare-$t.txt"
  tail -1 "lookdev/compare-$t.txt"
done
