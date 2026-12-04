#!/bin/bash
# match-frames.sh VIDEO REFERENCE OUTDIR - 3 reference frames and 3 frames of ours (start, middle, end), 960 px wide
set -e
mkdir -p $3
i=1
for t in 0.0 5.0 9.9; do
  ffmpeg -v error -y -ss $t -i "$2" -frames:v 1 -vf scale=960:-2 $3/reference-$i.png
  ffmpeg -v error -y -ss $t -i "$1" -frames:v 1 -vf scale=960:-2 $3/attempt-$i.png
  i=$((i + 1))
done
