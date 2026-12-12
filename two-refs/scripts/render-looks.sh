#!/bin/bash
# usage: render-looks.sh <project-dir> <prefix A|B> ; renders the 3 LookDev stills at 1080p into lookdev/mine
cd "$1" || exit 1
for m in start middle peak; do
  npx remotion still LookDev-$m ../lookdev/mine/$2_$m.png --scale=0.5 --gl=angle --browser-executable=/opt/pw-browsers/chromium >/dev/null 2>&1 || echo "FAIL $m"
done
