#!/usr/bin/env bash
# determinism.sh <project-dir> <CompositionId> <frame> <outdir>
# Renders frames <frame-10>..<frame> as one continuous PNG sequence (warm: the page has
# already rendered earlier frames), then renders <frame> alone in a fresh process (cold
# start), and compares the two PNGs pixel for pixel.
set -euo pipefail
proj="$1"; id="$2"; f="$3"; out="$4"
mkdir -p "$out/seq-$id"
cd "$proj"
npx remotion render "$id" "$out/seq-$id" --sequence --image-format=png --frames=$((f - 10))-"$f" \
  --scale=0.5 --gl=angle --log=error
npx remotion still "$id" "$out/cold-$id.png" --frame="$f" --image-format=png --scale=0.5 --gl=angle --log=error
warm=$(ls "$out/seq-$id"/*.png | sort | tail -1)
python3 - "$warm" "$out/cold-$id.png" <<'EOF'
import sys, numpy as np
from PIL import Image
a = np.asarray(Image.open(sys.argv[1]).convert("RGBA")).astype(int)
b = np.asarray(Image.open(sys.argv[2]).convert("RGBA")).astype(int)
d = np.abs(a - b)
print(f"warm={sys.argv[1].split('/')[-1]} cold={sys.argv[2].split('/')[-1]} identical={bool((d == 0).all())} "
      f"max_diff={d.max()} differing_px={(d.max(2) > 0).sum()}")
EOF
