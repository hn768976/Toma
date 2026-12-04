#!/usr/bin/env bash
# lookdev.sh <project-dir> <reference.mp4> [suffix]
# Renders the LookDev composition's 3 stills (1080p), extracts the same moments from the
# reference, measures both with measure-look.py and writes lookdev/compare-<moment>.png.
set -euo pipefail
P=$(cd "$1" && pwd); REF=$(realpath "$2"); SUF=${3:-}
HERE=$(cd "$(dirname "$0")" && pwd)
MOMENTS=(start middle peak)
# composition frames of the three moments (must match LOOKDEV_MOMENTS in src/scenes/LookDev.tsx)
FR=$(grep -o 'LOOKDEV_MOMENTS = \[[0-9, ]*\]' "$P/src/scenes/LookDev.tsx" | grep -o '[0-9, ]*\]' | tr -d '] ')
IFS=, read -r -a F <<< "$FR"
mkdir -p "$P/lookdev/frames"
cd "$P"
npx remotion render LookDev lookdev/frames --sequence --image-format=png --scale=0.5 --gl=angle --log=error >/dev/null
for i in 0 1 2; do
  m=${MOMENTS[$i]}
  t=$(python3 -c "print(${F[$i]}/30)")
  ffmpeg -v error -y -ss "$t" -i "$REF" -frames:v 1 "lookdev/frames/ref-$m.png"
  cp "$(ls lookdev/frames/element-*.png | sort | sed -n "$((i+1))p")" "lookdev/frames/ours-$m$SUF.png"
  python3 "$HERE/side-by-side.py" "lookdev/frames/ref-$m.png" "lookdev/frames/ours-$m$SUF.png" "lookdev/compare-$m$SUF.png" --labels
done
python3 "$HERE/measure-look.py" --json lookdev/ref.json lookdev/frames/ref-{start,middle,peak}.png >/dev/null
python3 "$HERE/measure-look.py" --json lookdev/ours$SUF.json lookdev/frames/ours-{start,middle,peak}$SUF.png >/dev/null
python3 "$HERE/measure-look.py" --compare lookdev/ref.json lookdev/ours$SUF.json
