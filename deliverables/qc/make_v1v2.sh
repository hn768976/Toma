#!/bin/bash
# V1 (top row) vs V2 (bottom row) at four moments, for the distinctness check.
# usage: make_v1v2.sh <deliverables dir>
set -e
D=$1
for p in rating-dashboard hud-alert; do
  if [ $p = rating-dashboard ]; then a=01; b=02; F="0 130 260 389"; else a=03; b=04; F="0 100 200 299"; fi
  args=(); for v in $a-V1-$p $b-V2-$p; do for f in $F; do args+=(-i "$D/$v.mp4"); done; done
  filt=""; i=0
  for v in 1 2; do for f in $F; do filt+="[$i:v]select=eq(n\,$f),scale=480:270,setpts=PTS-STARTPTS[s$i];"; i=$((i+1)); done; done
  ffmpeg -v error -y "${args[@]}" -filter_complex "${filt}[s0][s1][s2][s3][s4][s5][s6][s7]xstack=inputs=8:layout=0_0|w0_0|w0+w1_0|w0+w1+w2_0|0_h0|w0_h0|w0+w1_h0|w0+w1+w2_h0" -frames:v 1 $D/qc/v1-vs-v2-$p.png
done
