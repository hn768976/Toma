#!/bin/bash
# package.sh: build <short>-project.zip for both projects (no node_modules, .git, out/, reference clips or look-dev stills)
set -e
cd /home/user/Toma
for p in glass-chip asteroid-tumble; do
  rm -f $p-project.zip
  zip -r -q -y $p-project.zip $p \
    -x "$p/node_modules/*" "$p/.git/*" "$p/out/*" "$p/lookdev/*" "$p/refs/*" "$p/*.mp4" "$p/*.mov" "$p/.DS_Store"
  echo "$p-project.zip $(du -h $p-project.zip | cut -f1) $(unzip -l $p-project.zip | tail -1)"
done
