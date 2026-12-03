#!/usr/bin/env bash
# Render the 3 LookDev stills (1080p) and compare each to its reference frame.
# Usage: [SKIP=measure1,measure2] scripts/lookdev.sh <dir-with-ref-start.png,ref-middle.png,ref-peak.png> [mask]
set -euo pipefail
REFDIR="$1"; MASK="${2:-285,170,480,262}"; SKIP="${SKIP:-}"; NAME=$(node -p "require('./package.json').name")
mkdir -p lookdev
for m in start middle peak; do
  npx remotion still "LookDev-$NAME-$m" "lookdev/ours-$m.png" --scale=0.5 --gl=angle --log=error >/dev/null
done
for m in start middle peak; do
  python3 scripts/lookdev-compare.py "$REFDIR/ref-$m.png" "lookdev/ours-$m.png" "lookdev/compare-$m.png" \
    --mask "$MASK" --skip "$SKIP" --label "$m" --json "lookdev/compare-$m.json" | grep -v " ok$"
done
