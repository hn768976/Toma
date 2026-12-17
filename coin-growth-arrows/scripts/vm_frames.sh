#!/usr/bin/env bash
# Extract start/middle/end frames of a reference and a render for the visual-match check.
# Usage: scripts/vm_frames.sh <ref.mp4> <render.mp4> <outdir> <t1> <t2> <t3>
set -e
ref=$1; vid=$2; out=$3; shift 3
mkdir -p "$out"
i=1
for t in "$@"; do
  ffmpeg -v error -y -ss "$t" -i "$ref" -frames:v 1 -vf scale=960:-2 "$out/set1-frame$i.png"
  ffmpeg -v error -y -ss "$t" -i "$vid" -frames:v 1 -vf scale=960:-2 "$out/set2-frame$i.png"
  i=$((i+1))
done
