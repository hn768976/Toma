#!/bin/bash
# package.sh <name>  -> deliverables/<name>-project.zip
# Source, package.json + lockfile, config, assets (fonts), scripts, README, look-dev table.
# Excluded: node_modules, .git, out/, reference clips and frames extracted from them,
# the installed agent-skill folders (.agents, .claude, skills-lock.json).
set -e
N=$1
cd /home/user/Toma/projects
rm -f "/home/user/Toma/deliverables/$N-project.zip"
zip -qr "/home/user/Toma/deliverables/$N-project.zip" "$N" \
  -x "$N/node_modules/*" "$N/.git/*" "$N/out/*" "$N/.agents/*" "$N/.claude/*" "$N/skills-lock.json" \
     "$N/lookdev/ref-*" "$N/lookdev/pair-*" "$N/lookdev/compare-*" "$N/lookdev/report.txt" "*.mp4" "*.mov" "*/__pycache__/*"
unzip -l "/home/user/Toma/deliverables/$N-project.zip" | tail -n +1
