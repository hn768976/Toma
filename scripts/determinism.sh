#!/bin/bash
# determinism.sh PROJECT_DIR COMPOSITION FRAME WORKDIR
# Renders the full composition as a PNG sequence, then renders FRAME alone in a fresh
# process (cold start) and compares the two PNGs byte for byte (and pixel for pixel).
set -euo pipefail
proj=$1; comp=$2; f=$3; work=$4
rm -rf "$work/full-$comp" "$work/cold-$comp"; mkdir -p "$work"
cd "$proj"
npx remotion render "$comp" "$work/full-$comp" --sequence --image-format=png --scale=0.5 --gl=angle --log=error
npx remotion render "$comp" "$work/cold-$comp" --sequence --frames="$f-$f" --image-format=png --scale=0.5 --gl=angle --log=error
full=$(ls "$work/full-$comp"/*.png | sed -n "$((f + 1))p")
cold=$(ls "$work/cold-$comp"/*.png | head -1)
echo "full:  $full  $(sha256sum < "$full" | cut -c1-16)"
echo "cold:  $cold  $(sha256sum < "$cold" | cut -c1-16)"
if cmp -s "$full" "$cold"; then echo "BYTE-IDENTICAL"; else
  python3 -c "
import numpy as np, sys
from PIL import Image
a=np.asarray(Image.open('$full')).astype(int); b=np.asarray(Image.open('$cold')).astype(int)
print('NOT byte-identical; max pixel diff', np.abs(a-b).max(), 'pixels differing', int((a!=b).any(-1).sum()))"
fi
rm -rf "$work/full-$comp"
