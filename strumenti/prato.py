"""Geometria del Prato e dei canali aperti -> src/features/prato/dati.json (python3 strumenti/prato.py)"""
import sys,os,json,math,re
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import numpy as np,shapely
from shapely.geometry import *
from shapely.ops import unary_union,polygonize,linemerge
import citta as C
from lib_osm import *
r2=lambda v:round(float(v),2)
flat=lambda P:[r2(v) for p in P for v in p]
def liscia(p,n=6):
    """anello -> Catmull-Rom centripeta"""
    p=[np.array(q) for q in p];p=p[:-1] if np.allclose(p[0],p[-1]) else p;q=[p[0]]
    for a in p[1:]:
        if np.hypot(*(a-q[-1]))>1.2: q.append(a)
    if np.hypot(*(q[0]-q[-1]))<1.2: q.pop()
    m=len(q);o=[]
    for i in range(m):
        a,b,c,d=q[i-1],q[i],q[(i+1)%m],q[(i+2)%m];t=[0]
        for u,w in((a,b),(b,c),(c,d)): t.append(t[-1]+np.hypot(*(w-u))**.5)
        for s in np.linspace(t[1],t[2],n,endpoint=False):
            L=lambda u,w,t0,t1:(t1-s)/(t1-t0)*u+(s-t0)/(t1-t0)*w
            A,B,D=L(a,b,t[0],t[1]),L(b,c,t[1],t[2]),L(c,d,t[2],t[3]);E,G=L(A,B,t[0],t[2]),L(B,D,t[1],t[3]);o.append(L(E,G,t[1],t[2]))
    return o
isola=Polygon(WAY[56094307][1]);can=C.anelli(REL[10832473]);fuori_=max((Polygon(g.exterior) for g in shapely.get_parts(can)),key=lambda g:g.area)
SI=shapely.geometry.polygon.orient(Polygon(liscia(isola.exterior.coords)));SO=shapely.geometry.polygon.orient(Polygon(liscia(fuori_.exterior.coords)))
PO=[Polygon(WAY[i][1]) for i in(781367141,781367933,781367934,781367935)];ponti=unary_union(PO);orlo=unary_union([Polygon(WAY[i][1]) for i in(781361999,781362000,781362001,781362002)])
BM=C.SS['bridgeMeta'];O={}
def passo(l,d):
    n=max(1,round(l.length/d));return [l.interpolate(k/n,normalized=True).coords[0] for k in range(n+1)]
O['ponti']=[]
for m,g in zip(BM,PO):
    u=np.array([m['ux'],m['uz']]);v=np.array([-u[1],u[0]]);q=np.array(g.exterior.coords)-[m['cx'],m['cz']];c=(q@v);w0,w1=np.percentile(c,[8,92]);cx,cz=np.array([m['cx'],m['cz']])
    ax=lambda s:LineString([np.array([cx,cz])+v*s-u*16,np.array([cx,cz])+v*s+u*16])
    r=[]
    w0,w1=c.min(),c.max()
    # il taglio vero del buco: distanza dal'asse, misurata a meta' canale
    mid=np.array([cx,cz]);cut=LineString([mid-v*9,mid+v*9]).intersection(g.buffer(.05));cc=[(np.array(k)-mid)@v for k in cut.coords];w0,w1=min(cc),max(cc)
    for s in(w0,(w0+w1)/2,w1):
        l=ax(s);a=l.intersection(can).bounds;pts=[(np.array(k)-mid)@u for k in np.array(shapely.get_coordinates(l.intersection(SO.difference(SI))))];r+=[min(pts),max(pts)]
    O['ponti'].append({'c':[r2(cx),r2(cz)],'u':[m['ux'],m['uz']],'w':[r2(w0),r2(w1)],'s':[r2(a) for a in r],'len':m['len']})
tagli=[]
for m in O['ponti']:
    c=np.array(m['c']);u=np.array(m['u']);v=np.array([-u[1],u[0]]);w=(m['w'][0]+m['w'][1])/2;q=c+v*w;tagli.append(LineString([q-u*10,q+u*10]).buffer((m['w'][1]-m['w'][0])/2-.15,cap_style='flat'))
