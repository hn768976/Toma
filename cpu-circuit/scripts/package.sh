#!/usr/bin/env bash
# Build <name>-project.zip: source, both 4K compositions, pinned package.json + lockfile,
# Remotion config, README, scripts and look-dev comparisons. Leaves out node_modules, .git, out/,
# installed agent skills and the reference clips.
set -e
cd "$(dirname "$0")/.."
OUT=${1:-$PWD/deliverables} # optional output folder
for P in server-rack cpu-circuit; do
  rm -f "$OUT/$P-project.zip"
  (cd "$P" && zip -qr "$OUT/$P-project.zip" \
     src public scripts $( [ -d models ] && echo models ) package.json package-lock.json remotion.config.ts tsconfig.json eslint.config.mjs \
     .prettierrc .gitignore README.md lookdev/compare-*.png lookdev/lookdev-metrics.json \
     -x "*.mp4" "node_modules/*" "out/*" "*/__pycache__/*")
  echo "$P-project.zip: $(du -h "$OUT/$P-project.zip" | cut -f1)"
  unzip -l "$OUT/$P-project.zip" | tail -1
done
