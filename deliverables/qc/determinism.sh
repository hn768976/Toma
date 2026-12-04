#!/bin/bash
# Cold-start determinism: frame N rendered as part of a sequence 0..N vs. rendered alone (fresh browser).
# usage: determinism.sh <project dir> <composition> <N> <outdir>
set -e
P=$1; C=$2; N=$3; O=$4
mkdir -p $O/seq-$C
cd $P
npx remotion render $C $O/seq-$C --sequence --image-format=png --frames=0-$N --scale=0.5 --gl=angle --log=error >/dev/null
npx remotion still $C $O/cold-$C-$N.png --frame=$N --image-format=png --scale=0.5 --gl=angle --log=error >/dev/null
SEQ=$(ls $O/seq-$C/*.png | sort | tail -1)
python3 - "$SEQ" "$O/cold-$C-$N.png" <<'PY'
import sys, hashlib, numpy as np
from PIL import Image
a, b = sys.argv[1], sys.argv[2]
ha = hashlib.sha256(open(a, 'rb').read()).hexdigest(); hb = hashlib.sha256(open(b, 'rb').read()).hexdigest()
pa = np.asarray(Image.open(a).convert('RGBA')); pb = np.asarray(Image.open(b).convert('RGBA'))
print(f"sequence frame: {a.split('/')[-1]} sha256 {ha[:16]}")
print(f"cold still:     {b.split('/')[-1]} sha256 {hb[:16]}")
print(f"file bytes identical: {ha == hb}; pixels identical: {pa.shape == pb.shape and (pa == pb).all()}; max abs diff: {int(np.abs(pa.astype(int) - pb.astype(int)).max())}")
PY
