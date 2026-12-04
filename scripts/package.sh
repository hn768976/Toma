#!/usr/bin/env bash
# package.sh <project-dir> <out.zip>
# Zips a Remotion project for hand-off: source, both 4K compositions, package.json +
# lockfile, remotion config, assets, README, scripts, look-dev comparisons and the
# installed agent skills. Excludes node_modules, .git, out/, reference clips and
# intermediate look-dev frames.
set -euo pipefail
P=$(cd "$1" && pwd); OUT=$(realpath -m "$2"); NAME=$(basename "$P")
rm -f "$OUT"
cd "$(dirname "$P")"
zip -qr -y "$OUT" "$NAME" \
  -x "$NAME/node_modules/*" "$NAME/.git/*" "$NAME/out/*" "$NAME/refs/*" "$NAME/*.mp4" \
     "$NAME/lookdev/frames/*" "$NAME/lookdev/pair-*.png" "$NAME/.DS_Store"
unzip -l "$OUT" | tail -1
