import sys, json, importlib.util, numpy as np
from PIL import Image, ImageDraw
spec=importlib.util.spec_from_file_location('fit','scripts/fit-camera-a.py')
src=open('scripts/fit-camera-a.py').read().split('best = None')[0]
g={}; exec(src,g)
P=json.loads(open(sys.argv[1]).read())
cam=(np.array(P['camPos']),g['rot'](P['yaw'],P['pitch'],P['roll']),506/2/np.tan(np.radians(P['vfovDeg']/2)))
im=Image.open(sys.argv[2]).convert('RGB').resize((1796,1012)); d=ImageDraw.Draw(im)
def L(a,b,col):
  pts=np.linspace(a,b,200); q,z=g['project'](pts,cam); q=q[z>0]*2
  d.line([tuple(x) for x in q],fill=col,width=1)
for plane in P['planes']:
  zg=plane['z']
  for x in np.arange(P['gx0'],P['gx0']+P['gstep']*12,P['gstep']):
    L([x,-40,zg],[x,40,zg],tuple(plane['col']))
  for y in np.arange(P['gy0']-P['gstep']*8,P['gy0']+P['gstep']*8,P['gstep']):
    L([0,y,zg],[120,y,zg],tuple(plane['col']))
L([0,0,0],[120,0,0],(255,255,0)); L([0,P['pinkY'],P['pinkZ']],[120,P['pinkY'],P['pinkZ']],(255,0,255))
im.save(sys.argv[3])
