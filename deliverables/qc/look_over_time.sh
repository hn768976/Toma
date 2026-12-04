#!/bin/bash
# usage: look_over_time.sh <video> <reference> <measure-look.py> <outdir> <label> "<f1 f2 f3 f4 f5>"
V=$1; R=$2; M=$3; O=$4; L=$5; F=($6)
mkdir -p $O/frames
for f in "${F[@]}"; do
  ffmpeg -v error -y -i "$V" -vf "select=eq(n\,$f)" -frames:v 1 $O/frames/$L-$f.png
  ffmpeg -v error -y -i "$R" -vf "select=eq(n\,$f)" -frames:v 1 $O/frames/ref-$L-$f.png
  n=$(python3 -I $M $O/frames/ref-$L-$f.png $O/frames/$L-$f.png --skip glow | grep -c "XX")
  printf "%s frame %s: out-of-tolerance %s\n" "$L" "$f" "$n"
done
