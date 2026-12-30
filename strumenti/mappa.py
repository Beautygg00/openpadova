import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import json,gzip,struct,numpy as np
from PIL import Image,ImageDraw
D=os.path.dirname(os.path.abspath(__file__))+'/../public/world/tiles/'
x0,z0,x1,z1,s=[float(a) for a in sys.argv[1:6]];im=Image.new('RGB',(int((x1-x0)*s),int((z1-z0)*s)),(60,120,200));d=ImageDraw.Draw(im)
C=[(90,90,95),(190,180,170),(225,215,190),(120,170,80),(205,190,150),(0,0,0),(60,110,50),(160,90,60),(200,160,150)]
P=lambda x,z:((x-x0)*s,(z-z0)*s)
for i in range(int(x0//256),int(x1//256)+1):
  for j in range(int(z0//256),int(z1//256)+1):
    f=f'{D}{i}_{j}.bin'
    if not os.path.exists(f): continue
    b=gzip.decompress(open(f,'rb').read());n=struct.unpack('<I',b[:4])[0];h=json.loads(b[4:4+n]);g=lambda k:np.frombuffer(b,h['arrays'][k][0],h['arrays'][k][2],4+n+h['arrays'][k][1])
    ox,oz=i*256,j*256;c=g('cell')
    for k in np.where(c<255)[0]: a,e=P(ox+k%64*4,oz+k//64*4);d.rectangle([a,e,a+4*s-1,e+4*s-1],fill=C[c[k]])
    p=g('gp').reshape(-1,2)/65535*256+[ox,oz];gi=g('gi')
    for cl,o,m in h['meta']['groups']:
      for t in gi[o:o+m].reshape(-1,3): d.polygon([P(*p[q]) for q in t],fill=C[cl])
    for b_ in h['meta']['palazzi']:
      q=[P(x+ox,z+oz) for x,z in b_['p']];d.polygon(q,fill=(150,110,100))
      for a in range(len(q)): d.line([q[a],q[(a+1)%len(q)]],fill={0:(90,60,50),1:(255,60,0),2:(60,60,60)}[b_['f'][a]] if not b_['d'][a] else (0,230,255),width=2 if not b_['d'][a] else 4)
    q=g('t_pos').reshape(-1,2)/50
    for x,z in q: a,e=P(x+ox,z+oz);d.ellipse([a-3,e-3,a+3,e+3],fill=(0,80,0))
im.save(sys.argv[6])
