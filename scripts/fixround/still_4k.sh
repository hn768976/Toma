#!/usr/bin/env bash
# Render one full-resolution (3840x2160) PNG still of a composition at a given frame, named like
# its video (composition size, i.e. 4K for the _v2 clips): <out-dir>/<name>.png where <name> is --name, or the basename of --like <video.mp4>,
# or the composition id. Verifies the PNG size equals the composition size (x --scale).
# Idempotent: overwrites the PNG.
#
# Usage: still_4k.sh <comp-id> <frame> [--out-dir deliverables/fixround] [--name 03-V1-coin-growth-arrows_v2]
#                    [--like path/to/video.mp4] [--project <dir>] [--scale 1]
#   e.g. still_4k.sh V1-coin-growth-arrows_v2 240 --name 03-V1-coin-growth-arrows_v2
set -euo pipefail
source "$(dirname "$0")/_common.sh"
[[ $# -ge 2 ]] || { sed -n '2,/^set -euo/p' "$0" | sed '$d'; exit 1; }
comp=$1; frame=$2; shift 2
outdir="$FR_ROOT/deliverables/fixround"; name=; proj=; scale=1
while [[ $# -gt 0 ]]; do case $1 in
  --out-dir) outdir=$2; shift 2;; --name) name=$2; shift 2;; --like) name=$(basename "${2%.*}"); shift 2;;
  --project) proj=$2; shift 2;; --scale) scale=$2; shift 2;; *) die "unknown arg $1";; esac; done
name=${name:-$comp}; name=${name%.png}
proj=$(resolve_project "$comp" "$proj")
outdir=$(abspath "$outdir"); mkdir -p "$outdir"
out="$outdir/$name.png"
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
bundle_project "$proj" "$tmp/bundle"
read -r fps cw ch n < <(comp_info "$tmp/bundle" "$comp" "$proj")
[[ $frame -lt $n ]] || die "frame $frame outside $comp (0..$((n-1)))"
cd "$proj"
t0=$(date +%s.%N)
npx remotion still "$tmp/bundle" "$comp" "$out.tmp.png" --frame="$frame" --scale="$scale" --gl=angle --timeout=${RENDER_TIMEOUT:-1200000} --image-format=png \
  --log=error >/dev/null
mv "$out.tmp.png" "$out"
sec=$(echo "$(date +%s.%N) - $t0" | bc)
python3 - "$out" "$scale" "$sec" "$cw" "$ch" <<'PY'
import sys
from PIL import Image
out, scale, sec, cw, ch = sys.argv[1], float(sys.argv[2]), float(sys.argv[3]), int(sys.argv[4]), int(sys.argv[5])
w, h = Image.open(out).size
exp = (round(cw * scale), round(ch * scale))
ok = (w, h) == exp
print(f"{out}: {w}x{h} ({'OK' if ok else 'UNEXPECTED, wanted %dx%d' % exp}), {sec:.1f}s render")
sys.exit(0 if ok else 1)
PY
