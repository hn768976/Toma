#!/usr/bin/env bash
# Render the 3 LookDev stills, build side-by-sides and print the look table vs the reference.
set -e
cd "$(dirname "$0")/.."
mkdir -p lookdev  # lookdev/ref/{start,middle,peak}.png = reference frames (not shipped)
REFW=${REFW:-600}
for m in start middle peak; do
  npx remotion still LookDev-$m lookdev/ours-$m.png --scale=0.5 --gl=angle >/dev/null 2>&1
  # measure what ships: pass the still through the final H.264 CRF16 yuv420p encode
  ffmpeg -v error -y -i lookdev/ours-$m.png -c:v libx264 -crf 16 -pix_fmt yuv420p -f mp4 /tmp/lookdev-$$.mp4
  ffmpeg -v error -y -i /tmp/lookdev-$$.mp4 -frames:v 1 lookdev/ours-$m-enc.png
  python3 scripts/compare.py lookdev/ref/$m.png lookdev/ours-$m-enc.png lookdev/compare-$m.png
done
python3 scripts/measure-look.py lookdev/ref/{start,middle,peak}.png --width $REFW --exclude "${EXCLUDE:-}" --json lookdev/ref.json >/dev/null
python3 scripts/measure-look.py lookdev/ours-{start,middle,peak}-enc.png --width $REFW --exclude "${EXCLUDE:-}" --json lookdev/ours.json >/dev/null
python3 scripts/measure-look.py --compare lookdev/ref.json lookdev/ours.json --skip "${SKIP:-}"
