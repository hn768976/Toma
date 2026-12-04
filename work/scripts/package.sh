#!/usr/bin/env bash
# Build <project>-project.zip: source + both 4K compositions, package.json + lockfile, config, assets, README.
# Leaves out node_modules, .git, out/, the reference clips, look-dev comparisons (contain reference
# frames) and the agent-skill folders (re-create with `npx remotion skills add`).
set -euo pipefail
P=$1; DEST=$2
cd "$(dirname "$0")/.."
rm -f "$DEST/$P-project.zip"
(cd "$P" && zip -qr "$DEST/$P-project.zip" . \
  -x 'node_modules/*' '.git/*' 'out/*' 'lookdev/*' '.agents/*' '.claude/*' '*.mp4' '*.log')
unzip -l "$DEST/$P-project.zip" | tail -n +4 | head -n -2 | awk '{print $4}'
