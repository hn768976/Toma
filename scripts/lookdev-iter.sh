#!/bin/bash
# lookdev-iter.sh <project-dir> <comp> <outdir> <refdir> <moments...>
# renders the LookDev still composition, builds side-by-sides and the look table
set -e
P=$1; C=$2; O=$3; R=$4; shift 4
mkdir -p "$O"
( cd "$P" && npx remotion render "$C" "$O/frames" --frames=0-$(( $# - 1 )) --image-format=png --scale=0.5 --gl=angle --sequence --log=error ${BX:-} )
refs=(); outs=(); i=0
for m in "$@"; do
  f=$(ls "$O/frames" | sort | sed -n "$((i+1))p")
  python3 "$(dirname "$0")/sbs.py" "$R/ref-$m.png" "$O/frames/$f" "$O/compare-$m.png" "$m"
  refs+=("$R/ref-$m.png"); outs+=("$O/frames/$f"); i=$((i+1))
done
python3 "$(dirname "$0")/measure-look.py" --compare "$(IFS=,; echo "${refs[*]}")" "$(IFS=,; echo "${outs[*]}")" ${MEASURE_ARGS:-}
