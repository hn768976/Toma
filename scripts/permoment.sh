#!/bin/bash
# permoment.sh <dir with frames/> <refdir> <moments...> : key measures per moment
D=$1; R=$2; shift 2; i=1
for m in "$@"; do f=$(ls $D/frames | sort | sed -n "${i}p"); i=$((i+1))
python3 "$(dirname "$0")/measure-look.py" --compare $R/ref-$m.png $D/frames/$f ${MEASURE_ARGS:-} | grep -E "mean_lum|lum_p1 |lum_p5 |p50|p95|above|below|mean_sat|hue_|detail|grain" | awk -v m=$m '{printf "%-7s %-14s %9s %9s %8s %s\n", m,$1,$3,$5,$6,$7$8}'; done
