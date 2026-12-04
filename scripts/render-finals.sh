#!/bin/bash
# Renders the four 1080p finals with the required command and logs render times.
# usage: render-finals.sh [hud-tunnel|ticker-table]   (default: both, one after the other)
set -e
export REMOTION_BROWSER_EXECUTABLE=${REMOTION_BROWSER_EXECUTABLE:-/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell}
ROOT=/home/user/Toma
render() { # project id file
  cd $ROOT/$1
  local t0=$(date +%s)
  npx remotion render $2 out/$3 --codec=h264 --scale=0.5 --gl=angle --crf=16 --pixel-format=yuv420p --log=error
  echo "$3 $(( $(date +%s) - t0 ))s" | tee -a $ROOT/qc/render-times.txt
}
P=${1:-all}
if [ $P = all ] || [ $P = hud-tunnel ]; then
  render hud-tunnel V1-hud-tunnel 01-V1-hud-tunnel.mp4
  render hud-tunnel V2-hud-tunnel 02-V2-hud-tunnel.mp4
fi
if [ $P = all ] || [ $P = ticker-table ]; then
  render ticker-table V1-ticker-table 03-V1-ticker-table.mp4
  render ticker-table V2-ticker-table 04-V2-ticker-table.mp4
fi
