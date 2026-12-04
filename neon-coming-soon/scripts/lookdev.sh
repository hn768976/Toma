#!/usr/bin/env bash
# Render the LookDev moments and compare them with the reference.
# Usage: scripts/lookdev.sh path/to/reference.mp4
set -euo pipefail
cd "$(dirname "$0")/.."
REF="$1"
TIMES=(2.0 6.0 8.0)
npx remotion render LookDev-neon-coming-soon lookdev/frames --sequence --image-format=png --gl=angle --scale=0.5 >/dev/null
mkdir -p lookdev/ref
for i in 0 1 2; do
  t=${TIMES[$i]}
  ffmpeg -v error -y -ss "$t" -i "$REF" -frames:v 1 "lookdev/ref/ref-$t.png"
  echo "== moment t=$t s"
  python3 scripts/compare.py "lookdev/ref/ref-$t.png" "lookdev/frames/element-$i.png" "lookdev/compare-$t.png" \
    --exclude 0.2,0.55,0.8,0.77 --label "t=$t" > "lookdev/compare-$t.txt"
  tail -1 "lookdev/compare-$t.txt"
done
