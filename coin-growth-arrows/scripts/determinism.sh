#!/usr/bin/env bash
# Determinism self-check (step 5 / 8A.6).
# Renders frames [mid-3, mid+3] as a PNG sequence in one warm browser session (the frame
# has been preceded by other frames), then renders the middle frame alone with a cold start,
# and compares the decoded pixels byte for byte.
# Usage: scripts/determinism.sh <project-dir> <composition-id> <mid-frame> <scale> [out.json]
set -euo pipefail
proj=$1; comp=$2; mid=$3; scale=${4:-0.5}; out=${5:-}
root=$(cd "$(dirname "$0")/.." && pwd)
tmp=$(mktemp -d)
cd "$root/$proj"
npx remotion render "$comp" "$tmp/seq" --sequence --image-format=png --frames=$((mid-3))-$((mid+3)) \
  --scale="$scale" --gl=angle --concurrency=1 --log=error >/dev/null
npx remotion still "$comp" "$tmp/cold.png" --frame="$mid" --scale="$scale" --gl=angle --log=error >/dev/null
warm=$(ls "$tmp/seq" | sort | sed -n "4p")
python3 - "$tmp/seq/$warm" "$tmp/cold.png" "$mid" "$out" <<'EOF'
import sys, hashlib
import numpy as np
from PIL import Image
a = np.asarray(Image.open(sys.argv[1]).convert("RGB"))
b = np.asarray(Image.open(sys.argv[2]).convert("RGB"))
same = a.shape == b.shape and np.array_equal(a, b)
import json
r = {"frame": int(sys.argv[3]), "warm": sys.argv[1].split("/")[-1], "warm_sha256": hashlib.sha256(a.tobytes()).hexdigest()[:16],
     "cold_sha256": hashlib.sha256(b.tobytes()).hexdigest()[:16], "identical": bool(same),
     "max_abs_diff": int(np.abs(a.astype(int) - b.astype(int)).max()) if a.shape == b.shape else None}
print(r)
if sys.argv[4]:
    json.dump(r, open(sys.argv[4], "w"))
EOF
rm -rf "$tmp"
