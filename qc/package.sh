#!/usr/bin/env bash
# Package a project: source, compositions, package.json + lockfile, Remotion config, assets, README,
# scripts and look-dev images. Excludes node_modules, .git, out/, reference clips, caches and the
# AI-assistant skill folders (reinstall with `npx remotion skills add` if wanted).
#   qc/package.sh <project-dir> <out.zip>
set -euo pipefail
P=$(realpath "$1"); Z=$(realpath -m "$2"); rm -f "$Z"
cd "$(dirname "$P")"
zip -qr "$Z" "$(basename "$P")" -x "*/node_modules/*" "*/.git/*" "*/out/*" "*/__pycache__/*" "*/.agents/*" "*/.claude/*" \
  "*/skills-lock.json" "*.mp4" "*.mov" "*/.DS_Store"
unzip -l "$Z" | tail -1
