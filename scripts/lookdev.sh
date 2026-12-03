#!/usr/bin/env bash
# lookdev.sh <project-dir> <LookDev-composition-id> <ref-frames-dir> <out-dir> name:frame name:frame name:frame
# Renders the 3 look-dev moments at 1080p, writes reference|ours|diff images and look measures.
set -euo pipefail
P=$1; COMP=$2; REF=$3; OUT=$4; shift 4; names=(); M=(); for a in "$@"; do names+=("${a%%:*}"); M+=("${a##*:}"); done
HERE=$(cd "$(dirname "$0")" && pwd)
mkdir -p "$OUT"
( cd "$P" && npx remotion render "$COMP" "$OUT/frames" --sequence --image-format=png --scale=0.5 --gl=angle --log=error >/dev/null )
for i in 0 1 2; do
  f=$(ls "$OUT/frames" | sort | sed -n "$((i+1))p")
  r=$(printf "%s/%04d.png" "$REF" $((M[i]+1)))
  python3 "$HERE/compare.py" "$r" "$OUT/frames/$f" "$OUT/compare-${names[$i]}.png" "${names[$i]} (ref frame ${M[$i]})"
  cp "$r" "$OUT/ref-${names[$i]}.png"; cp "$OUT/frames/$f" "$OUT/ours-${names[$i]}.png"
done
python3 "$HERE/measure-look.py" $(for n in "${names[@]}"; do echo "$OUT/ref-$n.png"; done) --json "$OUT/look-ref.json" > /dev/null
python3 "$HERE/measure-look.py" $(for n in "${names[@]}"; do echo "$OUT/ours-$n.png"; done) --json "$OUT/look-ours.json" > /dev/null
python3 "$HERE/look-diff.py" "$OUT/look-ref.json" "$OUT/look-ours.json"
