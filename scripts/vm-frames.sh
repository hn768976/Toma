#!/usr/bin/env bash
# vm-frames.sh <ref.mp4> <mine.mp4> <outdir>  — start / middle / end frames of both, 960 px wide
set -euo pipefail
ref="$1"; mine="$2"; out="$3"; mkdir -p "$out"
d=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$mine")
i=1
for t in 0 $(echo "$d / 2" | bc -l) $(echo "$d - 0.1" | bc -l); do
  ffmpeg -v error -y -ss "$t" -i "$ref"  -frames:v 1 -vf scale=960:-2 "$out/ref-$i.png"
  ffmpeg -v error -y -ss "$t" -i "$mine" -frames:v 1 -vf scale=960:-2 "$out/mine-$i.png"
  i=$((i + 1))
done
ls "$out"
