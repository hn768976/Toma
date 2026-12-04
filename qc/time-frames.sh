#!/usr/bin/env bash
# Steady-state render time per frame for one composition, startup excluded:
# renders frames 0-(A-1) and 0-(B-1) with the final settings and divides the
# time difference by (B - A).
# usage: qc/time-frames.sh <project-dir> <CompositionId> <scale> [A=10] [B=40]
set -e
LOCAL=/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell
[ -z "$REMOTION_BROWSER_EXECUTABLE" ] && [ -x "$LOCAL" ] && export REMOTION_BROWSER_EXECUTABLE=$LOCAL
PROJ=$1; COMP=$2; SCALE=$3; A=${4:-10}; B=${5:-40}
TMP=$(mktemp -d)
cd "$PROJ"
t() {
  local s e
  s=$(date +%s.%N)
  npx remotion render "$COMP" "$TMP/t.mp4" --codec=h264 --scale="$SCALE" --gl=angle --crf=16 \
    --pixel-format=yuv420p --frames=0-$(($1 - 1)) --log=error >/dev/null
  e=$(date +%s.%N)
  echo "$e - $s" | bc -l
}
TA=$(t "$A")
TB=$(t "$B")
rm -rf "$TMP"
python3 -c "import sys; a,b,n=float(sys.argv[1]),float(sys.argv[2]),int(sys.argv[3]); print(f'$COMP scale=$SCALE: {a:.1f} s for $A frames, {b:.1f} s for $B frames -> {(b-a)/n:.2f} s/frame')" "$TA" "$TB" $((B - A))
