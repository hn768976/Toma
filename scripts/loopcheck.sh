#!/usr/bin/env bash
# Loop check: the frame after the last (frame N, via frameOverride) must equal frame 0 pixel for pixel.
# Usage (from a project dir): ../scripts/loopcheck.sh COMPOSITION N OUTDIR
set -euo pipefail
COMP=$1; N=$2; OUT=$3
mkdir -p "$OUT"
npx remotion still "$COMP" "$OUT/$COMP-f0.png" --frame=0 --scale=0.5 --gl=angle --log=error
npx remotion still "$COMP" "$OUT/$COMP-fN.png" --frame=0 --props="{\"frameOverride\": $N}" --scale=0.5 --gl=angle --log=error
python3 - "$OUT/$COMP-f0.png" "$OUT/$COMP-fN.png" <<'PY'
import sys, numpy as np
from PIL import Image
a = np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(int); b = np.asarray(Image.open(sys.argv[2]).convert('RGB')).astype(int)
d = np.abs(a - b)
print(f'LOOP {"PASS" if d.max() == 0 else "FAIL"} frame N vs frame 0: max_diff={d.max()} differing_px={(d.max(axis=2) > 0).sum()}')
PY
