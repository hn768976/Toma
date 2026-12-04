#!/usr/bin/env bash
# usage: render-final.sh <project-dir> <CompositionId> <out.mp4>
# Renders a final 1080p MP4 with the exact command from the brief and logs wall time.
set -e
LOCAL=/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell
[ -z "$REMOTION_BROWSER_EXECUTABLE" ] && [ -x "$LOCAL" ] && export REMOTION_BROWSER_EXECUTABLE=$LOCAL
cd "$1"
T0=$(date +%s.%N)
npx remotion render "$2" "$3" --codec=h264 --scale=0.5 --gl=angle --crf=16 --pixel-format=yuv420p --log=error
T1=$(date +%s.%N)
echo "$2 $(python3 -c "print(round($T1-$T0,1))")" >> /home/user/Toma/deliverables/render-times.txt
