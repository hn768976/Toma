#!/usr/bin/env bash
# Renders the LookDev composition (3 key moments) at 1080p and compares each
# still with the matching reference frame: numbers + lookdev/compare-<frame>.png
# Usage: scripts/lookdev.sh <LookDevCompositionId> <ref.mp4> "<frame> <frame> <frame>"
set -euo pipefail
COMP=$1; REF=$2; FRAMES=($3)
cd "$(dirname "$0")/.."
mkdir -p lookdev/ref out/lookdev
npx remotion render "$COMP" out/lookdev --sequence --image-format=png --scale=0.5 --gl=angle --log=error >/dev/null
i=0
for f in "${FRAMES[@]}"; do
  [ -f lookdev/ref/ref-$f.png ] || ffmpeg -v error -y -i "$REF" -vf "select=eq(n\,$f)" -frames:v 1 lookdev/ref/ref-$f.png
  echo "== moment $i (frame $f)"
  python3 -I scripts/measure-look.py lookdev/ref/ref-$f.png out/lookdev/element-$i.png --compare-out lookdev/compare-$f.png ${SKIP:+--skip $SKIP} | grep -E "${GREP:-XX|out-of}" || true
  i=$((i+1))
done
