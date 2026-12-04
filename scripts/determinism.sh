#!/bin/bash
# determinism.sh COMP FRAME OUTDIR [extra remotion flags]
# Renders FRAME cold (a fresh `remotion still`) and warm (as the last frame of a 30-frame
# sequence rendered in one browser tab, concurrency 1) and compares the decoded pixels byte for byte.
set -e
comp=$1; f=$2; out=$3; shift 3
mkdir -p "$out"
B="--scale=0.5 --gl=angle --browser-executable=${REMOTION_BROWSER:-/opt/pw-browsers/chromium_headless_shell}"
npx remotion still "$comp" "$out/cold.png" --frame=$f $B "$@" >/dev/null 2>&1
rm -rf "$out/warm"; npx remotion render "$comp" "$out/warm" --sequence --image-format=png --frames=$((f-29))-$f --concurrency=1 $B "$@" >/dev/null 2>&1
warm=$(ls "$out"/warm/*.png | sort | tail -1)
python3 - "$out/cold.png" "$warm" <<'PY'
import sys, hashlib, numpy as np
from PIL import Image
a = np.asarray(Image.open(sys.argv[1]).convert("RGBA")); b = np.asarray(Image.open(sys.argv[2]).convert("RGBA"))
same = a.shape == b.shape and a.tobytes() == b.tobytes()
print(f"cold {hashlib.sha256(a.tobytes()).hexdigest()[:16]}  warm {hashlib.sha256(b.tobytes()).hexdigest()[:16]}  identical={same}  maxdiff={int(np.abs(a.astype(int)-b.astype(int)).max()) if a.shape==b.shape else 'shape'}")
PY
