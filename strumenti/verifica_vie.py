"""Controllo delle vie: corsie sull'asfalto, marciapiedi liberi, vie spezzate. Uso: python3 strumenti/verifica_vie.py [cartella world]"""
import sys,os,json,gzip,struct,math,collections,numpy as np
from PIL import Image,ImageDraw
W=sys.argv[1] if len(sys.argv)>1 else os.path.dirname(os.path.abspath(__file__))+'/../public/world'
def leggi(f):
    b=gzip.decompress(open(f,'rb').read());n=struct.unpack('<I',b[:4])[0];h=json.loads(b[4:4+n]);return h['meta'],{k:np.frombuffer(b,t,c,4+n+o) for k,(t,o,c) in h['arrays'].items()}
S=2;X0,Z0=-1024,-1792;im=Image.new('L',(2816*S,2816*S),255);d=ImageDraw.Draw(im)
for i in range(-4,7):
    for j in range(-7,4):
        m,a=leggi(f'{W}/tiles/{i}_{j}.bin');ox,oz=(i*256-X0)*S,(j*256-Z0)*S
        for k in np.where(a['cell']<255)[0]: x,z=ox+k%64*4*S,oz+k//64*4*S;d.rectangle([x,z,x+4*S-1,z+4*S-1],fill=int(a['cell'][k]))
        p=a['gp'].reshape(-1,2)/65535*256*S+[ox,oz]
        for c,o,n in m['groups']:
            for t in a['gi'][o:o+n].reshape(-1,3): d.polygon([tuple(p[q]) for q in t],fill=c)
        for b in m['palazzi']:
            if not any(b['d']): d.polygon([(ox+x*S,oz+z*S) for x,z in b['p']],fill=99)
A=np.array(im);g,a=leggi(W+'/graph.bin');C=g['classes'];T=collections.Counter();male=collections.Counter();o=0
def cl(x,z):
    u,v=int((x-X0)*S),int((z-Z0)*S);return A[v,u] if 0<=u<A.shape[1] and 0<=v<A.shape[0] else 255
gradi=collections.Counter(a['e_ab'].tolist());corte=0
for e in range(len(a['e_n'])):
    n=a['e_n'][e];p=a['e_pts'].reshape(-1,2)[o:o+n]/10;o+=n;c=C[a['e_cls'][e]]
    if c not in('secondary','tertiary','residential','unclassified'): continue
    corte+=sum(gradi[int(q)]==1 for q in a['e_ab'][2*e:2*e+2])
    for (x0,z0),(x1,z1) in zip(p,p[1:]):
        l=math.dist((x0,z0),(x1,z1))
        for s in np.arange(1,l,3):
            x,z=x0+(x1-x0)*s/l,z0+(z1-z0)*s/l;nx,nz=-(z1-z0)/l,(x1-x0)/l
            for w,v in(('sx',-int(a['e_wl'][e])/10),('dx',int(a['e_wr'][e])/10)):
                T['corsia']+=1;k=cl(x+nx*v*.5,z+nz*v*.5)
                if k!=0: T['corsia fuori']+=1;male[(g['names'][a['e_name'][e]],int(k))]+=1
                q=cl(x+nx*(v+math.copysign(.8,v)),z+nz*(v+math.copysign(.8,v)));T['marciapiede']+=1;T['marciapiede '+{0:'su strada',1:'ok',8:'ok',99:'in casa'}.get(int(q),'altro')]+=1
print({k:(v if k in('corsia','marciapiede') else f'{v/T[k.split()[0]]:.1%}') for k,v in T.items()},'estremi di vie senza seguito',corte);print(male.most_common(12))
