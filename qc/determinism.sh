#!/usr/bin/env bash
# determinism.sh <project-dir> <composition> <middle-frame> <outdir>
# Renders frame M cold (fresh browser, nothing rendered before it) and again as
# the last frame of a single-tab sequential render of frames 0..M, then compares
# the decoded pixels byte for byte.
set -e
P="$1"; COMP="$2"; M="$3"; OUT="$4"
mkdir -p "$OUT/seq-$COMP"
cd "$P"
npx remotion still "$COMP" "$OUT/cold-$COMP-$M.png" --frame="$M" --scale=0.5 --gl=angle --image-format=png >/dev/null 2>&1
npx remotion render "$COMP" "$OUT/seq-$COMP" --sequence --image-format=png --frames="0-$M" --concurrency=1 --scale=0.5 --gl=angle >/dev/null 2>&1
SEQ=$(ls "$OUT/seq-$COMP"/*.png | sort | tail -1)
python3 - "$OUT/cold-$COMP-$M.png" "$SEQ" <<'PY'
import sys, hashlib
import numpy as np
from PIL import Image
a = np.asarray(Image.open(sys.argv[1]).convert("RGB")); b = np.asarray(Image.open(sys.argv[2]).convert("RGB"))
same = a.shape == b.shape and a.tobytes() == b.tobytes()
print("cold", hashlib.sha256(a.tobytes()).hexdigest()[:16], "sequential", hashlib.sha256(b.tobytes()).hexdigest()[:16],
      "IDENTICAL" if same else f"DIFFERENT max|d|={int(np.abs(a.astype(int)-b.astype(int)).max())} differing={(a!=b).any(2).mean()*100:.3f}%")
PY
