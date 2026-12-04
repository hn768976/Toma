#!/usr/bin/env bash
# zip-test.sh <zip> <comp1> <comp2>
# Extracts the ZIP into a fresh folder, runs `npm ci`, and renders one 4K frame of each
# composition with the README's still command. Prints timings and the frame sizes.
set -euo pipefail
zipf=$(realpath "$1"); shift
dir=$(mktemp -d /tmp/ziptest.XXXX)
cd "$dir"
unzip -q "$zipf"
cd "$(ls)"
s=$(date +%s); npm ci --no-audit --no-fund --loglevel=error >/dev/null; echo "npm ci: $(( $(date +%s) - s )) s"
for c in "$@"; do
  s=$(date +%s.%N)
  npx remotion still "$c" "out/$c-f76-4k.png" --frame=76 --scale=1 --gl=angle --log=error
  e=$(date +%s.%N)
  python3 -c "
from PIL import Image; im=Image.open('out/$c-f76-4k.png'); print('$c', im.size, 'still (incl. bundling + browser start): %.1f s' % ($e-$s))"
done
# 4K per-frame estimate: render 1 and 11 frames of the first composition; per frame = difference / 10
c=$1
s=$(date +%s.%N); npx remotion render "$c" out/t1.mp4 --frames=76-76 --scale=1 --gl=angle --codec=h264 --crf=16 --pixel-format=yuv420p --log=error; m=$(date +%s.%N)
npx remotion render "$c" out/t11.mp4 --frames=70-80 --scale=1 --gl=angle --codec=h264 --crf=16 --pixel-format=yuv420p --log=error; e=$(date +%s.%N)
python3 -c "print('4K per frame (render of 11 frames minus 1 frame, /10): %.2f s' % ((($e-$m)-($m-$s))/10))"
echo "folder: $PWD"
