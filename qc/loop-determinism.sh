#!/usr/bin/env bash
# Loop + determinism proof for one composition (1080p, same settings as the finals).
# usage: qc/loop-determinism.sh <project-dir> <CompositionId> <LookDevStillId> '<lookdev props json without frame>' <durationInFrames>
#  - loop: LookDev still at frame N (one past the end) must equal frame 0 pixel for pixel
#  - determinism: frame N/2 rendered cold (one still) must equal the same frame from a
#    multi-frame sequence render (warm GL state, several tabs) byte for byte (decoded pixels)
set -e
LOCAL=/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell
[ -z "$REMOTION_BROWSER_EXECUTABLE" ] && [ -x "$LOCAL" ] && export REMOTION_BROWSER_EXECUTABLE=$LOCAL
PROJ=$1; COMP=$2; STILL=$3; PROPS=$4; N=$5
OUT=$(cd "$(dirname "$0")" && pwd)/out/$COMP
mkdir -p "$OUT"
cd "$PROJ"
MID=$((N / 2))
P0=$(python3 -c "import json,sys; p=json.loads(sys.argv[1]); p['frame']=0; print(json.dumps(p))" "$PROPS")
PN=$(python3 -c "import json,sys; p=json.loads(sys.argv[1]); p['frame']=$N; print(json.dumps(p))" "$PROPS")
npx remotion still "$STILL" "$OUT/loop-f0.png" --scale=0.5 --gl=angle --props="$P0" --log=error >/dev/null
npx remotion still "$STILL" "$OUT/loop-f$N.png" --scale=0.5 --gl=angle --props="$PN" --log=error >/dev/null
npx remotion still "$COMP" "$OUT/cold-f$MID.png" --frame=$MID --scale=0.5 --gl=angle --log=error >/dev/null
rm -rf "$OUT/seq"
npx remotion render "$COMP" "$OUT/seq" --sequence --image-format=png --frames=$((MID - 20))-$MID --scale=0.5 --gl=angle --log=error >/dev/null
SEQ=$(ls "$OUT/seq"/*.png | sort | tail -1)
python3 - "$OUT/loop-f0.png" "$OUT/loop-f$N.png" "$OUT/cold-f$MID.png" "$SEQ" <<'PY'
import sys, numpy as np
from PIL import Image
a, b, c, d = [np.asarray(Image.open(p).convert("RGB")) for p in sys.argv[1:5]]
print("loop  frame N == frame 0      :", bool((a == b).all()), "max diff", int(np.abs(a.astype(int) - b).max()), a.shape)
print("determinism cold == sequence  :", bool((c == d).all()), "max diff", int(np.abs(c.astype(int) - d).max()), sys.argv[4].split("/")[-1])
PY
