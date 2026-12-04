#!/usr/bin/env bash
# Determinism + loop checks for one composition (run inside its project folder).
# usage: det_loop_check.sh <CompositionId> <variant v1|v2> <outdir>
#  1. warm: frames 100–150 rendered in sequence in ONE tab (concurrency 1); cold: `still --frame=150`
#     in a fresh browser. The two PNGs must be byte-identical.
#  2. loop: the frame after the last (t = 10 s, rendered as frame 0 with timeOverride) must equal
#     frame 0 pixel for pixel.
set -euo pipefail
ID=$1; VAR=$2; OUT=$3
mkdir -p "$OUT"
npx remotion render "$ID" "$OUT/warm" --sequence --image-format=png --frames=100-150 --concurrency=1 --scale=0.5 --gl=angle --log=error
npx remotion still "$ID" "$OUT/cold-150.png" --frame=150 --scale=0.5 --gl=angle --log=error
npx remotion still "$ID" "$OUT/frame-000.png" --frame=0 --scale=0.5 --gl=angle --log=error
npx remotion still "$ID" "$OUT/frame-300.png" --frame=0 --props="{\"variant\":\"$VAR\",\"timeOverride\":10}" --scale=0.5 --gl=angle --log=error
WARM=$(ls "$OUT"/warm/*150.png)
echo "warm: $(sha256sum "$WARM" | cut -c1-16)  cold: $(sha256sum "$OUT/cold-150.png" | cut -c1-16)"
python3 - "$WARM" "$OUT/cold-150.png" "$OUT/frame-000.png" "$OUT/frame-300.png" <<'EOF'
import sys, numpy as np
from PIL import Image
a, b, c, d = [np.asarray(Image.open(p).convert("RGB")).astype(int) for p in sys.argv[1:]]
print(f"determinism: max|warm-cold| = {np.abs(a-b).max()}  identical={bool((a==b).all())}")
print(f"loop: max|f300-f0| = {np.abs(c-d).max()}  mean = {np.abs(c-d).mean():.5f}  identical={bool((c==d).all())}")
EOF
