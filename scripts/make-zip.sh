#!/bin/bash
# make-zip.sh PROJECT_DIR OUT.zip — package a Remotion project for delivery:
# source, both 4K compositions, package.json + lockfile, Remotion config, assets, README, look-dev images.
# Leaves out node_modules, .git, out/, agent skill folders and any reference clips.
set -euo pipefail
P=$(cd "$1" && pwd); OUT=$(realpath -m "$2"); NAME=$(basename "$P")
rm -f "$OUT"
cd "$(dirname "$P")"
zip -qr "$OUT" "$NAME" \
  -x "$NAME/node_modules/*" "$NAME/out/*" "$NAME/.git/*" "$NAME/.agents/*" "$NAME/.claude/*" \
     "$NAME/*.mp4" "$NAME/*.mov" "*/.DS_Store"
unzip -l "$OUT" | tail -n 1
