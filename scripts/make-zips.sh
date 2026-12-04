#!/bin/bash
# Packs each project: source, lockfile, config, assets, README, render-time notes.
# Excludes node_modules, .git, out/, caches, the agent skill folders and anything
# derived from the reference clips (look-dev comparisons embed reference frames).
set -e
cd /home/user/Toma
for P in hud-tunnel ticker-table; do
  rm -f $P-project.zip
  zip -qr $P-project.zip $P \
    -x "$P/node_modules/*" "$P/.git/*" "$P/out/*" "$P/.agents/*" "$P/.claude/*" "$P/skills-lock.json" \
       "$P/lookdev/compare-*" "*/.DS_Store" "*/.cache/*"
  echo "$P-project.zip: $(unzip -l $P-project.zip | tail -1)"
done
