#!/bin/bash
cd /home/user/Toma/hud-planet && npx remotion render LookDev-hud-planet lookdev/ours --sequence --image-format=png --scale=0.5 --gl=angle --log=error >/dev/null 2>&1 && python3 -I /home/user/Toma/scripts/lookdev-compare.py /home/user/work/refs/refB.mp4 4,45,240 lookdev/ours lookdev "$@"
