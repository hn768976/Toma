#!/usr/bin/env bash
# Determinism check (extends scripts/determinism.sh; accepts absolute paths, any frame/scale).
# WARM: renders frames [F-warm .. F+warm] as one PNG sequence in a single browser tab
#       (--concurrency=1, so frame F is rendered after the frames before it).
# COLD: renders frame F alone with `remotion still` (fresh browser).
# Compares the decoded RGB pixels of F; writes a JSON result (and <json>.diff.png if they differ).
# Exit status 0 = pixel-identical, 1 = differs. Idempotent: overwrites the JSON.
#
# Usage: determinism_check.sh <comp-id> <frame> <out.json> [--scale 0.5] [--warm 3] [--project <dir>]
#   e.g. determinism_check.sh V1-coin-growth-arrows_v2 240 /abs/qc/det-coin-v1.json --scale 0.5
set -euo pipefail
source "$(dirname "$0")/_common.sh"
[[ $# -ge 3 ]] || { sed -n '2,/^set -euo/p' "$0" | sed '$d'; exit 1; }
comp=$1; mid=$2; outjson=$(abspath "$3"); shift 3
scale=0.5; warm=3; proj=
while [[ $# -gt 0 ]]; do case $1 in
  --scale) scale=$2; shift 2;; --warm) warm=$2; shift 2;; --project) proj=$2; shift 2;; *) die "unknown arg $1";; esac; done
proj=$(resolve_project "$comp" "$proj")
mkdir -p "$(dirname "$outjson")"
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
bundle_project "$proj" "$tmp/bundle"
read -r fps cw ch n < <(comp_info "$tmp/bundle" "$comp" "$proj")
lo=$(( mid - warm < 0 ? 0 : mid - warm )); hi=$(( mid + warm > n - 1 ? n - 1 : mid + warm ))
[[ $mid -ge 0 && $mid -lt $n ]] || die "frame $mid outside 0..$((n-1))"
cd "$proj"
echo "$comp frame $mid @ scale $scale: warm sequence $lo-$hi, then cold still"
npx remotion render "$tmp/bundle" "$comp" "$tmp/seq" --sequence --image-format=png --frames="$lo-$hi" \
  --scale="$scale" --gl=angle --concurrency=1 --log=error >/dev/null
npx remotion still "$tmp/bundle" "$comp" "$tmp/cold.png" --frame="$mid" --scale="$scale" --gl=angle \
  --image-format=png --log=error >/dev/null
python3 - "$tmp/seq" "$tmp/cold.png" "$mid" "$outjson" "$comp" "$scale" "$lo-$hi" <<'PY'
import hashlib, json, os, re, sys
import numpy as np
from PIL import Image
seq, cold, mid, out, comp, scale, rng = sys.argv[1], sys.argv[2], int(sys.argv[3]), sys.argv[4], sys.argv[5], float(sys.argv[6]), sys.argv[7]
cand = [f for f in os.listdir(seq) if re.search(r"(\d+)\.png$", f) and int(re.search(r"(\d+)\.png$", f).group(1)) == mid]
if len(cand) != 1:
    sys.exit(f"cannot find frame {mid} in sequence: {sorted(os.listdir(seq))}")
a = np.asarray(Image.open(os.path.join(seq, cand[0])).convert("RGB")).astype(np.int16)
b = np.asarray(Image.open(cold).convert("RGB")).astype(np.int16)
same_shape = a.shape == b.shape
d = np.abs(a - b) if same_shape else None
r = {"composition": comp, "frame": mid, "scale": scale, "warm_range": rng, "size": list(a.shape[1::-1]),
     "warm_sha256": hashlib.sha256(a.astype(np.uint8).tobytes()).hexdigest()[:16],
     "cold_sha256": hashlib.sha256(b.astype(np.uint8).tobytes()).hexdigest()[:16],
     "identical": bool(same_shape and not d.any()),
     "max_abs_diff": int(d.max()) if same_shape else None,
     "pct_pixels_differing": round(100.0 * float((d.max(axis=2) > 0).mean()), 4) if same_shape else None}
if same_shape and d.any():
    Image.fromarray(np.clip(d.max(axis=2) * 16, 0, 255).astype(np.uint8)).save(out + ".diff.png")
    r["diff_image"] = out + ".diff.png"
json.dump(r, open(out, "w"), indent=1)
print(json.dumps(r))
sys.exit(0 if r["identical"] else 1)
PY
