#!/bin/bash
# package.sh PROJECT_DIR OUT_ZIP
# Zips a Remotion project for delivery: source, package.json + lockfile, Remotion config,
# README, look-dev images and the scripts. Leaves out node_modules, .git, out/, scratch
# renders and any reference clip.
set -euo pipefail
proj=$(cd "$1" && pwd); name=$(basename "$proj"); out=$(realpath -m "$2")
tmp=$(mktemp -d); dest="$tmp/$name"
mkdir -p "$dest"
cd "$proj"
cp -r src public package.json package-lock.json remotion.config.ts tsconfig.json README.md .gitignore .prettierrc eslint.config.mjs "$dest"/ 2>/dev/null || true
mkdir -p "$dest/lookdev"; cp lookdev/compare-*.png "$dest/lookdev/"
mkdir -p "$dest/scripts"; cp "$proj"/../scripts/measure-look.py "$proj"/../scripts/lookdev-compare.py "$proj"/../scripts/qc.py "$dest/scripts/"
# agent skills installed with `npx remotion skills add` (kept so the project is self-describing)
[ -d .agents ] && cp -r .agents "$dest"/ ; [ -f skills-lock.json ] && cp skills-lock.json "$dest"/
find "$dest" -name '*.mp4' -delete
rm -f "$out"; (cd "$tmp" && zip -qr "$out" "$name")
rm -rf "$tmp"
unzip -l "$out" | tail -1
