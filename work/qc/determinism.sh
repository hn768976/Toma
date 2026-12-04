#!/bin/bash
# determinism.sh <projdir> <CompId> <frame> <deliveredmp4> <outdir>
# 1. cold start: `remotion still` of one frame in a fresh browser
# 2. in-sequence: the same frame at the end of a 12-frame sequence render (state from earlier frames)
# 3. second cold start
# byte-compare the PNG pixel data, plus PSNR vs the delivered MP4 frame.
set -e
P=$1; C=$2; F=$3; MP4=$4; O=$5
mkdir -p "$O"
BX=--browser-executable=/opt/pw-browsers/chromium_headless_shell
cd "$P"
npx remotion still "$C" "$O/$C-cold-a.png" --frame=$F --scale=0.5 --gl=angle $BX >/dev/null 2>&1
npx remotion still "$C" "$O/$C-cold-b.png" --frame=$F --scale=0.5 --gl=angle $BX >/dev/null 2>&1
S=$((F-11))
rm -rf "$O/seq-$C"
npx remotion render "$C" "$O/seq-$C" --sequence --image-format=png --frames=$S-$F --scale=0.5 --gl=angle $BX >/dev/null 2>&1
LAST=$(ls "$O/seq-$C"/*.png | sort | tail -1)
python3 - "$O/$C-cold-a.png" "$O/$C-cold-b.png" "$LAST" "$MP4" "$F" <<'EOF'
import sys, subprocess, numpy as np
from PIL import Image
a, b, s, mp4, f = sys.argv[1:]
A = np.asarray(Image.open(a).convert("RGB")); B = np.asarray(Image.open(b).convert("RGB")); S = np.asarray(Image.open(s).convert("RGB"))
p = subprocess.run(["ffmpeg","-v","error","-i",mp4,"-vf",f"select='eq(n\\,{f})'","-frames:v","1","-fps_mode","passthrough","-f","rawvideo","-pix_fmt","rgb24","-"],capture_output=True,check=True)
M = np.frombuffer(p.stdout, np.uint8).reshape(A.shape)
mse = ((A.astype(float) - M) ** 2).mean()
print(f"cold_a==cold_b: {np.array_equal(A,B)}  cold==in_sequence: {np.array_equal(A,S)}  max|cold-seq|: {int(np.abs(A.astype(int)-S).max())}  PSNR(cold vs delivered mp4 frame): {10*np.log10(255**2/max(mse,1e-9)):.1f} dB")
EOF
