#!/bin/bash
# Determinism and loop checks for one project.
# usage: determinism.sh <project dir> <composition id> <variant> <frame> <outdir>
#  1. cold start: the frame rendered alone (fresh process, `remotion still`) twice
#  2. in sequence: the same frame from a render of the frames before and after it
#  3. loop: frame 300 (via frameOverride) must equal frame 0
# All PNGs are compared pixel for pixel (decoded RGBA bytes).
set -e
P=$1; ID=$2; V=$3; F=$4; OUT=$5
mkdir -p "$OUT"
cd "$P"
R="--scale=0.5 --gl=angle --log=error"
npx remotion still "$ID" "$OUT/$ID-cold-a.png" --frame="$F" $R
npx remotion still "$ID" "$OUT/$ID-cold-b.png" --frame="$F" $R
rm -rf "$OUT/$ID-seq"
npx remotion render "$ID" "$OUT/$ID-seq" --sequence --image-format=png --frames=$((F-3))-$((F+2)) $R
npx remotion still "$ID" "$OUT/$ID-f0.png" --frame=0 $R
npx remotion still "$ID" "$OUT/$ID-f300.png" --frame=0 --props="{\"variant\":\"$V\",\"frameOverride\":300}" $R
python3 - "$OUT" "$ID" "$F" <<'EOF'
import sys, glob, hashlib, json
from PIL import Image
out, cid, f = sys.argv[1], sys.argv[2], int(sys.argv[3])
h = lambda p: hashlib.sha256(Image.open(p).convert("RGBA").tobytes()).hexdigest()
seq = sorted(glob.glob(f"{out}/{cid}-seq/*.png"))
# Sequence file names carry the frame number; pick the one for frame f.
seqf = [p for p in seq if p.rstrip(".png").endswith(f"{f:03d}")]
r = {"id": cid, "frame": f,
     "cold_a": h(f"{out}/{cid}-cold-a.png"), "cold_b": h(f"{out}/{cid}-cold-b.png"),
     "in_sequence": h(seqf[0]) if seqf else None, "seq_files": [p.split("/")[-1] for p in seq],
     "loop_f0": h(f"{out}/{cid}-f0.png"), "loop_f300": h(f"{out}/{cid}-f300.png")}
r["deterministic"] = r["cold_a"] == r["cold_b"] == r["in_sequence"]
r["loop_exact"] = r["loop_f0"] == r["loop_f300"]
print(json.dumps(r))
EOF
