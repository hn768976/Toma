#!/bin/bash
# Package each project (source, lockfile, config, scripts, look-dev, README), excluding heavy/generated stuff.
set -e
OUT=/home/user/Toma/deliverables
for p in robot-holotable microbe-drift; do
  cd /home/user/Toma
  rm -f $OUT/$p-project.zip
  zip -qr $OUT/$p-project.zip $p \
    -x "$p/node_modules/*" "$p/.git/*" "$p/out/*" "$p/build/*" "$p/lookdev/round*" "$p/.claude/*" "$p/.agents/*"
  echo "$p: $(du -h $OUT/$p-project.zip | cut -f1)"
done
