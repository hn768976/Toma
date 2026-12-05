#!/usr/bin/env bash
# make-zip.sh <project-dir> <out.zip>
# Packs a project for hand-over: source (both 4K compositions), package.json + lockfile,
# Remotion config, assets and README. Leaves out node_modules, .git, out/, lookdev/ (its compare
# images contain reference frames), the reference clips and the locally installed agent skills.
set -euo pipefail
proj="$1"; zipf="$(realpath -m "$2")"
rm -f "$zipf"
cd "$(dirname "$proj")"
name="$(basename "$proj")"
zip -rq "$zipf" "$name" \
  -x "$name/node_modules/*" "$name/.git/*" "$name/out/*" "$name/refs/*" "*.mp4" "*.mov" \
     "$name/lookdev/*" "$name/.agents/*" "$name/.claude/*" "$name/skills-lock.json" \
     "$name/.remotion/*" "*/__pycache__/*"
unzip -l "$zipf" | tail -1
