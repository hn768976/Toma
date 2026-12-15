#!/usr/bin/env bash
# usage: v1v2.sh <v1.mp4> <v2.mp4> <out.png>   V1 (left) vs V2 (right) at start, middle, end
set -e
V1=$1; V2=$2; O=$3; T=$(mktemp -d)
D=$(ffprobe -v error -show_entries format=duration -of csv=p=0 $V1)
for i in 0 1 2; do
  t=$(python3 -c "d=$D; print([0.0, d/2, d-0.1][$i])")
  ffmpeg -v error -y -ss $t -i $V1 -frames:v 1 -vf scale=640:-2 $T/a$i.png
  ffmpeg -v error -y -ss $t -i $V2 -frames:v 1 -vf scale=640:-2 $T/b$i.png
done
python3 - $T $O <<'PY'
import sys
from PIL import Image
T,O=sys.argv[1],sys.argv[2]
o=Image.new('RGB',(1288,360*3+8),(255,255,255))
for i in range(3):
  o.paste(Image.open(f'{T}/a{i}.png'),(0,i*364)); o.paste(Image.open(f'{T}/b{i}.png'),(648,i*364))
o.save(O)
PY
