#!/bin/bash
# re-measure the 3 A lookdev moments and build the comparison sheet
S=/tmp/claude-0/s/313327781750/scratchpad; cd /home/user/Toma/work; M=/home/user/Toma/scripts/measure-look.py; WM="--exclude 0.37,0.40,0.63,0.60"; i=0
for rf in 1 176 301; do python3 /home/user/Toma/scripts/side-by-side.py $S/fa/$(printf %04d $rf).png ../iridescent-bubble/out/lookdev/element-$i.png lookdevA/compare-$i.png >/dev/null
python3 $M --compare --size 768x432 $WM $S/fa/$(printf %04d $rf).png ../iridescent-bubble/out/lookdev/element-$i.png | grep -E "FAIL|within"|sed 's/| *FAIL *|//'|tr '\n' ' '; echo; i=$((i+1)); done
python3 - <<'P'
from PIL import Image
ims=[Image.open('lookdevA/compare-%d.png'%i).crop((0,0,1552,454)) for i in range(3)]
w,h=ims[0].size; W=Image.new('RGB',(w,h*3)); [W.paste(im,(0,h*i)) for i,im in enumerate(ims)]; W.save('lookdevA/all.png')
P
