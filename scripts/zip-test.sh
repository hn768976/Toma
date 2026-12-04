#!/bin/bash
# QC A9: extract each project ZIP into a fresh folder, npm ci, render one 4K frame of each comp.
# Prints the wall time of each 4K still (used as the 4K per-frame estimate in the READMEs).
set -e
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
T=${ZIPTEST_DIR:-/tmp/ziptest}
BX=${REMOTION_BROWSER:-/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell}
rm -rf "$T"; mkdir -p "$T"
for p in ribbed-curtain neon-tubes; do
  mkdir "$T/$p"; (cd "$T/$p" && unzip -q "$ROOT/deliverables/$p-project.zip")
  echo "== $p: npm ci"; (cd "$T/$p" && npm ci --no-audit --no-fund --loglevel=error >/dev/null 2>&1 && echo "npm ci ok")
  for c in V1 V2; do
    s=$(date +%s.%N)
    (cd "$T/$p" && npx remotion still $c-$p out/$c-4k.png --frame=150 --scale=1 --gl=angle --browser-executable=$BX --log=error)
    e=$(date +%s.%N)
    dim=$(python3 -c "from PIL import Image; print('x'.join(map(str, Image.open('$T/$p/out/$c-4k.png').size)))")
    echo "$c-$p 4K still: $dim in $(python3 -c "print(round($e-$s,1))") s"
  done
  # 4K per-frame estimate: 60-frame 4K render of V1, with the 30-frame one subtracted (removes bundling/startup)
  for n in 30 60; do
    s=$(date +%s.%N)
    (cd "$T/$p" && npx remotion render V1-$p out/t$n.mp4 --frames=0-$((n-1)) --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p --browser-executable=$BX --log=error)
    e=$(date +%s.%N); eval "t$n=$(python3 -c "print($e-$s)")"
  done
  echo "$p 4K: $(python3 -c "print(round(($t60-$t30)/30,2))") s/frame (60f: $(python3 -c "print(round($t60,1))") s)"
done
