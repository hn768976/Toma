#!/bin/bash
# wait for the running render-all to finish, then re-render the robot videos
while ! grep -q DONE /home/user/Toma/work/qc/render-times.txt; do sleep 20; done
OUT=/home/user/Toma/deliverables
for pair in "V1-robot-holotable 01-V1-robot-holotable.mp4" "V2-robot-holotable 02-V2-robot-holotable.mp4"; do
  set -- $pair
  cd /home/user/Toma/robot-holotable
  s=$(date +%s)
  npx remotion render $1 $OUT/$2 --codec=h264 --scale=0.5 --gl=angle --crf=16 --pixel-format=yuv420p > /home/user/Toma/work/qc/render-$2.log 2>&1
  echo "$2 rc=$? seconds=$(( $(date +%s)-s )) (final)" >> /home/user/Toma/work/qc/render-times.txt
done
echo DONE-A >> /home/user/Toma/work/qc/render-times.txt
