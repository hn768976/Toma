#!/usr/bin/env bash
# Renders the three LookDev stills and compares them with the reference clip.
# Usage: ./lookdev.sh path/to/reference.mp4 [scale]
set -euo pipefail
REF=${1:?reference clip}
SCALE=${2:-0.5}
mkdir -p lookdev
for m in start middle peak; do
  npx remotion still LookDev-$m lookdev/ours-$m.png --scale=$SCALE --gl=angle --log=error >/dev/null
done
python3 ../scripts/lookdev-compare.py "$REF" lookdev start=0.5:lookdev/ours-start.png middle=6.5:lookdev/ours-middle.png peak=9.0:lookdev/ours-peak.png
