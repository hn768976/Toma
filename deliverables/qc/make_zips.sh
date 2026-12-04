#!/bin/bash
# Builds <short>-project.zip for each project: source, package.json, lockfile, config, assets, README.
# Excludes node_modules, .git, out/, reference clips/frames (lookdev/ref) and editor/agent tooling folders.
set -e
cd /home/user/Toma
for p in rating-dashboard hud-alert; do
  rm -f deliverables/$p-project.zip
  zip -qr deliverables/$p-project.zip $p \
    -x "$p/node_modules/*" "$p/.git/*" "$p/out/*" "$p/lookdev/ref/*" "$p/.agents/*" "$p/.claude/*" "*.mp4" "*.DS_Store"
  echo "$p: $(du -h deliverables/$p-project.zip | cut -f1)"; unzip -l deliverables/$p-project.zip | tail -1
done
