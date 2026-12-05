#!/usr/bin/env bash
# render-final.sh <project-dir> <CompositionId> <out.mp4>  — step-6 render command, timed.
set -euo pipefail
cd "$1"
s=$(date +%s.%N)
npx remotion render "$2" "$3" --codec=h264 --scale=0.5 --gl=angle --crf=16 --pixel-format=yuv420p --log=error
e=$(date +%s.%N)
echo "$2 $(echo "$e - $s" | bc) s" >> /home/user/Toma/qc/render-times.txt
