#!/usr/bin/env bash
# package.sh <project-dir> <zip-path>
# Zips a project for hand-off: source, 4K compositions, package.json + lockfile,
# Remotion config, assets, scripts, look-dev images, README.
# Leaves out node_modules, .git, out/, any reference clips and the agent skill folders.
set -e
P="$(cd "$1" && pwd)"; Z="$2"
NAME="$(basename "$P")"
rm -f "$Z"
cd "$(dirname "$P")"
zip -q -r "$Z" "$NAME" \
  -x "$NAME/node_modules/*" "$NAME/.git/*" "$NAME/out/*" "$NAME/*.mp4" "$NAME/**/*.mp4" "$NAME/.DS_Store" "$NAME/.claude/*" "$NAME/.agents/*" "$NAME/skills-lock.json"
unzip -l "$Z" | tail -1
