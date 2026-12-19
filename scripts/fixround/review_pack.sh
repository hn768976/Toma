#!/usr/bin/env bash
# Build the material for a fresh reviewer agent in one folder:
#   per clip: 6 evenly spaced ref | v2 frame pairs (960 px per side), 100% crops of the 4K still
#   (hero area: given --crop boxes, else centre 1920x1080 + auto most-detailed 1280x720 + brightest
#   emissive 1280x720), an overview of the still with the crop boxes, copies of --extra files;
#   plus REVIEW_BRIEF.md (strict Shutterstock/Adobe Stock checklist + required answer format).
# The reviewer is then told: "Read <out-dir>/REVIEW_BRIEF.md and follow it; write review.md".
# Idempotent: the output folder is emptied and rebuilt.
#
# Usage: review_pack.sh <out-dir> --clip <name> --ref <ref.mp4> --v2 <v2.mp4|stills-dir> \
#          [--still <4k.png>] [--crop x,y,w,h]... [--extra <file>]... [--desc "text"] \
#        [--clip <name> ...]
#   e.g. review_pack.sh qc/review-pack \
#          --clip coins-v1 --ref refs/coins_ref.mp4 --v2 deliverables/fixround/03-V1-coin-growth-arrows_v2_720p.mp4 \
#            --still deliverables/fixround/03-V1-coin-growth-arrows_v2.png \
#            --extra fixround/sheets/coins-v1-ref-vs-v2.png --extra fixround/triptych-coin.png \
#          --clip cyber-v1 --ref refs/cyber_ref.mp4 --v2 ... --still ...
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
[[ $# -ge 3 ]] || { sed -n '2,/^set -euo/p' "$0" | sed '$d'; exit 1; }
out=$(python3 -c 'import os,sys; print(os.path.abspath(sys.argv[1]))' "$1"); shift
python3 - "$out" "$@" > "$out.manifest.json.tmp" <<'PY'
import json, os, sys
out, args = sys.argv[1], sys.argv[2:]
clips, cur = [], None
ab = os.path.abspath
DESC = {"coin": "Clip A, coins-growth-arrows (10 s): blue-silver reeded coins in stacks on a reflective deep-blue "
                "bevelled pedestal with cyan edge glow; 3D extruded glowing arrows; near-black to blue-haze background.",
        "cyber": "Clip B, cyber-warning-windows (12 s): thin rounded glass panels (transmission, cyan rim) over dense "
                 "cyan code columns in depth layers; red warning triangles with tight glow; fly-in then slow drift."}
i = 0
while i < len(args):
    k = args[i]; v = args[i + 1] if i + 1 < len(args) else None
    if v is None: sys.exit(f"missing value for {k}")
    if k == "--clip":
        cur = {"name": v, "crops": [], "extra": []}; clips.append(cur)
    elif cur is None: sys.exit("start each clip with --clip <name>")
    elif k in ("--ref", "--v2", "--still"):
        if not os.path.exists(v): sys.exit(f"{k} not found: {v}")
        cur[k[2:]] = ab(v)
    elif k == "--crop": cur["crops"].append([int(x) for x in v.split(",")])
    elif k == "--extra":
        if not os.path.exists(v): sys.exit(f"--extra not found: {v}")
        cur["extra"].append(ab(v))
    elif k == "--desc": cur["desc"] = v
    elif k == "--fps": cur["fps"] = float(v)
    else: sys.exit(f"unknown arg {k}")
    i += 2
for c in clips:
    for req in ("ref", "v2"):
        if req not in c: sys.exit(f"clip {c['name']}: --{req} is required")
    c.setdefault("desc", next((d for key, d in DESC.items() if key in c["name"].lower()), ""))
print(json.dumps({"out": out, "clips": clips}, indent=1))
PY
rm -rf "$out"; mkdir -p "$out"
mv "$out.manifest.json.tmp" "$out/manifest.json"
python3 "$here/_review_pack.py" "$out/manifest.json"
echo "review pack: $out ($(ls "$out" | wc -l) files)"
echo "Reviewer prompt: Read $out/REVIEW_BRIEF.md and every image it lists at 100%, then write $out/review.md in the required format."
