#!/bin/bash
# usage: qc/make-zip.sh <project> -> deliverables/<project>-project.zip
# Source only: no node_modules, .git, out/, look-dev renders or reference material.
set -e
cd /home/user/Toma
P=$1
rm -f deliverables/$P-project.zip
zip -qr deliverables/$P-project.zip $P \
  -x "$P/node_modules/*" "$P/.git/*" "$P/out/*" "$P/lookdev/*" "$P/dist/*" "*.mp4" "*.mov" "*/.DS_Store"
unzip -l deliverables/$P-project.zip | tail -1
