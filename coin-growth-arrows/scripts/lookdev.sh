#!/usr/bin/env bash
# Render the 3 LookDev stills of a project and compare each with its reference frame.
# Usage: scripts/lookdev.sh <project-dir> <prefix> <ref.mp4> <scale> name:frame [name:frame ...]
set -euo pipefail
proj=$1; prefix=$2; ref=$3; scale=$4; shift 4
root=$(cd "$(dirname "$0")/.." && pwd)
mkdir -p "$root/$proj/lookdev"
for nf in "$@"; do
  name=${nf%%:*}; frame=${nf##*:}
  (cd "$root/$proj" && npx remotion still "LookDev-$prefix-$name" "lookdev/attempt-$name.png" --scale="$scale" --gl=angle --log=error >/dev/null)
  t=$(python3 -c "print($frame/30)")
  echo "== $name (frame $frame, ${t}s)"
  python3 "$root/scripts/compare.py" --ref-video "$root/$ref" --time "$t" --img "$root/$proj/lookdev/attempt-$name.png" \
    --out "$root/$proj/lookdev/compare-$name.png" --json "$root/$proj/lookdev/compare-$name.json"
done
