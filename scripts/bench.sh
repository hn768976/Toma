#!/bin/bash
# bench.sh PROJECT_DIR COMP [FROM-TO]
# Renders the same 60-frame range at 1080p (--scale=0.5) and at 4K (--scale=1) with the final
# render settings and prints seconds per frame for each. Run on an otherwise idle machine.
set -euo pipefail
proj=$1; comp=$2; range=${3:-100-159}
n=$(( ${range#*-} - ${range%-*} + 1 ))
cd "$proj"; mkdir -p out/bench
for sc in 0.5 1; do
  s=$(date +%s.%N)
  npx remotion render "$comp" "out/bench/$comp-$sc.mp4" --frames="$range" --codec=h264 --scale=$sc --gl=angle --crf=16 --pixel-format=yuv420p --log=error >/dev/null 2>&1
  e=$(date +%s.%N)
  echo "$comp scale=$sc frames=$n total=$(echo "$e - $s" | bc) s per_frame=$(echo "scale=3; ($e - $s) / $n" | bc) s"
done
