#!/usr/bin/env bash
# Render one still per second of a composition (frames 0, fps, 2*fps, ...) into a folder,
# sequentially (one Chromium at a time, so it doesn't starve the CPU of other renders).
# Files are named f0000.png, f0030.png, ... -> sheet.py reads the frame number from the name.
# Idempotent: existing stills are skipped unless --force.
#
# Usage: render_stills_1fps.sh <comp-id> <out-dir> [--scale 0.25] [--project <dir>]
#                              [--step <frames>] [--frames 0,30,60] [--force]
#   --step    default = composition fps (one still per second)
#   --frames  explicit comma list (overrides --step), e.g. for a quick test: --frames 0,30
set -euo pipefail
source "$(dirname "$0")/_common.sh"
[[ $# -ge 2 ]] || { sed -n '2,/^set -euo/p' "$0" | sed '$d'; exit 1; }
comp=$1; out=$(abspath "$2"); shift 2
scale=0.25; proj=; step=; frames=; force=0
while [[ $# -gt 0 ]]; do case $1 in
  --scale) scale=$2; shift 2;; --project) proj=$2; shift 2;; --step) step=$2; shift 2;;
  --frames) frames=$2; shift 2;; --force) force=1; shift;; *) die "unknown arg $1";; esac; done
proj=$(resolve_project "$comp" "$proj")
mkdir -p "$out"
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
bundle_project "$proj" "$tmp/bundle"
read -r fps w h n < <(comp_info "$tmp/bundle" "$comp" "$proj")
[[ $n -gt 1 ]] || die "$comp is a still composition"
if [[ -z $frames ]]; then
  step=${step:-$fps}
  frames=$(seq -s, 0 "$step" $((n-1)))
fi
echo "$comp: ${w}x${h} @${fps}fps, $n frames -> scale $scale, frames $frames"
cd "$proj"
IFS=, read -ra list <<<"$frames"
for f in "${list[@]}"; do
  dst=$(printf "%s/f%04d.png" "$out" "$f")
  if [[ -s $dst && $force -eq 0 ]]; then echo "skip $dst"; continue; fi
  t0=$(date +%s.%N)
  npx remotion still "$tmp/bundle" "$comp" "$dst.tmp.png" --frame="$f" --scale="$scale" --gl=angle --log=error >/dev/null
  mv "$dst.tmp.png" "$dst"
  printf "frame %4d -> %s (%.1fs)\n" "$f" "$dst" "$(echo "$(date +%s.%N) - $t0" | bc)"
done
