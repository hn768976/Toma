#!/bin/bash
# agent-frames.sh <project> <comp> <prefix> f1 f2 f3 : render frames (1080p) and save 960-wide copies into work/qc/frames
P=$1; C=$2; PRE=$3; shift 3
cd /home/user/Toma/$P
for f in "$@"; do
  npx remotion still $C /tmp/claude-0/s/518187092107/scratchpad/af-$PRE-$f.png --frame=$f --scale=0.5 --gl=angle > /dev/null 2>&1
  python3 -c "from PIL import Image; Image.open('/tmp/claude-0/s/518187092107/scratchpad/af-$PRE-$f.png').convert('RGB').resize((960,540), Image.LANCZOS).save('/home/user/Toma/work/qc/frames/$PRE-$f.png')"
done
ls /home/user/Toma/work/qc/frames/$PRE-*
