#!/usr/bin/env bash
# lookdev.sh <project-dir> <LookDev-comp-id> <reference.mp4> <times comma-separated> [scale]
# Renders the LookDev still composition (one frame per key moment), extracts the
# reference at the same times and writes lookdev/compare-<moment>.png
# (reference | ours | difference×4) plus a measure-look comparison table.
set -euo pipefail
P=$1; COMP=$2; REF=$3; TIMES=$4; SCALE=${5:-0.5}
BX=${BROWSER_EXECUTABLE:-}
HERE=$(cd "$(dirname "$0")" && pwd)
mkdir -p "$P/lookdev/frames"
IFS=',' read -ra TS <<< "$TIMES"
N=${#TS[@]}
( cd "$P" && npx remotion render "$COMP" lookdev/frames --sequence --image-format=png --scale="$SCALE" --gl=angle \
    --frames=0-$((N-1)) ${BX:+--browser-executable=$BX} --log=error )
names=(start middle peak end e5 e6)
: > "$P/lookdev/look-table.txt"
for i in "${!TS[@]}"; do
  t=${TS[$i]}; n=${names[$i]}
  ffmpeg -v error -y -ss "$t" -i "$REF" -frames:v 1 "$P/lookdev/frames/ref-$n.png"
  ours=$(ls "$P"/lookdev/frames/element-*$i.png | head -1)
  cp "$ours" "$P/lookdev/frames/ours-$n.png"
  python3 "$HERE/measure-look.py" --side "$P/lookdev/frames/ref-$n.png" "$P/lookdev/frames/ours-$n.png" "$P/lookdev/compare-$n.png"
  { echo "=== $n (t=$t s)"; python3 "$HERE/measure-look.py" --compare "$P/lookdev/frames/ref-$n.png" "$P/lookdev/frames/ours-$n.png"; } >> "$P/lookdev/look-table.txt"
done
cat "$P/lookdev/look-table.txt"
