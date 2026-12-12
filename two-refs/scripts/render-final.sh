#!/bin/bash
# usage: render-final.sh <project-dir> <CompositionId> <out.mp4>   (1080p from the 4K composition, as in the README)
cd "$1" || exit 1
START=$(date +%s)
npx remotion render "$2" "$3" --codec=h264 --scale=0.5 --gl=angle --concurrency=1 --crf=16 --pixel-format=yuv420p --browser-executable=/opt/pw-browsers/chromium 2>&1 | grep -E "rror|Encoded [0-9]+/[0-9]+$" | tail -2
echo "RENDER_TIME $2 $(( $(date +%s) - START )) s"
