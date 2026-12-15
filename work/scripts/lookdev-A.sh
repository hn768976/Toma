#!/bin/bash
# usage: lookdev-A.sh roundN
set -e
cd /home/user/Toma/robot-holotable
npx remotion render LookDev-robot-holotable lookdev/$1 --frames=0-2 --image-format=png --scale=0.5 --gl=angle --sequence 2>&1 | grep -iE "error|rendered 3|warn" | grep -v -i memory || true
python3 /home/user/Toma/work/scripts/compare.py /home/user/Toma/work/refs/A.mp4 0,5,8.5 lookdev/$1/element-0.png,lookdev/$1/element-1.png,lookdev/$1/element-2.png lookdev/$1 start,mid,peak
cd lookdev/$1 && for n in start mid peak; do python3 -c "
from PIL import Image; im=Image.open('compare-$n.png'); im.crop((0,0,1920,540)).save('pair-$n.png')"; done
