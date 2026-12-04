#!/bin/bash
# Cold-start determinism: render frame N as a cold still (fresh browser, nothing rendered before it)
# and as the last frame of a sequence render (N-4 .. N, warm renderer), then compare pixel bytes.
# usage: qc/determinism.sh <project-dir> <CompositionId> <frame> <outdir>
set -e
P=$1; C=$2; N=$3; O=$4
mkdir -p "$O"
cd "$P"
npx remotion still "$C" "$O/$C-cold-$N.png" --frame=$N --scale=0.5 --gl=angle --image-format=png >/dev/null 2>&1
npx remotion render "$C" "$O/$C-seq" --sequence --frames=$((N-4))-$N --scale=0.5 --gl=angle --image-format=png >/dev/null 2>&1
SEQ=$(ls "$O/$C-seq"/*.png | sort | tail -1)
python3 - "$O/$C-cold-$N.png" "$SEQ" <<'EOF'
import sys, hashlib
from PIL import Image
a, b = (Image.open(p).convert("RGBA").tobytes() for p in sys.argv[1:3])
ha, hb = hashlib.sha256(a).hexdigest()[:16], hashlib.sha256(b).hexdigest()[:16]
print(f"cold={ha} sequence={hb} identical={a == b}")
EOF
