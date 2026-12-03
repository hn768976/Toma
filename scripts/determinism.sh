#!/usr/bin/env bash
# Cold-start determinism: a single cold still of the middle frame must equal the same
# frame rendered warm inside a sequence (after the five frames before it), byte for byte
# in decoded pixels.  Usage (from a project dir): ../scripts/determinism.sh COMPOSITION FRAME OUTDIR
set -euo pipefail
COMP=$1; F=$2; OUT=$3
mkdir -p "$OUT"
npx remotion still "$COMP" "$OUT/$COMP-cold-$F.png" --frame=$F --scale=0.5 --gl=angle --log=error
npx remotion render "$COMP" "$OUT/$COMP-seq" --sequence --image-format=png --frames=$((F-5))-$F --scale=0.5 --gl=angle --concurrency=1 --timeout=120000 --log=error
python3 - "$OUT/$COMP-cold-$F.png" "$OUT/$COMP-seq" "$F" <<'PY'
import sys, glob, numpy as np
from PIL import Image
cold, seqdir, f = sys.argv[1], sys.argv[2], int(sys.argv[3])
files = sorted(glob.glob(seqdir + '/*.png'))
warm = [p for p in files if p.endswith(f'{f:03d}.png') or p.endswith(f'-{f}.png') or p.endswith(f'{f}.png')][-1]
a = np.asarray(Image.open(cold).convert('RGB')); b = np.asarray(Image.open(warm).convert('RGB'))
d = np.abs(a.astype(int) - b.astype(int))
print(f'DETERMINISM {"PASS" if d.max() == 0 else "FAIL"} cold={cold} warm={warm} max_diff={d.max()} differing_px={(d.max(axis=2) > 0).sum()}')
PY
