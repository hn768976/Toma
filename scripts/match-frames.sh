#!/usr/bin/env bash
# usage: match-frames.sh <ref.mp4> <ours.mp4> <out_dir>  -> ref-1..3.png, ours-1..3.png (start, middle, end)
set -e
R=$1; V=$2; O=$3; mkdir -p $O
D=$(ffprobe -v error -show_entries format=duration -of csv=p=0 $R)
for i in 1 2 3; do
  T=$(python3 -c "d=$D; print([0.0, d/2, d-0.15][$i-1])")
  ffmpeg -v error -y -ss $T -i $R -frames:v 1 -vf scale=960:-2 $O/ref-$i.png
  ffmpeg -v error -y -ss $T -i $V -frames:v 1 -vf scale=960:-2 $O/ours-$i.png
done
ls $O
