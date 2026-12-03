#!/usr/bin/env bash
# ZIP test: extract into a fresh folder, npm ci, render one 4K frame of every composition.
#   qc/ziptest.sh <project.zip> <short-name> <frame>
# (In this container only, Chrome comes from the pre-installed headless shell because the
#  Remotion browser download host is not reachable: BX below.)
set -uo pipefail
Z=$(realpath "$1"); N=$2; F=$3
BX=${BX:-/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell}
T=$(mktemp -d /tmp/ziptest-XXXX); cd "$T" && unzip -q "$Z" && cd "$N" || exit 1
echo "extracted to $T/$N"; s=$(date +%s)
npm ci --no-audit --no-fund --loglevel=error >npm.log 2>&1 && echo "npm ci OK ($(( $(date +%s)-s )) s)" || { echo "npm ci FAILED"; tail -20 npm.log; exit 1; }
npx tsc --noEmit && echo "typecheck OK"
for C in $(npx remotion compositions --browser-executable=$BX -q 2>/dev/null | tail -1); do
  fr=$F; [[ $C == LookDev || $C == LoopCheck* ]] && fr=0
  s=$(date +%s.%N)
  npx remotion still $C out/$C.png --frame=$fr --scale=1 --gl=angle --browser-executable=$BX --log=error >/dev/null 2>err.log \
    && echo "$C frame $fr: $(python3 -c "from PIL import Image; print(Image.open('out/$C.png').size)") in $(printf %.1f $(echo "$(date +%s.%N) - $s" | bc)) s" \
    || { echo "$C FAILED"; cat err.log; }
done
