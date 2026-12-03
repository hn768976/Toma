#!/usr/bin/env bash
# post-check.sh <video.mp4> <ref-frames-dir (0001.png...)> <frames> <ref-duration-s> <out-dir>
# Step 8 A1-A5/A7/A8 for one final video: specs, decode, frame scan, contact sheet, seam, banding,
# look over time on 5 frames (0, 1/4, 1/2, 3/4, last) against the same reference moments, and the
# 3 review frames (start, middle, end) for the visual sub-agent.
set -euo pipefail
V=$1; R=$2; N=$3; D=$4; O=$5
here=$(cd "$(dirname "$0")" && pwd)
name=$(basename "$V" .mp4)
mkdir -p "$O/$name/frames" "$O/$name/ref"
python3 "$here/verify-video.py" "$V" "$N" "$D" "$O/$name" > /dev/null
for f in 0 $((N/4)) $((N/2)) $((3*N/4)) $((N-1)); do
  ffmpeg -v error -y -i "$V" -vf "select='eq(n\,$f)'" -vsync 0 -frames:v 1 "$O/$name/frames/$(printf %04d $f).png"
  cp "$R/$(printf %04d $((f+1))).png" "$O/$name/ref/$(printf %04d $f).png"
done
python3 "$here/measure-look.py" "$O/$name"/ref/*.png --json "$O/$name/look-ref.json" > /dev/null
python3 "$here/measure-look.py" "$O/$name"/frames/*.png --json "$O/$name/look-ours.json" > /dev/null
