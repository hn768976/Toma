#!/usr/bin/env bash
# Render the 3 look-dev moments at 1080p and compare them to the reference.
# usage: scripts/lookdev.sh <reference.mp4>
set -e
cd "$(dirname "$0")/.."
for f in 0 1 2; do npx remotion still LookDev-server-rack lookdev/test-$f.png --frame=$f --scale=0.5 --gl=angle >/dev/null 2>&1; done
python3 scripts/lookdev-compare.py "$1" lookdev lookdev 0 5 7.5 start middle peak
# reference | ours pairs for the look-check sub-agent
python3 - <<'PY'
from PIL import Image
for n in ["start", "middle", "peak"]:
    r = Image.open(f"lookdev/ref-{n}.png").convert("RGB"); o = Image.open(f"lookdev/ours-{n}.png").convert("RGB")
    W, H = r.size; c = Image.new("RGB", (W * 2 + 8, H), (255, 255, 255)); c.paste(r, (0, 0)); c.paste(o, (W + 8, 0)); c.save(f"lookdev/pair-{n}.png")
PY