tagli=unary_union(tagli)
# sponde: linee del filo dell'acqua, terra a destra o sinistra (lato=+1: normale (dz,-dx) verso terra)
O['sponde']=[]
for g,terra in((SO,1),(SI,-1)):
    ls=linemerge(g.exterior.difference(tagli))
    for l in shapely.get_parts(ls):
        if l.length<3: continue
        p=passo(l,1.0);a,b=p[len(p)//2],p[len(p)//2+1];n=(b[1]-a[1],-(b[0]-a[0]));q=Point(a[0]+n[0]*.4,a[1]+n[1]*.4);inn=SO.contains(q) and not SI.contains(q)
        O['sponde'].append({'l':-1 if inn else 1,'e':1 if terra>0 else 0,'p':flat(p)})
O['anelli']=[flat(passo(SO.exterior,1.6)[:-1]),flat(passo(SI.exterior,1.6)[:-1])]
# larghezza del lastricato: fuori fino all'erba, dentro 2.3 m
for S in O['sponde']:
    P=np.array(S['p']).reshape(-1,2);t=[]
    for k in range(len(P)):
        a,b=P[max(0,k-1)],P[min(len(P)-1,k+1)];d=(b-a)/np.hypot(*(b-a));n=np.array([d[1],-d[0]])*S['l'];q=LineString([P[k]+n*1.,P[k]+n*5.5]).intersection(orlo)
        t.append(3.3 if not S['e'] else 4.4 if q.is_empty else min(5.4,1.02+Point(P[k]+n).distance(q)))
    if S['e']:
        u=t[:];t=[max(u[max(0,k-1):k+2])+.06 for k in range(len(u))]
    S['t']=[r2(v) for v in t]
# statue vere, coi nomi
VAR={0:'antenore stella trasea livio opsicella',1:'petrarca ariosto tasso mussato cesarotti sperone',2:'abano dondi savonarola liceti polenton',3:'papa',4:'azzo pagano vasco azzoni malaspina',5:'pisani morosini zacco piovene savorgnan obizzi sambonifacio buzzacarini dauli banér pallavicino',6:'poleni canova tartini diedo ragnina danieletti',7:'lazzarini pontedera fanzago gallini menochio ludolf papafava salviati',8:'galilei guicciardini navagero erfurt pepoli',9:'nani barbarigo michiel tron memmo cavalli benavides trevisan conti',10:'adolfo sobieski báthory',11:'briosco mantegna mastro liorsi orsato'}
def posa(p):
    """porta il punto sulla linea del parapetto; restituisce x,z e la direzione che volta le spalle al canale"""
    q=Point(p);e=1 if SO.exterior.distance(q)<SI.exterior.distance(q) else 0;R=(SO if e else SI).exterior;s=R.project(q);a,b,c=[np.array(R.interpolate((s+d)%R.length).coords[0]) for d in(-.5,0,.5)];t=(c-a)/np.hypot(*(c-a));n=np.array([t[1],-t[0]]);t2=Point(b+n*.5);n=n if (not SO.contains(t2) or SI.contains(t2)) else -n;return b+n*.86,n,e
O['statue']=[];O['obelischi']=[]
st=[(t,p) for i,(t,p) in NTAG.items() if t.get('tourism')=='artwork' and can.distance(Point(p))<4]
for t,p in sorted(st,key=lambda a:(int(a[0].get('ref') or 50),a[0]['name'])):
    if t['name']=='Obelisco': O['obelischi'].append([r2(p[0]),r2(p[1]),0]);continue
    b,n,e=posa(p);nm=t['name'].lower();v=next((k for k in(3,10,4,0,1,2,5,6,7,8,9,11) if any(w in nm for w in VAR[k].split())),None)
    if v is None: v=(int(t.get('ref') or 50)*7)%12
    if 'mussato' in nm and 'albertino' not in nm: v=8
    a=re.sub(r"[^A-Z .']",'',t['name'].upper().replace('’',"'").replace('É','E').replace('Á','A').replace('Ò','O'));O['statue'].append([r2(b[0]),r2(b[1]),round(math.atan2(n[0],n[1]),3),v,a,t.get('start_date','').replace('~','')])
print('statue',len(O['statue']),[sum(s[3]==k for s in O['statue']) for k in range(12)])
# i due piedistalli rimasti vuoti (statue distrutte nel 1797): teste interne del ponte nord
for x,z in((14.3,-83.2),(27.0,-86.4)):
    b,n,e=posa((x,z));O.setdefault('vuoti',[]).append([r2(b[0]),r2(b[1]),round(math.atan2(n[0],n[1]),3)])
f=Polygon(WAY[439696922][1]);O['fontana']=[r2(f.centroid.x),r2(f.centroid.y),r2(math.sqrt(f.area/math.pi))]
# ---- altri canali e vasche: gli stessi buchi di citta.py
TUTTI=unary_union([g for _,_,g in C.ED]);acque=[]
LAR=C.larghezze()
for i,(t,p,n) in WAY.items():
    if t.get('natural')=='water' and i not in(439696922,781364522,895823455,895823451) and n[0]==n[-1]:
        g=C.poly(p)
        if g is not None: acque.append((g,t.get('water')))
vp=unary_union([C.SEDI[k].buffer(LAR[k]/2+1.2,cap_style='flat') for k,(i,t,h) in enumerate(C.SV) if t.get('bridge') in('yes','viaduct') or h in('secondary','tertiary','residential')])
O['acque']=[]
for g0,tipo in [(unary_union([g for g,w in acque if w=='canal']),'canal')]+[(g,'vasca') for g,w in acque if w!='canal']:
    for g in shapely.get_parts(C.sottrai(g0,vp)):
        if g.geom_type!='Polygon' or g.area<1 or g.area<=45 and g.distance(vp)<=3 or not C.AREA.intersects(g): continue
        g=shapely.geometry.polygon.orient(g.intersection(C.AREA).simplify(.05));
        if g.geom_type!='Polygon': continue
        L=[]
        for r in [g.exterior]+list(g.interiors):
            c=list(r.coords);l=[]
            for a,b in zip(c,c[1:]):
                n=max(1,int(math.dist(a,b)//6))
                for k in range(n):
                    p=[a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n];q=[a[0]+(b[0]-a[0])*(k+1)/n,a[1]+(b[1]-a[1])*(k+1)/n];m=Point((p[0]+q[0])/2,(p[1]+q[1])/2)
                    k_=1 if g0.boundary.distance(m)>.12 else 2 if TUTTI.distance(m)<1.1 else 0
                    l+=[r2(p[0]),r2(p[1]),k_]
            L.append(l)
        O['acque'].append({'v':tipo=='vasca','r':L})
print('acque',len(O['acque']),sum(len(l)//3 for a in O['acque'] for l in a['r']))
# ---- arredi (posti scelti a occhio dalle foto)
ROAD=lambda p:False
def liberi(L,d=1.2): 
    pr=[]
    for x in L:
        if TUTTI.distance(Point(x[0],x[1]))>2 and not SO.buffer(-.0).difference(SI).contains(Point(x[0],x[1])) and all(math.hypot(x[0]-y[0],x[1]-y[1])>d for y in pr): pr.append(x)
    return pr
lamp,dis,pan,vasi=[],[],[],[];cx,cz,_=O['fontana']
for m in O['ponti']:
    c=np.array(m['c']);u=np.array(m['u']);v=np.array([-u[1],u[0]]);out=1 if (c-[cx,cz])@u>0 else -1;u=u*out;w=max(abs(m['w'][0]),abs(m['w'][1]))
    far=c+u*11.5
    for k in(-2.5,-1.5,-.5,.5,1.5,2.5): dis.append([*(far+v*k*2.1),0])
    for s in(-1,1):
        lamp.append([*(c+u*13.5+v*s*(w+4.4)),math.atan2(u[0],u[1])]);vasi.append([*(c+u*11.8+v*s*(w+1.6)),0])
        lamp.append([*(c-u*15.5+v*s*(w+1.2)),math.atan2(u[0],u[1])])
        for d in(20,29,38,47): 
            q=c-u*d+v*s*6.0
            if math.hypot(q[0]-cx,q[1]-cz)>14: pan.append([*q,math.atan2(-v[0]*s,-v[1]*s)])
for g in shapely.get_parts(orlo):  # lampioni e paracarri lungo il bordo esterno dei prati
    l=g.buffer(.75).exterior;n=int(l.length//5.2)
    for k in range(n):
        q=l.interpolate(k/n,normalized=True)
        if SO.distance(q)>9 and SO.distance(q)<22: dis.append([q.x,q.y,0]) if k%2 else None
    n=int(l.length//34);l=g.buffer(-1.4);l=max(shapely.get_parts(l),key=lambda q:q.area).exterior
    for k in range(n):
        q=l.interpolate(k/n,normalized=True)
        if SO.distance(q)>8: lamp.append([q.x,q.y,0])
O['lampioni']=[[r2(a),r2(b),round(c,2)] for a,b,c in liberi(lamp,9)];O['dissuasori']=[[r2(a),r2(b)] for a,b,_ in liberi(dis,1.5)];O['panchine']=[[r2(a),r2(b),round(c,2)] for a,b,c in liberi(pan,3)];O['vasi']=[[r2(a),r2(b)] for a,b,_ in liberi(vasi,1.5)]
for k in('lampioni','dissuasori','panchine','vasi','obelischi','ponti'): print(k,len(O[k]))
for p in O['ponti']: print(p)
s=json.dumps(O,separators=(',',':'),ensure_ascii=False);open(os.path.join(C.QUI,'../src/features/prato/dati.json'),'w').write(s);print(len(s)//1024,'kB')
