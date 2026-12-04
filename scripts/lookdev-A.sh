#!/bin/bash
cd /home/user/Toma/led-wave-grid && npx remotion render LookDev-led-wave-grid lookdev/ours --sequence --image-format=png --scale=0.5 --gl=angle --log=error >/dev/null 2>&1 && python3 -I /home/user/Toma/scripts/lookdev-compare.py /home/user/work/refs/refA.mp4 60,186,549 lookdev/ours lookdev "$@"
