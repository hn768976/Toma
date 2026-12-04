#!/bin/bash
# package.sh <project> : zip a project into deliverables/<project>-project.zip
# (no node_modules, .git, out/, installed skill folders or reference clips)
set -e
cd "$(dirname "$0")/.."
P=$1; Z=deliverables/$P-project.zip
rm -f "$Z"
zip -qr "$Z" "$P" -x "$P/node_modules/*" "$P/out/*" "$P/.git/*" "$P/.agents/*" "$P/.claude/*" "*.DS_Store" "*.mp4" "*.mov"
unzip -l "$Z" | tail -1
