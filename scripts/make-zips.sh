#!/bin/bash
# Build <short>-project.zip for each project: source, both 4K comps, package.json + lockfile, Remotion
# config, assets, README. Excludes node_modules, .git, out/, reference clips, look-dev frames and the
# agent skill folders.
set -e
cd "$(dirname "$0")/.."
mkdir -p deliverables
for p in ribbed-curtain neon-tubes; do
  rm -f deliverables/$p-project.zip
  files="src public/.gitkeep package.json package-lock.json remotion.config.ts tsconfig.json eslint.config.mjs .prettierrc .gitignore README.md"
  [ -f $p/LICENSE.md ] && files="$files LICENSE.md"
  (cd $p && zip -qr ../deliverables/$p-project.zip $files -x '*/node_modules/*' -x 'out/*' -x '*.mp4')
  echo "$p: $(unzip -l deliverables/$p-project.zip | tail -1)"
done
