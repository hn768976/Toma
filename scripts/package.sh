#!/usr/bin/env bash
# package.sh <project-dir> <zip-out>: zip the project for delivery. Leaves out node_modules, .git, out/,
# the reference clips (never stored in the project) and the AI-assistant skill folders (.agents,
# .claude, skills-lock.json), which are build tooling rather than part of the video.
set -euo pipefail
src=$(cd "$1" && pwd); out=$(realpath -m "$2"); name=$(basename "$src")
rm -f "$out"
cd "$(dirname "$src")"
zip -qr -X "$out" "$name" \
  -x "$name/node_modules/*" "$name/.git/*" "$name/out/*" "$name/.agents/*" "$name/.claude/*" \
     "$name/skills-lock.json" "*.mp4" "*.mov" "$name/.DS_Store"
unzip -l "$out" | tail -n +4 | head -n -2 | awk '{print $4}'
