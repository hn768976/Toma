#!/usr/bin/env bash
# determinism.sh <project-dir> <composition-id> [frame=76]
# Cold start: `remotion still` renders only frame N in a fresh process.
# Full render: `remotion render --sequence` renders frames 0..N+10 as a PNG sequence
# (frame N is rendered after all earlier frames, in the same browser tabs, as in a full render).
# The two PNGs of frame N must be identical byte for byte (same pixels and same file).
set -euo pipefail
proj=$1; comp=$2; f=${3:-76}
cd "$proj"
tmp=$(mktemp -d)
npx remotion still "$comp" "$tmp/cold.png" --frame="$f" --scale=0.5 --gl=angle --image-format=png --log=error
npx remotion render "$comp" "$tmp/seq" --sequence --frames=0-$((f + 10)) --scale=0.5 --gl=angle --image-format=png --log=error
seqf=$(ls "$tmp"/seq/*.png | sort | sed -n "$((f + 1))p")
a=$(sha256sum "$tmp/cold.png" | cut -c1-16)
b=$(sha256sum "$seqf" | cut -c1-16)
px=$(python3 -c "
import numpy as np,sys
from PIL import Image
a=np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(int);b=np.asarray(Image.open(sys.argv[2]).convert('RGB')).astype(int)
print(int((a!=b).any(axis=2).sum()), a.shape[1], a.shape[0])" "$tmp/cold.png" "$seqf")
same=$([ "$a" = "$b" ] && echo yes || echo no)
echo "{\"composition\":\"$comp\",\"frame\":$f,\"cold_sha256\":\"$a\",\"full_sha256\":\"$b\",\"file_identical\":\"$same\",\"differing_pixels_w_h\":\"$px\",\"sequence_file\":\"$(basename "$seqf")\"}"
rm -rf "$tmp"
