#!/bin/bash
# usage: lookdev-B.sh roundN
set -e
cd /home/user/Toma/microbe-drift
npx remotion render LookDev-microbe-drift lookdev/$1 --frames=0-2 --image-format=png --scale=0.5 --gl=angle --sequence 2>&1 | grep -iE "error|rendered 3" || true
python3 /home/user/Toma/work/scripts/compare.py /home/user/Toma/work/refs/B.mp4 0,3.5,6 lookdev/$1/element-0.png,lookdev/$1/element-1.png,lookdev/$1/element-2.png lookdev/$1 start,mid,peak
