#!/usr/bin/env bash
# lookdev.sh <project-dir> <composition> <ref.mp4> <t0,t1,t2 seconds> <outdir> [skip]
# Renders the LookDev stills, extracts the matching reference frames, writes
# compare-<moment>.png and a measure table per moment.
set -euo pipefail
proj=$1; comp=$2; ref=$3; times=$4; out=$5; skip=${6:-}
here=$(cd "$(dirname "$0")" && pwd)
mkdir -p "$out/frames"
(cd "$proj" && npx remotion render "$comp" "$out/frames" --sequence --image-format=png --scale=0.5 --gl=angle --log=error >/dev/null)
names=(start middle end)
i=0
for t in ${times//,/ }; do
  n=${names[$i]}
  ffmpeg -v error -y -ss "$t" -i "$ref" -frames:v 1 "$out/frames/ref-$n.png"
  f=$(ls "$out/frames"/element-*.png | sort | sed -n "$((i+1))p")
  cp "$f" "$out/frames/mine-$n.png"
  python3 "$here/compare.py" "$out/frames/ref-$n.png" "$out/frames/mine-$n.png" "$out/compare-$n.png"
  echo "=== $n (t=$t s)"
  python3 "$here/measure-look.py" --compare "$out/frames/ref-$n.png" "$out/frames/mine-$n.png" ${skip:+--skip "$skip"}
  i=$((i+1))
done
