#!/usr/bin/env bash
# Package one project as <name>-project.zip (step 7): source, both 4K compositions, package.json +
# lockfile, Remotion config, assets, README, look-dev images and the measuring scripts.
# Leaves out node_modules, .git, out/ and the reference clips.
set -euo pipefail
root=$(cd "$(dirname "$0")/.." && pwd)
name=$1
dest=${2:-$root/deliverables}
mkdir -p "$dest"
rm -rf "$root/$name/scripts" && cp -r "$root/scripts" "$root/$name/scripts"
rm -f "$dest/$name-project.zip"
cd "$root"
zip -qr "$dest/$name-project.zip" "$name" \
  -x "$name/node_modules/*" "$name/.git/*" "$name/out/*" "$name/**/*.mp4" "$name/.agents/*" "$name/.claude/*" \
     "$name/scripts/__pycache__/*"
unzip -l "$dest/$name-project.zip" | tail -1
