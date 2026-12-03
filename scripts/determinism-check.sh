#!/bin/bash
# determinism-check.sh PROJECT_DIR COMPOSITION FRAME OUTDIR
# 1. renders FRAME on its own in a fresh browser (cold start, `remotion still`)
# 2. renders frames FRAME-10..FRAME as a sequence (the frame is reached after others, as in the full render)
# 3. compares the two PNGs pixel for pixel (must be identical)
# 4. reports PSNR of the cold frame against the same frame decoded from the final MP4 (if given as $5)
set -e
P=$1; C=$2; F=$3; O=$4; MP4=$5
mkdir -p "$O"
cd "$P"
npx remotion still "$C" "$O/cold-$C-$F.png" --frame="$F" --scale=0.5 --gl=angle --image-format=png >/dev/null 2>&1
rm -rf "$O/seq-$C"
npx remotion render "$C" "$O/seq-$C" --sequence --image-format=png --frames=$((F - 10))-"$F" --scale=0.5 --gl=angle --concurrency=1 >/dev/null 2>&1
SEQ=$(ls "$O/seq-$C"/*.png | sort | tail -1)
python3 - "$O/cold-$C-$F.png" "$SEQ" <<'EOF'
import sys, hashlib
import numpy as np
from PIL import Image
a = np.asarray(Image.open(sys.argv[1]).convert("RGB")); b = np.asarray(Image.open(sys.argv[2]).convert("RGB"))
same = a.shape == b.shape and np.array_equal(a, b)
print(f"cold vs in-sequence frame: {'IDENTICAL pixels' if same else 'DIFFERENT (max %d)' % np.abs(a.astype(int)-b.astype(int)).max()}"
      f"  sha256(cold)={hashlib.sha256(a.tobytes()).hexdigest()[:16]} sha256(seq)={hashlib.sha256(b.tobytes()).hexdigest()[:16]}")
EOF
if [ -n "$MP4" ]; then
  ffmpeg -v error -i "$MP4" -vf "select=eq(n\,$F)" -vframes 1 -y "$O/mp4-$C-$F.png"
  ffmpeg -v info -i "$O/cold-$C-$F.png" -i "$O/mp4-$C-$F.png" -lavfi psnr -f null - 2>&1 | grep -o "average:[0-9.inf]*" | sed 's/^/cold vs MP4 frame PSNR /'
fi
