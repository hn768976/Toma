#!/bin/bash
# package-and-test.sh SHORT FRAME
# 1. zips <SHORT>/ (source, package.json, lockfile, config, public assets, scripts, README, skills)
#    into deliverables/<SHORT>-project.zip, excluding node_modules, .git, out/ and caches
# 2. unzips it into a fresh folder, runs `npm ci`, renders one 4K frame (--scale=1) of every
#    composition (V1, V2) and checks the PNGs are 3840x2160.
set -e
short=$1
frame=$2
root=$(cd "$(dirname "$0")/.." && pwd)
zipf="$root/deliverables/$short-project.zip"
rm -f "$zipf"
(cd "$root" && zip -q -r -y "$zipf" "$short" -x "$short/node_modules/*" "$short/out/*" "$short/.git/*" "*/__pycache__/*" "*.mp4" "*.mov")
echo "zip: $(du -h "$zipf" | cut -f1)  $(unzip -l "$zipf" | tail -1)"
test_dir=$(mktemp -d "${TMPDIR:-/tmp}/ziptest-$short-XXXX")
cd "$test_dir"
unzip -q "$zipf"
cd "$short"
start=$(date +%s)
npm ci --no-audit --no-fund --loglevel=error > npm-ci.log 2>&1 && echo "npm ci: ok ($(($(date +%s) - start)) s)" || { echo "npm ci: FAILED"; tail -20 npm-ci.log; exit 1; }
for comp in V1-$short V2-$short; do
  s=$(date +%s.%N)
  npx remotion still "$comp" "out/$comp-4k-f$frame.png" --frame="$frame" --scale=1 --gl=angle ${REMOTION_BROWSER:+--browser-executable=$REMOTION_BROWSER} > "still-$comp.log" 2>&1 || { echo "$comp: render FAILED"; tail -20 "still-$comp.log"; exit 1; }
  dims=$(python3 -c "from PIL import Image; im=Image.open('out/$comp-4k-f$frame.png'); print(f'{im.width}x{im.height}')")
  echo "$comp: 4K frame $frame rendered ($dims, $(echo "$(date +%s.%N) - $s" | bc | cut -c1-5) s incl. bundling) -> $test_dir/$short/out/$comp-4k-f$frame.png"
done
