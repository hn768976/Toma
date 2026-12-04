#!/usr/bin/env bash
# package.sh <project-dir> <zip-path>
# Zips a Remotion project for delivery: source, both 4K compositions, package.json + lockfile,
# config, data, scripts and README. Excludes node_modules, .git, out/, the
# reference clip (refs/), look-dev images (they contain reference frames; they are in the QC
# folder instead) and the Remotion agent-skills folders (.agents, .claude, skills-lock.json).
set -euo pipefail
proj=$(cd "$1" && pwd); zipf=$(realpath -m "$2")
rm -f "$zipf"
cd "$(dirname "$proj")"
name=$(basename "$proj")
zip -qr -X "$zipf" "$name" \
  -x "$name/node_modules/*" "$name/.git/*" "$name/out/*" "$name/refs/*" "$name/lookdev/frames/*" \
     "$name/build/*" "$name/.claude/*" "$name/lookdev/*" "$name/.agents/*" "$name/skills-lock.json" "$name/.DS_Store" "*/__pycache__/*"
unzip -l "$zipf" | tail -1
