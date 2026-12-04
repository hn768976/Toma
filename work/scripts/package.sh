#!/usr/bin/env bash
# Build <short>-project.zip for each project: source, package.json + lockfile, config, assets, README.
# Left out: node_modules, .git, out/, the reference clips and any frames taken from them
# (lookdev/ref, lookdev renders and side-by-sides), and the AI-assistant skill folders.
set -e
cd "$(dirname "$0")/.."
mkdir -p deliverables
for p in diagonal-light data-globe; do
  rm -f deliverables/$p-project.zip
  (cd "$p" && zip -qr ../deliverables/$p-project.zip . \
    -x 'node_modules/*' '.git/*' 'out/*' '.agents/*' '.claude/*' 'lookdev/*' 'scripts/__pycache__/*' 'scripts/_*' \
       '*.mp4' '*.DS_Store' 'skills-lock.json')
  echo "$p: $(unzip -l deliverables/$p-project.zip | tail -1)"
done
