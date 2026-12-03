#!/usr/bin/env bash
# Loop + determinism check for one composition (run from the project folder).
#   qc/loop_det.sh <project-dir> <V1|V2> <composition-id> <middle-frame> <workdir>
# Loop: LoopCheck-<V> frame 0 renders frame N (one past the last), frame 1 renders frame 0;
#       the two PNGs must be pixel-identical.
# Determinism: a cold `remotion still` of the middle frame must be byte-identical (decoded pixels)
#       to the same frame taken from an image-sequence render of a range around it.
set -euo pipefail
P=$1; V=$2; C=$3; M=$4; W=$5
BX=${BX:-/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell}
mkdir -p "$W"; rm -rf "$W"/loop "$W"/seq; cd "$P"
npx remotion render LoopCheck-$V "$W/loop" --sequence --image-format=png --scale=0.5 --gl=angle --browser-executable=$BX --log=error >/dev/null
npx remotion still $C "$W/cold.png" --frame=$M --scale=0.5 --gl=angle --browser-executable=$BX --log=error >/dev/null
npx remotion render $C "$W/seq" --sequence --image-format=png --frames=$((M-3))-$((M+3)) --scale=0.5 --gl=angle --browser-executable=$BX --log=error >/dev/null
python3 - "$W" "$M" <<'PY'
import sys, glob, hashlib, numpy as np
from PIL import Image
w, m = sys.argv[1], int(sys.argv[2])
L = sorted(glob.glob(w + "/loop/*.png"))
a, b = (np.asarray(Image.open(p).convert("RGB")) for p in L[:2])
print("loop: frame N vs frame 0 identical:", bool((a == b).all()), "max diff", int(np.abs(a.astype(int) - b).max()))
seq = [p for p in sorted(glob.glob(w + "/seq/*.png")) if p.rstrip(".png").endswith(str(m))][0]
c, s = (np.asarray(Image.open(p).convert("RGB")) for p in (w + "/cold.png", seq))
h = lambda x: hashlib.sha256(x.tobytes()).hexdigest()[:16]
print("determinism: cold", h(c), "sequence", h(s), "identical:", bool((c == s).all()))
PY
