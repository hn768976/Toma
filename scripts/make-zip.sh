#!/usr/bin/env bash
# Package a project as <name>-project.zip: source, both 4K compositions, package.json + lockfile,
# Remotion config, README and look-dev tools. Excludes node_modules, .git, out/ and reference clips.
# Usage: scripts/make-zip.sh PROJECT_DIR DEST_DIR
set -euo pipefail
P=$(cd "$1" && pwd); NAME=$(basename "$P"); DEST=$(mkdir -p "$2" && cd "$2" && pwd)
STAGE=$(mktemp -d)/$NAME
mkdir -p "$STAGE"
(cd "$P" && tar --exclude=node_modules --exclude=out --exclude=.git --exclude='*.mp4' --exclude='*.mov' -cf - .) | (cd "$STAGE" && tar -xf -)
mkdir -p "$STAGE/scripts"
cp "$(dirname "$0")/measure-look.py" "$(dirname "$0")/lookdev-compare.py" "$STAGE/scripts/"
sed -i 's#\.\./scripts/#scripts/#g' "$STAGE/lookdev.sh"
rm -f "$DEST/$NAME-project.zip"
(cd "$(dirname "$STAGE")" && zip -qr "$DEST/$NAME-project.zip" "$NAME")
echo "$DEST/$NAME-project.zip"; unzip -l "$DEST/$NAME-project.zip" | tail -1
