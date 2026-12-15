#!/bin/bash
# Final 1080p renders (4K compositions at --scale=0.5), timed.
OUT=/home/user/Toma/deliverables
LOG=/home/user/Toma/work/qc/render-times.txt
: > $LOG
run() { # project comp file
  cd /home/user/Toma/$1
  s=$(date +%s)
  npx remotion render $2 $OUT/$3 --codec=h264 --scale=0.5 --gl=angle --crf=16 --pixel-format=yuv420p > /home/user/Toma/work/qc/render-$3.log 2>&1
  rc=$?
  e=$(date +%s)
  echo "$3 rc=$rc seconds=$((e-s))" >> $LOG
}
run robot-holotable V1-robot-holotable 01-V1-robot-holotable.mp4
run robot-holotable V2-robot-holotable 02-V2-robot-holotable.mp4
run microbe-drift V1-microbe-drift 03-V1-microbe-drift.mp4
run microbe-drift V2-microbe-drift 04-V2-microbe-drift.mp4
echo DONE >> $LOG
