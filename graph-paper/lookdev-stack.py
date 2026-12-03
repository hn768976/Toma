# stacks ref|ours for the three moments into one image for quick review
import sys
from PIL import Image
ims=[Image.open(f'lookdev/compare-{m}.png') for m in ('start','middle','peak')]
w,h=ims[0].size; c=Image.new('RGB',(w*2//3,h*3))
for i,im in enumerate(ims): c.paste(im.crop((0,0,w*2//3,h)),(0,h*i))
c.save(sys.argv[1])
