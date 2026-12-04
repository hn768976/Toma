#!/bin/bash
# ZIP test: fresh folder, npm ci, one 4K still per composition, using the README commands.
set -e
export REMOTION_BROWSER_EXECUTABLE=/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell
Z=/tmp/ziptest; rm -rf $Z; mkdir -p $Z
OUT=/home/user/Toma/qc/ziptest.txt; : > $OUT
for P in hud-tunnel ticker-table; do
  mkdir -p $Z/$P-fresh && cd $Z/$P-fresh
  unzip -q /home/user/Toma/deliverables/$P-project.zip
  cd $P
  echo "== $P: $(find . -type f | wc -l) files, node_modules present: $([ -d node_modules ] && echo yes || echo no)" | tee -a $OUT
  t0=$(date +%s); npm ci --no-audit --no-fund --loglevel=error > $Z/$P-npmci.log 2>&1; echo "npm ci: OK in $(( $(date +%s) - t0 )) s" | tee -a $OUT
  for V in V1 V2; do
    t0=$(date +%s)
    npx remotion still $V-$P out/$V-frame150-4k.png --frame=150 --scale=1 --gl=angle --log=error
    python3 -c "
from PIL import Image; import numpy as np, sys
im=Image.open('out/$V-frame150-4k.png'); a=np.asarray(im.convert('RGB'))
print('$V-$P still frame 150:', im.size, 'mean %.1f'%a.mean(), 'std %.1f'%a.std(), 'OK' if im.size==(3840,2160) and a.std()>5 else 'FAIL')" | sed "s/\$/ ($(( $(date +%s) - t0 )) s)/" | tee -a $OUT
    cp out/$V-frame150-4k.png $Z/zt-$V-$P.png
  done
done
