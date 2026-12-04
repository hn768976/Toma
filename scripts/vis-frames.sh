#!/bin/bash
# vis-frames.sh REF.mp4 MINE.mp4 OUTDIR t1 t2 t3  -> OUTDIR/{reference,attempt}-{1,2,3}.png at 960 px wide
set -e
ref=$1; mine=$2; out=$3; shift 3
mkdir -p "$out"
i=1
for t in "$@"; do
  ffmpeg -v error -y -ss "$t" -i "$ref" -frames:v 1 -vf scale=960:-2 "$out/set1-frame$i.png"
  ffmpeg -v error -y -ss "$t" -i "$mine" -frames:v 1 -vf scale=960:-2 "$out/set2-frame$i.png"
  i=$((i+1))
done
