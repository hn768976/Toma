#!/usr/bin/env bash
# vm_frames.sh <ref.mp4> <mine.mp4> <nframes> <outdir> : start / middle / end frames of both
set -e
R="$1"; M="$2"; N="$3"; O="$4"; mkdir -p "$O"
i=1; for f in 0 $((N/2)) $((N-1)); do
  ffmpeg -v error -y -i "$R" -vf "select=eq(n\,$f),scale=960:540" -frames:v 1 "$O/ref-$i.png"
  ffmpeg -v error -y -i "$M" -vf "select=eq(n\,$f),scale=960:540" -frames:v 1 "$O/attempt-$i.png"
  i=$((i+1)); done
