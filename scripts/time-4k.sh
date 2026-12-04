#!/bin/bash
# 4K per-frame render time: (time of a 60-frame render - time of a 30-frame render) / 30, which cancels bundling and start-up.
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
BX=${REMOTION_BROWSER:-/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell}
for p in ribbed-curtain neon-tubes; do
  for n in 30 60; do
    s=$(date +%s.%N)
    (cd "$ROOT/$p" && npx remotion render V1-$p /tmp/t4k-$p-$n.mp4 --frames=0-$((n-1)) --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p --browser-executable=$BX --log=error)
    e=$(date +%s.%N); eval "t$n=$(python3 -c "print($e-$s)")"
    rm -f /tmp/t4k-$p-$n.mp4
  done
  echo "$p 4K: $(python3 -c "print(round(($t60-$t30)/30,2))") s/frame (30f: $(python3 -c "print(round($t30,1))") s, 60f: $(python3 -c "print(round($t60,1))") s)"
done
