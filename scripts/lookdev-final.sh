#!/bin/bash
# lookdev-final.sh - renders the 3 look-dev stills of both projects (1080p) and measures them
# against the reference at the same moments (qc/ref-{A,B}-lookdev.json, made with measure-look.py
# on the reference clips). Reference A is near-grey, where H.264 4:2:0 shifts hue, so A's stills
# are measured after the same libx264 crf16 yuv420p round trip the finals get.
# Writes qc/look{A,B}-final.{txt,json} and the compare images in <project>/lookdev/.
set -e
ROOT=/home/user/Toma; T=/tmp/lookdev-final; rm -rf $T; mkdir -p $T
cd $ROOT
bash scripts/lookdevA.sh 0.5 0 1 2
for f in 0 1 2; do
  ffmpeg -v error -y -i hud-tunnel/lookdev/ld-$f.png -c:v libx264 -crf 16 -pix_fmt yuv420p $T/a$f.mp4
  ffmpeg -v error -y -i $T/a$f.mp4 -frames:v 1 $T/ldenc-$f.png
done
python3 scripts/measure-look.py $T/ldenc-0.png $T/ldenc-1.png $T/ldenc-2.png --json > qc/lookA-final.json
python3 scripts/lookdiff.py qc/ref-A-lookdev.json qc/lookA-final.json | tee qc/lookA-final.txt
bash scripts/lookdevB.sh 0.5 0 1 2
python3 scripts/measure-look.py ticker-table/lookdev/ld-0.png ticker-table/lookdev/ld-1.png ticker-table/lookdev/ld-2.png --json > qc/lookB-final.json
python3 scripts/lookdiff.py qc/ref-B-lookdev.json qc/lookB-final.json | tee qc/lookB-final.txt
