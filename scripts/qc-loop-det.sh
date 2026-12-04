#!/bin/bash
# Loop + determinism checks for one composition.  usage: qc-loop-det.sh <project> <V1|V2>
#  loop:        (only for compositions that loop, i.e. have QC-*-loop compositions) frame D (the frame after the last, rendered by the QC-*-loop composition, which is
#               one frame longer) must equal frame 0 pixel for pixel.
#  determinism: the middle frame rendered cold (a fresh `remotion still`) must equal the same frame
#               rendered warm inside a sequential render (frames M-45..M, one tab), pixel for pixel;
#               also reports PSNR against the same frame of the final MP4.
set -e
P=$1; V=$2
export REMOTION_BROWSER_EXECUTABLE=${REMOTION_BROWSER_EXECUTABLE:-/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell}
cd /home/user/Toma/$P
D=$(node -e "console.log(require('fs').readFileSync('src/config.ts','utf8').match(/DURATION_IN_FRAMES = (\d+)/)[1])")
M=$((D / 2))
T=/tmp/qc-$P-$V; rm -rf $T; mkdir -p $T
O="--scale=0.5 --gl=angle --log=error"
# loop check only where the composition loops (it has QC-*-loop compositions)
if grep -q "QC-" src/Root.tsx; then
  npx remotion still QC-$V-$P-loop $T/f0.png --frame=0 $O
  npx remotion still QC-$V-$P-loop $T/fD.png --frame=$D $O
fi
npx remotion still $V-$P $T/cold.png --frame=$M $O
npx remotion render $V-$P $T/seq --sequence --image-format=png --frames=$((M - 45))-$M --concurrency=1 $O
WARM=$(ls $T/seq/*.png | sort | tail -1)
case $V in V1) N=0;; V2) N=1;; esac
[ $P = hud-tunnel ] && MP4=out/0$((1 + N))-$V-$P.mp4 || MP4=out/0$((3 + N))-$V-$P.mp4
ffmpeg -v error -y -i $MP4 -vf "select=eq(n\,$M)" -vsync 0 -frames:v 1 $T/mp4mid.png
python3 - "$T" "$WARM" "$P" "$V" "$D" "$M" <<'EOF'
import sys, json, numpy as np
from PIL import Image
T, warm, P, V, D, M = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4], int(sys.argv[5]), int(sys.argv[6])
px = lambda f: np.asarray(Image.open(f).convert("RGB"), np.int16)
import os
loops = os.path.exists(f"{T}/f0.png")
cold, w, mp4 = px(f"{T}/cold.png"), px(warm), px(f"{T}/mp4mid.png")
f0, fD = (px(f"{T}/f0.png"), px(f"{T}/fD.png")) if loops else (None, None)
def psnr(a, b):
    mse = ((a - b).astype(np.float64) ** 2).mean()
    return float("inf") if mse == 0 else 10 * np.log10(255 ** 2 / mse)
r = {"composition": f"{V}-{P}", "loops": loops, "loop_frame": D,
     "loop_identical": bool((f0 == fD).all()) if loops else None,
     "loop_max_abs_diff": int(np.abs(f0 - fD).max()) if loops else None, "det_frame": M, "det_identical": bool((cold == w).all()),
     "det_max_abs_diff": int(np.abs(cold - w).max()), "cold_vs_mp4_psnr_db": round(psnr(cold, mp4), 2)}
print(json.dumps(r))
json.dump(r, open(f"/home/user/Toma/qc/loopdet-{V}-{P}.json", "w"), indent=1)
EOF
