#!/bin/bash
# make-strips.sh <ref.mp4> <video.mp4> <outprefix> : 3 frames (start, middle, end) of each, stacked vertically at 1280x720 each
for kind in ref mine; do
  src=$2; [ $kind = ref ] && src=$1
  dur=$(ffprobe -v error -show_entries format=duration -of csv=p=0 $1)
  for i in 0 1 2; do
    t=$(python3 -c "d=$dur; print([0.4,d/2,d-0.6][$i])")
    ffmpeg -v error -y -ss $t -i $src -frames:v 1 -vf scale=1280:720:flags=lanczos /tmp/claude-0/s/514335701866/scratchpad/_f$i.png
  done
  ffmpeg -v error -y -i /tmp/claude-0/s/514335701866/scratchpad/_f0.png -i /tmp/claude-0/s/514335701866/scratchpad/_f1.png -i /tmp/claude-0/s/514335701866/scratchpad/_f2.png -filter_complex vstack=inputs=3 $3-$kind.png
done
