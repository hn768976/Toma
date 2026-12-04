#!/bin/bash
# render LookDev frame(s) of ticker-table and build comparisons. usage: lookdevA.sh [scale] [frames...]
set -e
HS=/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell
SCALE=${1:-0.5}; shift || true
FRAMES=${@:-0}
cd /home/user/Toma/ticker-table
TIMES=(0 4.4 7.6)
for f in $FRAMES; do
  npx remotion still LookDev-ticker-table lookdev/ld-$f.png --frame=$f --scale=$SCALE --gl=angle --browser-executable=$HS --log=error
  python3 /home/user/Toma/scripts/compare.py /home/user/Toma/refs/refB.mp4 ${TIMES[$f]} lookdev/ld-$f.png lookdev/compare-$f.png
done
