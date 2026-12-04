#!/usr/bin/env bash
# Render the 3 look-dev moments and compare them with the reference frames.
# usage: scripts/lookdev.sh [palette] [scale]
set -e
cd "$(dirname "$0")/.."
LOCAL=/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell
[ -z "$REMOTION_BROWSER_EXECUTABLE" ] && [ -x "$LOCAL" ] && export REMOTION_BROWSER_EXECUTABLE=$LOCAL
PAL=${1:-v1}; SCALE=${2:-0.5}
for i in 0 1 2; do
  npx remotion still LookDev-cube-tile-tunnel lookdev/mine-$i.png --scale=$SCALE --gl=angle \
    --props="{\"moment\":$i,\"version\":\"$PAL\"}" --log=error >/dev/null
done
M=(0 120 180); N=(start middle peak)
for i in 0 1 2; do python3 scripts/measure-look.py --compare lookdev/ref/ref-${M[$i]}.png lookdev/mine-$i.png lookdev/compare-${N[$i]}.png >/dev/null; done
python3 scripts/measure-look.py lookdev/ref/ref-${M[0]}.png lookdev/ref/ref-${M[1]}.png lookdev/ref/ref-${M[2]}.png --json lookdev/ref.json >/dev/null
python3 scripts/measure-look.py lookdev/mine-0.png lookdev/mine-1.png lookdev/mine-2.png --json lookdev/mine.json > /dev/null
python3 - <<'PY'
import json
r=json.load(open('lookdev/ref.json'))['mean']; m=json.load(open('lookdev/mine.json'))['mean']
for k in r:
    d = m[k]-r[k]; rel = d/abs(r[k])*100 if abs(r[k])>1e-6 else float('nan')
    print(f"{k:22s} ref {r[k]:9.3f}  mine {m[k]:9.3f}  diff {d:+9.3f} ({rel:+6.1f}%)")
PY
