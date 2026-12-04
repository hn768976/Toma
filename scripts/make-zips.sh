#!/bin/bash
# Packs each project: source, lockfile, config, assets, README, render-time notes.
# Excludes node_modules, .git, out/, caches, the agent skill folders and anything
# derived from the reference clips (look-dev comparisons embed reference frames).
set -e
cd /home/user/Toma
for P in hud-tunnel ticker-table; do
  mkdir -p deliverables; rm -f deliverables/$P-project.zip
  zip -qr deliverables/$P-project.zip $P \
    -x "$P/node_modules/*" "$P/.git/*" "$P/out/*" "$P/.agents/*" "$P/.claude/*" "$P/skills-lock.json" \
       "$P/lookdev/compare-*" "*/.DS_Store" "*/.cache/*"
  echo "$P-project.zip: $(unzip -l deliverables/$P-project.zip | tail -1)"
done
