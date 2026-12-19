#!/usr/bin/env bash
# Render a composition to a 1280x720 H.264 preview mp4 (scale 1/3 of 3840x2160) and verify it.
#   npx remotion render <id> out.mp4 --codec=h264 --scale=1/3 --gl=angle --crf=18 --pixel-format=yuv420p
# Then ffprobe checks the size; if the scale rounded wrong (e.g. 1279x720) the file is resized with
# ffmpeg Lanczos to exactly 1280x720 (a scale Remotion would reject as non-integer is
# replaced by 0.5 / 2/3 / 1 and then resized the same way) (crf 18, yuv420p, +faststart). Prints the render time per frame
# (bundling excluded) and writes <out>.json with the numbers.
# Idempotent: overwrites <out>.
#
# Usage: preview_720p.sh <comp-id> <out.mp4> [--project <dir>] [--frames 0-29] [--concurrency N]
#                        [--width 1280 --height 720]
set -euo pipefail
source "$(dirname "$0")/_common.sh"
[[ $# -ge 2 ]] || { sed -n '2,/^set -euo/p' "$0" | sed '$d'; exit 1; }
comp=$1; out=$(abspath "$2"); shift 2
proj=; frames=; conc=; W=1280; H=720
while [[ $# -gt 0 ]]; do case $1 in
  --project) proj=$2; shift 2;; --frames) frames=$2; shift 2;; --concurrency) conc=$2; shift 2;;
  --width) W=$2; shift 2;; --height) H=$2; shift 2;; *) die "unknown arg $1";; esac; done
proj=$(resolve_project "$comp" "$proj")
mkdir -p "$(dirname "$out")"
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
bundle_project "$proj" "$tmp/bundle"
read -r fps cw ch n < <(comp_info "$tmp/bundle" "$comp" "$proj")
# Remotion rejects scales giving non-integer sizes; then render bigger (exact) and Lanczos down.
scale=$(python3 - "$W" "$H" "$cw" "$ch" <<'PY'
import sys
W, H, cw, ch = map(int, sys.argv[1:])
for s in (W / cw, 0.5, 2 / 3, 1.0):
    w, h = cw * s, ch * s
    if abs(w - round(w)) < 1e-6 and abs(h - round(h)) < 1e-6 and (s >= W / cw or s == 1.0):
        print(repr(s)); break
PY
)
extra=()
[[ -n $frames ]] && extra+=(--frames="$frames")
[[ -n $conc ]] && extra+=(--concurrency="$conc")
echo "$comp: ${cw}x${ch} -> ${W}x${H} (scale $scale) ${frames:+frames $frames}"
cd "$proj"
t0=$(date +%s.%N)
npx remotion render "$tmp/bundle" "$comp" "$tmp/raw.mp4" --codec=h264 --timeout=${RENDER_TIMEOUT:-1200000} --scale="$scale" --gl=angle --crf=18 \
  --pixel-format=yuv420p --log=error "${extra[@]}" >/dev/null
t1=$(date +%s.%N)
read -r gw gh nf < <(ffprobe -v error -select_streams v:0 -count_frames \
  -show_entries stream=width,height,nb_read_frames -of csv=p=0 "$tmp/raw.mp4" | tr , ' ')
fixed=false
if [[ $gw != "$W" || $gh != "$H" ]]; then
  echo "size ${gw}x${gh} != ${W}x${H}: Lanczos resize"
  ffmpeg -v error -y -i "$tmp/raw.mp4" -vf "scale=${W}:${H}:flags=lanczos" -c:v libx264 -crf 18 \
    -pix_fmt yuv420p -movflags +faststart -an "$tmp/fixed.mp4"
  mv "$tmp/fixed.mp4" "$tmp/raw.mp4"; fixed=true
fi
mv "$tmp/raw.mp4" "$out"
read -r fw fh pf codec < <(ffprobe -v error -select_streams v:0 -show_entries stream=width,height,pix_fmt,codec_name \
  -of csv=p=0 "$out" | awk -F, '{print $2,$3,$4,$1}')
python3 - "$out" "$comp" "$nf" "$t0" "$t1" "$fw" "$fh" "$pf" "$codec" "$fixed" "$W" "$H" <<'PY'
import json, sys
out, comp, nf, t0, t1, fw, fh, pf, codec, fixed, W, H = sys.argv[1:]
nf = int(nf); sec = float(t1) - float(t0)
r = {"file": out, "composition": comp, "frames": nf, "render_s": round(sec, 1),
     "s_per_frame": round(sec / max(nf, 1), 3), "width": int(fw), "height": int(fh), "pix_fmt": pf,
     "codec": codec, "lanczos_fixed": fixed == "true",
     "ok": int(fw) == int(W) and int(fh) == int(H) and pf == "yuv420p" and codec == "h264"}
json.dump(r, open(out + ".json", "w"), indent=1)
print(json.dumps(r))
sys.exit(0 if r["ok"] else 1)
PY
