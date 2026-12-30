"""Padova per il motore di Open Glasgow: da OpenStreetMap (ODbL) + padova.json di SS80 a public/world.
Uso: python3 strumenti/citta.py   (circa un minuto)"""
import json,math,gzip,struct,os,sys,random
import numpy as np, shapely
from shapely import Polygon,LineString,Point,box,STRtree,MultiPolygon
from shapely.ops import unary_union,polygonize,linemerge
from multiprocessing import Pool
QUI=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,QUI)
from lib_osm import *
OUT=os.path.join(QUI,'..','public','world');T=256;SUOLO=12.0
I0,I1,J0,J1=-4,6,-7,3;AREA=box(I0*T,J0*T,(I1+1)*T,(J1+1)*T)
ROAD,WALK,YARD,GRASS,PATH,SAND,WOOD,PITCH,PLAZA,SERVICE,WATER=range(11)
SS=json.load(open(QUI+'/dati/padova.json'))
try: COR={k:v for k,v in json.load(open(QUI+'/correzioni.json')).items() if isinstance(v,dict)}
except Exception: COR={}
PRATO=json.load(open(QUI+'/../src/features/prato/dati.json')) if os.path.exists(QUI+'/../src/features/prato/dati.json') else {}
MOTORE={'secondary','tertiary','residential','unclassified','living_street','service'}
def rnd(*a): return random.Random(hash(a)).random()
def poly(p):
    if len(p)<4: return None
    g=Polygon(p); g=g if g.is_valid else g.buffer(0); return g if g.area>.5 else None
def largo(t,h):
    try: return float(t['width'].replace(',','.').split()[0])
    except Exception: pass
    n=int(t['lanes']) if t.get('lanes','').isdigit() else 0
    return max({'secondary':7.,'tertiary':6.6,'residential':5.2,'unclassified':5.2,'living_street':4.5,'service':3.6,'pedestrian':5.,'cycleway':2.4,'footway':2.,'path':2.,'track':3.}.get(h,2.),n*3.1)
# materiali del motore (src/features/ground/shader.ts): 0 asfalto 4 cubetti 10 ghiaia/ciottoli 13 asfalto vecchio 19 lastre
MAT={'asphalt':0,'sett':4,'unhewn_cobblestone':22,'cobblestone':22,'pebblestone':22,'paving_stones':19,'paved':19,'stone':19,'concrete':13,'concrete:plates':17,'fine_gravel':10,'compacted':10,'gravel':10}

# ---- edifici
def anelli(e):
    seg={'outer':[],'inner':[]}
    for m in e.get('members',[]):
        if m['type']=='way' and m['ref'] in WAY and len(WAY[m['ref']][1])>1: seg['inner' if m.get('role')=='inner' else 'outer'].append(LineString(WAY[m['ref']][1]))
    if not seg['outer']: return None
    o=unary_union(list(polygonize(unary_union(seg['outer'])))); i=unary_union(list(polygonize(unary_union(seg['inner'])))) if seg['inner'] else None
    return o.difference(i) if i is not None else o
alt={b[0]:(b[1],b[3]) for b in SS['buildings']}
ED=[]
for i,(t,p,n) in list(WAY.items()):
    if 'building' in t and n[0]==n[-1]:
        g=poly(p)
        if g is not None: ED.append((i,t,g))
usati=set()
for i,e in REL.items():
    t=e.get('tags',{})
    if 'building' in t:
        g=anelli(e)
        if g is None or g.is_empty: continue
        for m in e['members']: usati.add(m['ref'])
        for q in (g.geoms if g.geom_type=='MultiPolygon' else [g]): ED.append((i,t,q))
ED=[(i,t,(max(g.geoms,key=lambda q:q.area) if g.geom_type=='MultiPolygon' else g)) for i,t,g in ED if not(i in usati and WAY.get(i))]
ED=[(i,t,shapely.geometry.polygon.orient(g.simplify(.12),1)) for i,t,g in ED]
# doppioni: un edificio quasi tutto dentro un altro più grande
alb=STRtree([g for _,_,g in ED]);via=set()
for k,(i,t,g) in enumerate(ED):
    for q in alb.query(g):
        if q!=k and q not in via and ED[q][2].area>=g.area and k not in via and g.intersection(ED[q][2]).area>.85*g.area and not(ED[q][2].area==g.area and q>k): via.add(k)
ED=[e for k,e in enumerate(ED) if k not in via]
def altezza(i,t,g):
    if 'h' in COR.get(str(i),{}): return COR[str(i)]['h']
    try: return float(t['height'].split()[0])
    except Exception: pass
    # corpi piccoli e altissimi: nei dati SS80 l'altezza e' quella della via, non della casetta
    if i in alt: return min(alt[i][0],5.5+g.area*.02 if g.area<40 else 7.5+g.area*.05 if g.area<115 else 99)
    if t.get('building:levels','').replace('.','').isdigit(): return 1.2+3.3*float(t['building:levels'])
    b=t['building']
    if b in('garage','garages','shed','roof','kiosk','hut','greenhouse','service'): return 3.2
    if g.area<35: return 3.4+rnd(i,1)*2.5
    if g.area<70: return 6.5+rnd(i,1)*3
    return [9.6,10.4,12.6,13.2,10.8][int(rnd(i,2)*5)]+rnd(i,3)*.8
PIENI=[g for _,_,g in ED];ALB=STRtree(PIENI);TUTTI=unary_union([g.buffer(0) for g in PIENI])

# ---- portici: camminamenti coperti dentro gli edifici
COP=[(i,t,LineString(p)) for i,(t,p,n) in WAY.items() if 'highway' in t and len(p)>1 and (t.get('covered') in('yes','arcade','colonnade') or t.get('tunnel')=='building_passage')]
ALC=STRtree([l for _,_,l in COP])
def facce(k):
    """per ogni lato dell'anello esterno: 0 cortile 1 strada 2 muro in comune; profondità del portico"""
    i,t,g=ED[k];c=list(g.exterior.coords)[:-1];n=len(c);tipo=[];por=[]
    vic=[q for q in ALB.query(g.buffer(1.2)) if q!=k];cop=[COP[q] for q in ALC.query(g.buffer(1)) if COP[q][2].length>3]
    for a in range(n):
        (x0,z0),(x1,z1)=c[a],c[(a+1)%n];l=math.hypot(x1-x0,z1-z0)or 1e-6;ox,oz=(z1-z0)/l,-(x1-x0)/l
        s=[Point(x0+(x1-x0)*f+ox*.7,z0+(z1-z0)*f+oz*.7) for f in(.2,.5,.8)]
        if sum(any(PIENI[q].contains(p) for q in vic) for p in s)>=2: tipo.append(2);por.append(0);continue
        m=Point((x0+x1)/2+ox*.5,(z0+z1)/2+oz*.5);w=ALS.query(m.buffer(24));d=min((SEDI[q].distance(m) for q in w),default=99)
        libero=d<24 and not any(LineString([m,shapely.ops.nearest_points(SEDI[min(w,key=lambda q:SEDI[q].distance(m))],m)[0]]).intersection(PIENI[q]).length>.6 for q in ALB.query(m.buffer(d)))
        tipo.append(1 if libero else 0);pr=0
        if l>2.2 and cop:
            for _,ct,cl in cop:
                v=[];
                for f in(.15,.35,.5,.65,.85):
                    x,z=x0+(x1-x0)*f,z0+(z1-z0)*f;r=LineString([(x+ox*.8,z+oz*.8),(x-ox*5.2,z-oz*5.2)]).intersection(cl)
                    if not r.is_empty: q=r.centroid;v.append((x-q.x)*ox+(z-q.y)*oz)
                if len(v)>=3: pr=max(pr,min(4.6,max(2.6,2*float(np.median(v))))) 
        por.append(round(pr,2))
    for a,d in COR.get(str(i),{}).get('portico',{}).items():
        if int(a)<n: por[int(a)]=round(float(d),2)
    return tipo,por
# ---- sedi stradali
SEDI=[];SV=[]
for i,(t,p,n) in WAY.items():
    h=t.get('highway')
    if h and len(p)>1 and not t.get('area')=='yes' and h not in('corridor','steps') and not t.get('footway') in('crossing',) and t.get('tunnel')!='building_passage' and t.get('covered') in(None,'no'):
        SEDI.append(LineString(p));SV.append((i,t,h))
ALS=STRtree(SEDI)
TAB=json.load(open(QUI+'/larghezze.json'))
LIBERI={}
def larghezze():
    """larghezza della carreggiata; in LIBERI la distanza dalle case ai due lati (sinistra, destra di chi percorre la via)"""
    marc=[LineString(p) for t,p,n in WAY.values() if t.get('footway')=='sidewalk' and len(p)>1 and t.get('covered') in(None,'no')];alm=STRtree(marc);r=[]
    for k,(g,(i,t,h)) in enumerate(zip(SEDI,SV)):
        w=largo(t,h)
        if h in MOTORE or h in('pedestrian','cycleway'):
            d=[];m=[[],[]];fs=np.linspace(.08,.92,max(3,int(g.length/8)))
            for f in fs:
                p=g.interpolate(f,normalized=True);q=g.interpolate(min(1,f+.01),normalized=True);l=math.hypot(q.x-p.x,q.y-p.y)or 1;nx,nz=-(q.y-p.y)/l,(q.x-p.x)/l
                tot=[]
                for lato,s in enumerate((-1,1)):
                    ray=LineString([(p.x,p.y),(p.x+nx*s*12,p.y+nz*s*12)]);v=[ray.intersection(PIENI[k]) for k in ALB.query(ray)];v=[x.distance(p) for x in v if not x.is_empty];c=min(v,default=12);tot.append(c)
                    v=[ray.intersection(marc[k]) for k in alm.query(ray)];v=[x.distance(p) for x in v if not x.is_empty];v=[x for x in v if 2.6<x<c]
                    if v: m[lato].append(min(v))
                d.append(tot)
            d=np.array(d);sx,dx=np.percentile(d[:,0],30),np.percentile(d[:,1],30);lib=float(np.percentile(d.sum(1),30));LIBERI[k]=(float(sx),float(dx))
            if h=='pedestrian': w=min(max(w,2*min(sx,dx)),9)
            else:
                misurata=TAB['id'].get(str(i)) or (TAB['vie'].get(t.get('name')) if h!='service' else None) or ('width' in t and w)
                if misurata: w=float(misurata)
                elif h not in('service','cycleway'):
                    # marciapiedi disegnati a parte dai due lati: la carreggiata sta in mezzo; senza, nelle vie larghe c'è posto per la sosta
                    if min(len(x) for x in m)>.5*len(fs): w=max(w,min(11.,float(np.median(m[0])+np.median(m[1]))-2.4))
                    elif lib>=15: w=max(w,7. if t.get('oneway')=='yes' else 7.4)
                    elif lib>=11: w=max(w,6.)
                if lib<w+2.2: w=max(2.6,min(w,lib-(1.8 if lib>5.4 else .9)))
        r.append(round(float(w),2))
    return r
def mezze(k,w):
    """mezza carreggiata a sinistra e a destra dell'asse: dove una casa è più vicina il cordolo si stringe da quel lato"""
    sx,dx=LIBERI.get(k,(12,12));f=lambda c:max(1.2,min(w/2,c-(.9 if c+w/2>4 else .45)));return f(sx),f(dx)

TRAM=[LineString(p) for t,p,n in WAY.values() if t.get('railway')=='tram' and t.get('name') and len(p)>1]
FERMATE=[(t.get('name'),p) for t,p in NTAG.values() if t.get('railway')=='tram_stop' and t.get('public_transport')=='stop_position']
def tratto(l,a,b): return shapely.ops.substring(l,max(0,a),min(l.length,b))
def binario(p): return min(TRAM,key=lambda l:l.distance(Point(p)))
def banchine():
    """marciapiedi delle fermate: 28 m x 2.6, dal lato della pensilina o del marciapiede"""
    tetti=unary_union([g for i,t,g in ED if t['building']=='roof' and g.area<60]);r=[]
    for nome,p in FERMATE:
        l=binario(p);s=l.project(Point(p));q=tratto(l,s-14,s+14);v=[]
        for sg in(1,-1):
            b=q.buffer(sg*3.95,single_sided=True,cap_style='flat',join_style='mitre').difference(q.buffer(1.32));v.append((b.intersection(tetti).area-sum(b.intersection(o.buffer(1.4)).area for o in TRAM if o is not l)*5-b.intersection(TUTTI.difference(tetti)).area*5+(.01 if sg<0 else 0),b))
        r.append(max(v,key=lambda x:x[0])[1])
    return r
def pol(g): return unary_union([q for q in shapely.get_parts(g) if q.geom_type=='Polygon' and q.area>.01])
def sottrai(a,b): return a if b.is_empty else a.difference(b)
def cella(args):
    i,j,cl=args;b=box(i*T,j*T,(i+1)*T,(j+1)*T)
    parti=[(c,shapely.intersection(shapely.from_wkb(g),b)) for c,g in cl]
    X,Z=np.meshgrid(np.arange(64),np.arange(64));q=shapely.box(i*T+X.ravel()*4,j*T+Z.ravel()*4,i*T+X.ravel()*4+4,j*T+Z.ravel()*4+4)
    cell=np.full(4096,255,np.uint8);pt=[];gr={}
    for c,g in parti:
        if g.is_empty: continue
        shapely.prepare(g);dentro=shapely.contains(g,q) if True else 0;cell[dentro]=c
    mis=np.where(cell==255)[0];V=[];G=[];n=0
    for c,g in parti:
        if g.is_empty or not len(mis): continue
        s=mis[shapely.intersects(g,q[mis])]
        if not len(s): continue
        f=shapely.intersection(g,q[s]);f=shapely.get_parts(f);f=f[(shapely.get_type_id(f)==3)];f=f[shapely.area(f)>.0008]
        if not len(f): continue
        tr=shapely.get_parts(shapely.constrained_delaunay_triangles(f));tr=tr[shapely.area(tr)>.0004]
        if not len(tr): continue
        co=shapely.get_coordinates(tr).reshape(-1,4,2)[:,:3];A=(co[:,1,0]-co[:,0,0])*(co[:,2,1]-co[:,0,1])-(co[:,1,1]-co[:,0,1])*(co[:,2,0]-co[:,0,0]);co[A>0]=co[A>0][:,::-1]
        G.append((c,n,len(co)*3));n+=len(co)*3;V.append(np.c_[co.reshape(-1,2),np.full(len(co)*3,c)])
    if V:
        v=np.concatenate(V);v=np.c_[np.clip(np.round((v[:,:2]-[i*T,j*T])/T*65535),0,65535),v[:,2]].astype(np.uint16);u,ix=np.unique(v,axis=0,return_inverse=True);ix=ix.ravel();u=u[:,:2]
    else: u=np.zeros((0,2),np.uint16);ix=np.zeros(0,int)
    return i,j,cell,u,ix,G
def pacco(nome,meta,arr):
    TY={'uint8':1,'int8':1,'uint16':2,'int16':2,'uint32':4,'int32':4,'float32':4};A={};o=0;B=[]
    for k,a in arr.items():
        a=np.ascontiguousarray(a);p=(-o)%4;B.append(b'\0'*p);o+=p;A[k]=[a.dtype.name,o,int(a.size)];b=a.tobytes();B.append(b);o+=len(b)
    h=json.dumps({'meta':meta,'arrays':A},separators=(',',':'),ensure_ascii=True).encode();h+=b' '*((-len(h))%4)
    os.makedirs(os.path.dirname(nome),exist_ok=True);open(nome,'wb').write(gzip.compress(struct.pack('<I',len(h))+h+b''.join(B),7,mtime=0))
def linee(g):
    if g.is_empty: return []
    if g.geom_type=='LineString': return [g]
    return [q for q in getattr(g,'geoms',[]) for q in linee(q)]

def main():
    LAR=larghezze();print('vie',len(SEDI),'edifici',len(ED),'coperti',len(COP))
    # acqua a cielo aperto: canale dell'isola + tratti di canale + fossati
    isola=poly(WAY[56094307][1]);can=anelli(REL[10832473]);acque=[can]
    for i,(t,p,n) in WAY.items():
        if t.get('natural')=='water' and i not in(439696922,781364522,895823455,895823451) and n[0]==n[-1]:
            g=poly(p)
            if g is not None: acque.append(g)
    ponti=unary_union([poly(WAY[i][1]).buffer(.05) for i in(781367141,781367933,781367934,781367935)]);acqua=unary_union(acque)
    vp=unary_union([SEDI[k].buffer(LAR[k]/2+1.2,cap_style='flat') for k,(i,t,h) in enumerate(SV) if t.get('bridge') in('yes','viaduct') or h in('secondary','tertiary','residential')])
    fuori=unary_union([g for g in shapely.get_parts(sottrai(acqua.difference(can),vp)) if g.area>45 or g.distance(vp)>3]);buco=unary_union([sottrai(can,ponti),fuori])
    def areali(f): return unary_union([g for g in(poly(p) for t,p,n in WAY.values() if n and n[0]==n[-1] and f(t)) if g is not None])
    # Piazza delle Erbe: OpenStreetMap ha solo le vie attorno, non l'area
    piazze_=[Polygon([(-107,-957),(-107,-930),(-36,-911),(-6,-903),(0,-929),(6,-938),(-12,-955),(-25,-975)]).difference(TUTTI)]
    prato=poly(WAY[37719894][1]);parch=areali(lambda t:t.get('amenity')=='parking' and t.get('parking') not in('underground','multi-storey'))
    verde=areali(lambda t:t.get('landuse') in('grass','forest','flowerbed','village_green','meadow') or t.get('leisure') in('garden','park','dog_park') and t.get('name')!='Isola Memmia');campo=areali(lambda t:t.get('leisure')=='pitch')
    piazze=areali(lambda t:t.get('highway') in('pedestrian','footway') and t.get('area')=='yes' or t.get('place')=='square' and t.get('name')!='Prato della Valle');piazze=unary_union([piazze]+piazze_)
    strada=[];marcia=[];sent=[];muri=unary_union([g for i,t,g in ED if t['building']!='roof']);VICINE,VICINISSIME=muri.buffer(.9,join_style='mitre'),muri.buffer(.4,join_style='mitre')
    for g,w,(i,t,h) in zip(SEDI,LAR,SV):
        if t.get('footway')=='sidewalk': marcia.append(g.buffer(1.1)); continue
        if h in MOTORE: strada.append(g.buffer(w/2).difference(VICINE if w>4.4 else VICINISSIME)); (marcia.append(g.buffer(w/2+2.2)) if h!='service' else 0)
        elif h in('pedestrian','cycleway'): marcia.append(g.buffer(max(w,3)/2+.6))
        else: sent.append((g,w,t))
    for i,t,l in COP: marcia.append(l.buffer(2.6))
    parchi=verde.buffer(.5)
    ghiaia=[];pav=[]
    for g,w,t in sent: (ghiaia if (t.get('surface') in('fine_gravel','compacted','gravel','ground') or g.within(verde.buffer(4)) and t.get('surface') not in('asphalt','paving_stones','sett')) else pav).append(g.buffer(w/2))
    # la piazza del Prato: area OpenStreetMap, con i due ritagli a est che nella foto aerea sono piazza
    prato=unary_union([prato,unary_union([Polygon([(184,92),(175,96),(155,41),(164,37)]),Polygon([(90,-112),(96,-117),(106,-113),(114,-100),(123,-73)])]).difference(unary_union(strada))]);prato=max(shapely.get_parts(prato.buffer(1).buffer(-1)),key=lambda q:q.area)
    strada=unary_union(strada+[parch]).difference(unary_union([isola,buco,prato]))
    # l'anello attorno al canale: erba, vialetti e statue, poi l'asfalto della piazza
    anello=can.union(isola).buffer(0);orlo=unary_union([poly(WAY[i][1]) for i in(781361999,781362000,781362001,781362002)])
    marcia=unary_union(marcia+pav+[piazze]);largo_=unary_union([marcia,strada,TUTTI]);chiuso=largo_.buffer(2.4,join_style='mitre').buffer(-2.4,join_style='mitre');marcia=unary_union([marcia,chiuso.difference(strada).difference(TUTTI)])
    setti=poly(WAY[189026648][1]);giro=prato.buffer(32).difference(TUTTI.buffer(.02));giro=unary_union([g for g in shapely.get_parts(giro) if g.intersects(prato)]).intersection(prato.buffer(32)).buffer(-1.2).buffer(1.25).difference(prato.buffer(-1)).difference(strada).difference(TUTTI).difference(verde);marcia=unary_union([marcia,giro])
    strada=sottrai(strada,unary_union([setti,orlo.buffer(.01),piazze]))
    # Prato: fra la strada ad anello e la piazza è tutto asfalto, niente strisce di marciapiede; il tram corre sulla strada
    libero_=unary_union([TUTTI.buffer(1.6),setti,orlo,piazze,buco,verde]);zona=prato.buffer(24);bin_=unary_union([l.buffer(1.55,cap_style='flat') for l in TRAM]).difference(TUTTI.buffer(.3))
    q=unary_union([strada.intersection(zona),bin_.intersection(zona)]);q=q.buffer(5.6,join_style='mitre').buffer(-5.6,join_style='mitre').difference(libero_).difference(strada);q=unary_union([g for g in shapely.get_parts(q.buffer(-.02).buffer(.04)) if g.distance(prato)<.4 or g.intersects(bin_) or g.distance(unary_union(TRAM))<7 and g.distance(TUTTI)>4]);strada=unary_union([strada,q,bin_.difference(unary_union([buco,orlo,isola]))]).difference(prato)
    # la piazza (area OpenStreetMap) è un piano rialzato d'asfalto chiaro: la carreggiata le gira intorno e arriva fino al suo cordolo
    a=unary_union([strada.intersection(zona),prato]).buffer(3.2,join_style='mitre').buffer(-3.2,join_style='mitre').difference(prato).difference(libero_);strada=unary_union([strada,a])
    # raccordi: angoli dei marciapiedi arrotondati, niente schegge
    strada=unary_union([strada,strada.buffer(2.2).buffer(-2.2).difference(unary_union([TUTTI.buffer(1.2),buco,orlo,isola,piazze,setti,verde,prato]))])
    strada=pol(strada);marcia=pol(marcia);centro=box(-420,-900,480,330)
    sl=unary_union([strada,marcia,TUTTI]).buffer(0);sl=sl.buffer(5,join_style='mitre').buffer(-5,join_style='mitre').difference(unary_union([strada,marcia,TUTTI,buco,verde,isola,orlo]));marcia=pol(unary_union([marcia]+[g for g in shapely.get_parts(sl) if g.geom_type=='Polygon' and g.intersects(centro) and g.distance(strada)<4.5]))
    BAN=banchine();strada=strada.difference(unary_union(BAN));strada=strada.buffer(-.5,join_style='mitre').buffer(.5,join_style='mitre')
    marcia=unary_union([marcia,setti]+BAN).difference(strada);sottile=marcia.difference(marcia.buffer(-.5).buffer(.52));sottile=unary_union([g for g in shapely.get_parts(sottile) if g.area>.3 and g.distance(strada)<.02 and g.buffer(.02).intersection(strada).area>.012*math.sqrt(g.area)])
    strada=unary_union([strada,sottile.difference(unary_union([buco,orlo,isola,prato]))]).buffer(.05,join_style='mitre').buffer(-.05,join_style='mitre').simplify(.03)
    strada=unary_union([strada]+[Polygon(r) for g in shapely.get_parts(strada) if g.geom_type=='Polygon' for r in g.interiors if Polygon(r).area<11 and not any(b.intersects(Polygon(r)) for b in BAN+[TUTTI,buco])])
    # avanzi fra la piazza e la carreggiata: sono piazza, non marciapiede
    av=pol(marcia.intersection(prato.buffer(14)).difference(unary_union([strada,TUTTI.buffer(5),setti,verde,anello.buffer(7)]+BAN)));av=[g for g in shapely.get_parts(av.buffer(-.4).buffer(.41)) if g.distance(prato)<.5 and g.area<500];prato=pol(unary_union([prato]+av).buffer(.3,join_style='mitre').buffer(-.3,join_style='mitre')).difference(strada)
    ghiaia=unary_union(ghiaia);bordo=anello.buffer(7.5).difference(anello)
    # classi disgiunte
    fine=[];preso=buco
    def metti(c,g):
        nonlocal preso
        g=sottrai(pol(shapely.set_precision(pol(shapely.make_valid(g).intersection(AREA)),.01)),preso)
        g=unary_union([q for q in shapely.get_parts(g) if q.geom_type=='Polygon' and q.area>.05]);fine.append((c,g));preso=unary_union([preso,g])
    dentro=isola.union(ponti)
    metti(PATH,unary_union([ghiaia.intersection(isola),ponti]));metti(GRASS,unary_union([orlo,isola]).intersection(unary_union([orlo,verde])))
    c0=Point(40.4,8.3);assi=unary_union([LineString([(b['cx'],b['cz']),(40.4,8.3)]).buffer(4.6) for b in SS['bridgeMeta']])
    metti(PATH,unary_union([assi,c0.buffer(17),isola.difference(isola.buffer(-3.2))]).intersection(isola));metti(GRASS,isola)
    metti(WALK,anello.buffer(6).difference(anello));metti(PLAZA,prato);metti(ROAD,strada);metti(WALK,marcia.difference(verde.difference(piazze).buffer(-1.5)) if False else marcia);metti(PATH,ghiaia)
    metti(PITCH,campo);metti(GRASS,verde);metti(YARD,AREA)
    ROADG=next(g for c,g in fine if c==ROAD)
    print('classi',[(c,round(g.area)) for c,g in fine])
    try:
        from matplotlib import pyplot
    except Exception: pass
    per={}
    for c,g in fine: per.setdefault(c,[]).append(g)
    cl=[(c,shapely.to_wkb(unary_union(g))) for c,g in per.items()]
    with Pool(4) as P:
        cel=P.map(cella,[(i,j,cl) for i in range(I0,I1+1) for j in range(J0,J1+1)],chunksize=4);fac=P.map(facce,range(len(ED)),chunksize=60)
    # ---- edifici per tessera
    per_t={}
    for k,(i,t,g) in enumerate(ED):
        c=g.centroid;per_t.setdefault((math.floor(c.x/T),math.floor(c.y/T)),[]).append(k)
    nport=sum(any(f[1]) for f in fac);print('edifici con portico',nport)
    # ---- alberi, arredi, auto
    AL=[];U=TUTTI.buffer(1)
    def albero(x,z,k,s=1.):
        if (k,x)==0: return
        p=Point(x,z)
        if U.contains(p) or buco.buffer(.8).contains(p) or ROADG.contains(p): return
        AL.append((x,z,k,s))
    noti=[]
    for i,(t,p) in NTAG.items():
        if t.get('natural')=='tree': noti.append(p)
    for x,z in SS['trees']: noti.append((x,z))
    griglia=set()
    for x,z in noti:
        q=(round(x/2.5),round(z/2.5))
        if q in griglia: continue
        griglia.add(q);albero(x,z,6 if isola.contains(Point(x,z)) else [0,6,7][int(rnd(x,z)*3)],1.1)
    for i,(t,p,n) in WAY.items():
        if t.get('natural')=='tree_row' and len(p)>1:
            l=LineString(p)
            for s in np.arange(2,l.length,7.5): q=l.interpolate(s);albero(q.x,q.y,0)
    bos=verde.difference(isola.buffer(14)).difference(ghiaia.buffer(1.4)).buffer(-2.2)
    for g in shapely.get_parts(bos):
        if g.area<40: continue
        x0,z0,x1,z1=g.bounds;shapely.prepare(g);R=random.Random(int(g.area*10));m=[]
        for _ in range(int(g.area/42)):
            x,z=R.uniform(x0,x1),R.uniform(z0,z1)
            if g.contains(Point(x,z)) and all((x-a)**2+(z-b)**2>49 for a,b in m): m.append((x,z));albero(x,z,R.choice([0,1,3,7,9,12,11,0,17]),R.uniform(.7,1.05))
    PR=[];nomi=json.load(open(QUI+'/dati/index_glasgow.json'))['props'];pid={n:k for k,n in enumerate(nomi)}
    LUCI=[]
    zonap=anello.buffer(16)
    def arredo(n,x,z,yaw,v=0):
        p=Point(x,z)
        if zonap.contains(p): return False
        if ROADG.contains(p) or buco.contains(p) or TUTTI.contains(p): return False
        PR.append((x,z,pid[n],int((yaw%(2*math.pi))/(2*math.pi)*65535),v));return True
    for i,(t,p) in NTAG.items():
        n={'bench':'bench','waste_basket':'bin'}.get(t.get('amenity')) or {'bollard':'bollard'}.get(t.get('barrier'))
        if n:
            d=float(t.get('direction',0)) if t.get('direction','').replace('.','').isdigit() else rnd(i)*360;arredo(n,*p,math.radians(180-d))
        if t.get('amenity')=='bicycle_parking':
            for k in range(-2,3): arredo('bike_rack',p[0]+k*.9,p[1],0)
    for g,w,(i,t,h) in zip(SEDI,LAR,SV):
        if h not in MOTORE or h=='service' : continue
        passo=26;k=0
        for s in np.arange(9,g.length-4,passo):
            p,q=g.interpolate(s),g.interpolate(s+.5);l=math.hypot(q.x-p.x,q.y-p.y)or 1;ux,uz=(q.x-p.x)/l,(q.y-p.y)/l;sd=1 if k%2 else -1;k+=1
            x,z=p.x-uz*sd*(w/2+.55),p.y+ux*sd*(w/2+.55);LUCI.append((x,z,0))
            if w>6 and not U.contains(Point(x,z)): arredo('lamp',x,z,math.atan2(-(-uz*sd),-(ux*sd)))
    for q in PRATO.get('lampioni',[]): LUCI.append((q[0],q[1],0))
    CA=[]
    for i,(t,p,n) in WAY.items():
        if t.get('amenity')=='parking_space' and n[0]==n[-1]:
            g=poly(p)
            if g is None or g.area<8 or g.area>30 or rnd(i,8)>.62 or TUTTI.intersects(g): continue
            r=list(g.minimum_rotated_rectangle.exterior.coords);a,b=(r[0],r[1]),(r[1],r[2]);L=lambda s:math.dist(*s);s=a if L(a)>L(b) else b;c=g.centroid
            CA.append((c.x,c.y,math.atan2(s[1][0]-s[0][0],s[1][1]-s[0][1])+(math.pi if rnd(i,9)>.5 else 0)))
    # ---- segni a terra
    SEG={}
    def enc(v): return int(min(65535,max(0,round((v+32)*200))))
    # ---- segni a terra (src/features/ground/marks.ts): solo segnaletica italiana, bianca; blu gli stalli a pagamento
    SEG={}
    def enc(v): return int(min(65535,max(0,round((v+32)*200))))
    def segno(tp,x0,z0,x1,z1,what,hw,w3,da=0.):
        """w3 può essere una funzione dell'ascissa di partenza (il segno viene tagliato alla tessera)"""
        r=(hw if hw<200 else 9)+1;L=math.dist((x0,z0),(x1,z1)) or 1e-6
        for ti in range(math.floor((min(x0,x1)-r)/T),math.floor((max(x0,x1)+r)/T)+1):
            for tj in range(math.floor((min(z0,z1)-r)/T),math.floor((max(z0,z1)+r)/T)+1):
                ox,oz=ti*T,tj*T;f0,f1=0.,1.;ok=True
                for p,d,lo in((x0,x1-x0,ox-30),(z0,z1-z0,oz-30)):
                    if abs(d)<1e-9: ok=ok and lo<=p<=lo+T+60;continue
                    a,b=sorted(((lo-p)/d,(lo+T+60-p)/d));f0=max(f0,a);f1=min(f1,b)
                if not ok or f1<=f0: continue
                P=lambda f:enc(x0+(x1-x0)*f-ox)|enc(z0+(z1-z0)*f-oz)<<16
                SEG.setdefault((ti,tj),[]).append((P(f0),P(f1),tp|(what&255)<<8|(min(65535,int(round(hw*1000))) if tp!=0 else int(hw))<<16,int(w3(da+f0*L) if callable(w3) else w3)&0xffffffff))
    BED,LINE,SYM,SURF,BAND,RAMP=0,1,4,6,17,40;BIANCO,FASCIA,BLU,FERRO=0,1,6,7
    lo16=lambda s:int(round(s*100))%54900
    def linea(g,colore=BIANCO,hw=.06,on=0,per=0):
        for q in linee(g):
            s=0
            for a,b in zip(q.coords,q.coords[1:]): segno(LINE,*a,*b,colore,hw,(lambda u:lo16(u)|int(on*20)<<16|int(per*20)<<24) if per else 0,s);s+=math.dist(a,b)
    def fascia(g,stuff,hw,on,e=0.):
        """lastre o cubetti posati lungo la linea: on 2 marciapiede, 4 strada; e = quanto prolungare i capi"""
        for q in linee(g):
            c=list(q.coords);s=0
            for k,(a,b) in enumerate(zip(c,c[1:])):
                l=math.dist(a,b)
                if l<.02: continue
                ux,uz=(b[0]-a[0])/l,(b[1]-a[1])/l;A=e if k==0 else 0;B=e if k==len(c)-2 else 0
                for j,(p,o) in enumerate(((a,c[k-1] if k else None),(b,c[k+2] if k+2<len(c) else None))):
                    if o is None: continue
                    m=math.dist(p,o) or 1;v=((p[0]-o[0])/m,(p[1]-o[1])/m) if j==0 else ((o[0]-p[0])/m,(o[1]-p[1])/m);ang=math.acos(max(-1,min(1,v[0]*ux+v[1]*uz)));x=min(1.5,hw*math.tan(ang/2)+.01)
                    if j: B=x
                    else: A=x
                segno(BAND,a[0]-ux*A,a[1]-uz*A,b[0]+ux*B,b[1]+uz*B,stuff,hw,(lambda u:lo16(u)|on<<16),s-A+20);s+=l
    def dirz(g,s,v=1): a,b=g.interpolate(max(0,s-.6)),g.interpolate(min(g.length,s+.6));l=math.hypot(b.x-a.x,b.y-a.y) or 1;return (b.x-a.x)/l*v,(b.y-a.y)/l*v
    PIETRA={4,17,19,22};mat=lambda k:MAT.get(SV[k][1].get('surface'),0 if SV[k][2] in MOTORE or SV[k][2]=='cycleway' else 19)
    NV={}
    for k,(i,t,h) in enumerate(SV):
        if h in MOTORE:
            ids=[q for q in WAY[i][2] if q in NODE]
            for a,q in enumerate(ids): NV.setdefault(q,[]).append((k,a in(0,len(ids)-1)))
    def altre(k,q):
        """vie che si incontrano nel nodo q senza essere la continuazione di k"""
        g=SEDI[k];p=Point(NODE[q]);ux,uz=dirz(g,g.project(p));r=[]
        for o,capo in NV.get(q,[]):
            if o==k: continue
            vx,vz=dirz(SEDI[o],SEDI[o].project(p))
            if capo and abs(ux*vx+uz*vz)>.82 and mat(o)==mat(k): continue
            r.append(o)
        return r
    ord_=sorted((k for k in range(len(SEDI)) if SV[k][2] in MOTORE),key=lambda k:({'service':0,'secondary':3,'tertiary':3}.get(SV[k][2],2),mat(k)==0,LAR[k]))
    # 1. carreggiate: lastre, cubetti, ciottoli posati lungo la via; usura e rappezzi sull'asfalto
    for k in ord_:
        g,w,(i,t,h)=SEDI[k],LAR[k],SV[k];m=mat(k);ids=[q for q in WAY[i][2] if q in NODE];l=g.simplify(.06);c=list(l.coords);s=0;N=len(c)
        capi=[]
        for q in(ids[0],ids[-1]):
            v=altre(k,q);a=[LAR[o]/2 for o in v if mat(o)!=m and SV[o][2]!='service'];capi.append(-max(a)+.2 if a else max([LAR[o]/2 for o in v if mat(o)==m]+[.4]))
        senso=1 if t.get('oneway')=='yes' else 2;nc=int(t['lanes']) if t.get('lanes','').isdigit() else senso
        for a,b in enumerate(zip(c,c[1:])):
            (x0,z0),(x1,z1)=b;d=math.dist(*b)
            if d<.05: continue
            ux,uz=(x1-x0)/d,(z1-z0)/d;A,B=(capi[0] if a==0 else .5),(capi[1] if a==N-2 else .5)
            if m==0: A,B=min(A,0),min(B,0)
            if d+A+B<.3: s+=d;continue
            hw=min(24.,w/2+(1.4 if m in PIETRA else 0));H=int(hw*10);W=0 if h=='service' or g.length<30 else int(w*5);eta=0 if m in PIETRA or any(g.distance(l)<2 for l in TRAM) else 1
            segno(BED,x0-ux*A,z0-uz*A,x1+ux*B,z1+uz*B,m,H|H<<8,(lambda u:W|W<<8|(min(nc,4)|eta<<6)<<16|(int(round(u*2))&255)<<24),s-A+20);s+=d
    # 2. vie pedonali e portici: lastre nel verso del cammino
    for i,t,l in COP: fascia(l,19,2.9,2,1.)
    for k,(i,t,h) in enumerate(SV):
        if h=='pedestrian' and t.get('area')!='yes': fascia(SEDI[k].simplify(.06),mat(k),max(LAR[k],3)/2+.7,2,1.2)
        elif h not in MOTORE and t.get('footway')!='sidewalk' and mat(k)!=19: fascia(SEDI[k].simplify(.06),mat(k),max(LAR[k]/2+.6,1.4),2,.4)
    def rett(g,m,asse=None,on=2):
        r=list(g.minimum_rotated_rectangle.exterior.coords)
        if asse is not None:
            c=g.centroid;ux,uz=asse;P=[((x-c.x)*ux+(z-c.y)*uz,-(x-c.x)*uz+(z-c.y)*ux) for x,z in g.exterior.coords];u0,u1,v0,v1=min(p[0] for p in P),max(p[0] for p in P),min(p[1] for p in P),max(p[1] for p in P);F=lambda u,v:(c.x+ux*u-uz*v,c.y+uz*u+ux*v);r=[F(u0,v0),F(u1,v0),F(u1,v1),F(u0,v1)]
        q=r if math.dist(r[0],r[1])>math.dist(r[1],r[2]) else r[1:4]+r[:1]
        segno(BAND,(q[0][0]+q[3][0])/2,(q[0][1]+q[3][1])/2,(q[1][0]+q[2][0])/2,(q[1][1]+q[2][1])/2,m,min(65,math.dist(q[1],q[2])/2),(lambda u:lo16(u)|on<<16),0)
    for i,(t,p,n) in WAY.items():
        if t.get('area')=='yes' and t.get('highway') in('pedestrian','footway') and i not in(781367141,781367933,781367934,781367935):
            g=poly(p)
            if g is None or g.area<25: continue
            asse=None
            if i in(149760507,58677883): f=max((q for q in ED if q[1].get('building') in('church','basilica','cathedral') and q[2].distance(g)<8),key=lambda q:q[2].area,default=None);asse=None if f is None else (lambda r:((r[1][0]-r[0][0])/math.dist(r[0],r[1]),(r[1][1]-r[0][1])/math.dist(r[0],r[1])))(list(f[2].minimum_rotated_rectangle.exterior.coords))
            rett(g,MAT.get(t.get('surface'),19),asse)
    # 3. strisce pedonali: a misura della carreggiata vera, con gli scivoli
    ZEB=[];strisce=0;shapely.prepare(ROADG);TR=unary_union([l.buffer(1.3) for l in TRAM])
    for i,(t,p) in NTAG.items():
        if t.get('highway')!='crossing' or t.get('crossing') in('unmarked','no') or t.get('crossing:markings')=='no' or t.get('crossing') is None and 'crossing:markings' not in t: continue
        v=[k for k,_ in NV.get(i,[]) if SV[k][2]!='service']
        if not v or any(math.dist(p,z[0])<4 for z in ZEB): continue
        k=v[0];g=SEDI[k];ux,uz=dirz(g,g.project(Point(p)));m=9.5;r=LineString([(p[0]+uz*m,p[1]-ux*m),(p[0]-uz*m,p[1]+ux*m)]).intersection(ROADG);r=[q for q in linee(r) if q.distance(Point(p))<.3]
        if not r: continue
        (x0,z0),(x1,z1)=r[0].coords[0],r[0].coords[-1];L=r[0].length
        if L<2.4 or L>17 or any(z[2].buffer(-1).intersects(r[0].buffer(1.2,cap_style='flat')) for z in ZEB): continue
        hw=1.5 if SV[k][2]=='tertiary' else 1.25;n=int((L-.3)//1.);pr=(L-(n-.5))/2 if n>1 else .2;ex,ez=(x1-x0)/L,(z1-z0)/L
        segno(LINE,x0+ex*pr,z0+ez*pr,x1-ex*pr,z1-ez*pr,BIANCO,hw,10<<16|20<<24);strisce+=1;ZEB.append((p,k,LineString([(x0,z0),(x1,z1)]).buffer(hw+1.6,cap_style='flat')))
        for(x,z,s) in((x0,z0,-1),(x1,z1,1)):
            q=Point(x+ex*s*1.2,z+ez*s*1.2)
            if not TUTTI.contains(q) and not ROADG.contains(q) and not buco.contains(q): segno(RAMP,x,z,x+ex*s*1.15,z+ez*s*1.15,0,1.1,0)
    ZG=unary_union([z[2] for z in ZEB]);STOP=[]
    # 4. arresto e dare precedenza
    def arresto(k,s,v,tipo,limite=True):
        g=SEDI[k];t=SV[k][1];w=LAR[k];solo=t.get('oneway')=='yes'
        for z in ZEB:
            if z[1]==k or g.distance(Point(z[0]))<.5:
                d=g.project(Point(z[0]))
                if abs(d-s)<7: s=d-v*(2.6 if tipo=='s' else 2.4)
        s=min(max(s,.6),g.length-.6);p=g.interpolate(s);ux,uz=dirz(g,s,v);nx,nz=-uz,ux  # a destra di chi guida
        a,b=(-w/2+.25,w/2-.2) if solo else (.12,w/2-.2)
        if b-a<1.5: return
        if tipo=='s': segno(LINE,p.x+nx*a,p.y+nz*a,p.x+nx*b,p.y+nz*b,BIANCO,.22,0)
        else:
            n=max(1,round((b-a)/2.4));q=(b-a)/n
            for j in range(n): c=a+q*(j+.5);segno(SYM,p.x+nx*c-ux*.55,p.y+nz*c-uz*.55,p.x+nx*c+ux*.0,p.y+nz*c+uz*.0,60,q/2,0)
        STOP.append((p.x,p.y))
    for i,(t,p) in NTAG.items():
        h=t.get('highway')
        if h not in('stop','give_way','traffic_signals') or i not in NV: continue
        tp='g' if h=='give_way' else 's'
        for k,capo in NV[i]:
            g=SEDI[k];s=g.project(Point(p));d=t.get('direction') or t.get('traffic_signals:direction');solo=SV[k][1].get('oneway')=='yes'
            if SV[k][2]=='service' and h!='stop': continue
            if h=='traffic_signals' and len(NV[i])>1:
                m=max(LAR[o]/2 for o,_ in NV[i] if o!=k)+1.2
                if g.length<m+4: continue
                if s>g.length-1: arresto(k,g.length-m,1,'s')
                elif s<1 and not solo: arresto(k,m,-1,'s')
                continue
            v=-1 if d=='backward' and not solo else 1 if d=='forward' or solo else (1 if s>g.length/2 else -1);arresto(k,s,v,tp)
    # 5. mezzerie, corsie, margini: solo sull'asfalto, interrotti agli incroci e alle strisce
    INC=[]
    for k,(i,t,h) in enumerate(SV):
        if h not in('secondary','tertiary','residential','unclassified') or mat(k)!=0: INC.append(None);continue
        g=SEDI[k];v=[];ids=[q for q in WAY[i][2] if q in NODE]
        for q in ids:
            for o in altre(k,q):
                if SV[o][2]!='service' or LAR[o]>3.5: v.append(tratto(SEDI[o],*(lambda s:(s-9,s+9))(SEDI[o].project(Point(NODE[q])))).buffer(LAR[o]/2+1.1,cap_style='flat'))
        for o in ALS.query(g.buffer(w0:=LAR[k]/2)):
            if o!=k and SV[o][2] in MOTORE and (SV[o][2]!='service' or LAR[o]>3.5): v.append(SEDI[o].buffer(LAR[o]/2-.15,cap_style='flat'))
        INC.append(unary_union(v+[ZG]))
    for k,(g,w,(i,t,h)) in enumerate(zip(SEDI,LAR,SV)):
        if INC[k] is None or g.length<9 or h in('residential','unclassified') and not(w>=5.2 and t.get('name') in('Prato della Valle','Corso Vittorio Emanuele II','Via Beato Luca Belludi','Riviera Ruzante','Riviera Tito Livio','Riviera del Businello','Via Cavazzana')): continue
        solo=t.get('oneway')=='yes';n=int(t['lanes']) if t.get('lanes','').isdigit() else (1 if solo else 2);l=g.simplify(.05);cor=l.buffer(w/2+.4,cap_style='flat')
        for q in range(n+1):
            o=-w/2+w*q/n if 0<q<n else (-w/2+.22 if q==0 else w/2-.22)
            m=l if abs(o)<.05 else l.offset_curve(-o,join_style='mitre')
            m=m.intersection(ROADG).difference(INC[k])
            if 0<q<n:
                mezzo=not solo and abs(o)<.05;m=unary_union([x for x in linee(m) if x.length>2.5]) if not m.is_empty else m
                if mezzo and n>2: linea(m)
                else: linea(m,on=3,per=7.5)
            else:
                # margine: bianco continuo, solo dove c'è asfalto anche oltre o il cordolo è vicino
                m=m.difference(TR.buffer(.2));linea(unary_union([x for x in linee(m) if x.length>4]) if not m.is_empty else m)
        for f,sg in((1,'forward'),(-1,'backward')):
            z=t.get('turn:lanes:'+sg)
            if not z: continue
            z=z.split('|');c=w/n;gg=l if f>0 else LineString(list(l.coords)[::-1])
            for s in(gg.length-14,gg.length-38):
                if s<6: continue
                p=gg.interpolate(s);ux,uz=dirz(gg,s)
                for j,x in enumerate(z): o=c*(j+.5);a=(p.x-uz*o,p.y+ux*o);segno(SYM,a[0]-ux*2,a[1]-uz*2,a[0]+ux*2,a[1]+uz*2,{'right':3,'left':2,'through;right':5,'none':1,'through':1,'through;left':4}.get(x,1),.75,0)
    # 6. stalli: blu dove si paga (vicino alla piazza), bianchi altrove; lati in comune una volta sola
    fatti=set();paga=[poly(p) for t,p,n in WAY.values() if t.get('amenity')=='parking' and t.get('fee')=='yes' and n[0]==n[-1]]
    for i,(t,p,n) in WAY.items():
        if t.get('amenity')=='parking_space' and n[0]==n[-1] and len(p)==5:
            g=poly(p)
            if g is None: continue
            blu=t.get('parking_space')!='disabled' and any(q is not None and q.distance(g)<3 for q in paga)
            for a,b in zip(p,p[1:]):
                q=(round((a[0]+b[0])/.7),round((a[1]+b[1])/.7))
                if any((q[0]+x,q[1]+y) in fatti for x in(-1,0,1) for y in(-1,0,1)): continue
                fatti.add(q);segno(LINE,*a,*b,FASCIA if t.get('parking_space')=='disabled' else BLU if blu else BIANCO,.06,0)
    # 7. tram SIR1: una sola rotaia guida in una fascia di calcestruzzo, due fasce scure per le ruote
    for l in TRAM:
        q=l.simplify(.03);fascia(q,17,1.22,4,.3)
        for o in(-.84,.84): fascia(q.offset_curve(o,join_style='mitre'),34,.27,4,.1)
        linea(q,FERRO,.075)
    print('strisce',strisce,'arresti',len(STOP),'segni',sum(len(v) for v in SEG.values()),'max per tessera',max(len(v) for v in SEG.values()))
    # ---- scrivi le tessere
    H=np.zeros((67,67),np.int16);H[0,0]=int(SUOLO*100);tess=[]
    def loc(v,o): return np.clip(np.round((np.asarray(v,float).reshape(-1,2)-o)*50),-32767,32767).astype(np.int16).ravel()
    duro=unary_union([TUTTI.buffer(9),strada.buffer(5)]);shapely.prepare(duro);shapely.prepare(isola)
    def variante(i,j):
        X,Z=np.meshgrid(np.arange(64)*4+2+i*T,np.arange(64)*4+2+j*T);v=np.where(shapely.contains_xy(duro,X.ravel(),Z.ravel()),128,0);c=clas(X.ravel(),Z.ravel());v[c==PATH]=1;v[(c==GRASS)|(c==WOOD)]=0;v[shapely.contains_xy(PZ,X.ravel(),Z.ravel())]=7;return v.astype(np.uint8)  # 7: PLAZA d'asfalto vecchio (shader.ts)
    PG=unary_union([g for c,g in fine if c==PATH]).buffer(2.5);GG=unary_union([g for c,g in fine if c in(GRASS,WOOD)]).buffer(.5)
    PZ=prato.buffer(3)
    def clas(x,z): p=shapely.contains_xy(PG,x,z);g=shapely.contains_xy(GG,x,z);return np.where(p,PATH,np.where(g,GRASS,YARD))
    contorno=[]
    for g in shapely.get_parts(ROADG):
        g=shapely.geometry.polygon.orient(g,1);contorno+= [LineString(g.exterior.coords)]+[LineString(r.coords) for r in g.interiors]
    ALK=STRtree(contorno);orloacqua=buco.buffer(.05);qa=0
    for i,j,cell,gp,gi,G in cel:
        o=np.array([i*T,j*T],float);b=box(i*T,j*T,(i+1)*T,(j+1)*T);kp=[];ks=[]
        for q in ALK.query(b):
            for l in linee(contorno[q].intersection(b).difference(orloacqua)):
                if l.length<.3: continue
                c=np.array(l.simplify(.03).coords);kp.append(loc(c,o));ks.append(len(c))
        S=per_t.get((i,j),[]);A={k:[] for k in('b_ring','b_rings','b_h','b_kind','b_id','b_face','b_roof','b_levels','b_mat')};pts=[];pal=[]
        for k in S:
            ident,t,g=ED[k];h=round(altezza(ident,t,g),2);tipo,por=fac[k];c=list(g.exterior.coords)[:-1];pg=g
            for a in range(len(c)):
                if por[a]:
                    (x0,z0),(x1,z1)=c[a],c[(a+1)%len(c)];l=math.hypot(x1-x0,z1-z0);ox,oz=(z1-z0)/l,-(x1-x0)/l;ux,uz=(x1-x0)/l,(z1-z0)/l;d=por[a];e=.05
                    pg=pg.difference(Polygon([(x0+ox*.3-ux*e,z0+oz*.3-uz*e),(x1+ox*.3+ux*e,z1+oz*.3+uz*e),(x1-ox*d+ux*e,z1-oz*d+uz*e),(x0-ox*d-ux*e,z0-oz*d-uz*e)]))
            if pg.geom_type!='Polygon': pg=max(shapely.get_parts(pg),key=lambda q:q.area,default=g) if not pg.is_empty else None
            if pg is None or pg.is_empty or pg.area<2 or COR.get(str(ident),{}).get('senza_collisione'): pg=None
            tetto=t['building']=='roof'
            pal.append({'id':ident,'b':len(A['b_h']) if pg is not None else -1,'h':h,'tag':t['building'],**({'n':t['name']} if 'name' in t else {}),
              'p':[[round(x-o[0],2),round(z-o[1],2)] for x,z in c],'f':tipo,'d':por,**({'fori':[[[round(x-o[0],2),round(z-o[1],2)] for x,z in list(r.coords)[:-1]] for r in g.interiors if Polygon(r).area>4]} if g.interiors else {})})
            if pg is None: continue
            if not tetto: COLL.append(pg)
            pg=shapely.geometry.polygon.orient(pg,1);an=[list(pg.exterior.coords)[:-1]]+[list(r.coords)[:-1] for r in pg.interiors if Polygon(r).area>4]
            for r in an: pts.append(loc(r,o));A['b_ring'].append(len(r));A['b_face']+=[1]*len(r)
            A['b_rings'].append(len(an));A['b_h'].append(int(h*50));A['b_kind'].append(10 if tetto else 0);A['b_id'].append(ident&0xffffffff);A['b_roof'].append(1);A['b_levels'].append(max(1,round(h/3.4)));A['b_mat'].append(0)
        n=len(A['b_h']);cat=lambda l,d:np.concatenate(l) if l else np.zeros(0,d)
        al=[a for a in AL if i*T<=a[0]<(i+1)*T and j*T<=a[1]<(j+1)*T];pr=[a for a in PR if i*T<=a[0]<(i+1)*T and j*T<=a[1]<(j+1)*T];ca=[a for a in CA if i*T<=a[0]<(i+1)*T and j*T<=a[1]<(j+1)*T]
        BIG={6:(17,14,26),0:(14,9,18),7:(15,12,22),9:(13,12,20),1:(14,11,18),11:(16,7,14),12:(9,7,12),17:(20,5,14),3:(7,6,9)}
        ta=[(k,)+tuple(BIG[k][q]*s*(.82+.36*rnd(x,z,q)) for q in range(3)) for x,z,k,s in al]
        sg=SEG.get((i,j),[])
        arr={'h':H.ravel(),'cell':cell,'gp':gp.ravel(),'gi':gi.astype(np.uint16 if len(gp)<65536 else np.uint32),'kp':cat(kp,np.int16),'ks':np.array(ks,np.uint16),'sp':np.zeros(0,np.int16),'ss':np.zeros(0,np.uint16),
         'b_pts':cat(pts,np.int16),'b_ring':np.array(A['b_ring'],np.uint16),'b_rings':np.array(A['b_rings'],np.uint8),'b_lo':np.full(n,int(SUOLO*50),np.uint16),'b_hi':np.full(n,int(SUOLO*50),np.uint16),'b_h':np.array(A['b_h'],np.uint16),'b_min':np.zeros(n,np.uint16),'b_kind':np.array(A['b_kind'],np.uint8),'b_year':np.full(n,1700,np.uint16),'b_trade':np.zeros(n,np.uint8),'b_levels':np.array(A['b_levels'],np.uint8),'b_part':np.zeros(n,np.uint8),'b_id':np.array(A['b_id'],np.uint32),'b_face':np.array(A['b_face'],np.uint8),'b_cover':np.zeros(n,np.uint8),'b_mat':np.array(A['b_mat'],np.uint8),'b_roof':np.array(A['b_roof'],np.uint8),'b_eave':np.array(A['b_h'],np.uint16),'b_axis':np.zeros(n,np.uint8),
         't_pos':loc([a[:2] for a in al],o) if al else np.zeros(0,np.int16),'t_kind':np.array([a[0] for a in ta],np.uint8),'t_high':np.array([min(255,a[1]*10) for a in ta],np.uint8),'t_wide':np.array([min(255,a[2]*10) for a in ta],np.uint8),'t_size':np.array([a[3] for a in ta],np.uint8),'t_sp':np.array([a[0] for a in ta],np.uint8),
         'p_kind':np.array([a[2] for a in pr],np.uint8),'p_pos':loc([a[:2] for a in pr],o) if pr else np.zeros(0,np.int16),'p_yaw':np.array([a[3] for a in pr],np.uint16),'p_var':np.array([a[4] for a in pr],np.uint8),
         'c_pos':loc([a[:2] for a in ca],o) if ca else np.zeros(0,np.int16),'c_yaw':np.array([int(a[2]%(2*math.pi)/(2*math.pi)*65535) for a in ca],np.uint16),'c_seed':np.array([int(rnd(a[0],5)*65535) for a in ca],np.uint16),'gmv':variante(i,j)}
        for q in range(4): arr[f'gm{q}']=np.array([a[q] for a in sg],np.uint32)
        pacco(f'{OUT}/tiles/{i}_{j}.bin',{'groups':G,'b_names':{},'b_colours':{},'b_roofs':{},'palazzi':pal},arr);tess.append([i,j]);qa+=len(gi)//3
    print('triangoli misti',qa,'alberi',len(AL),'arredi',len(PR),'auto',len(CA),'strisce',strisce)
    ix=json.load(open(QUI+'/dati/index_glasgow.json'));ix.update(origin=[LON0,LAT0],k=[KX,KZ],tiles=tess,start=[LAT0-(150)/KZ,LON0+20/KX,350]);json.dump(ix,open(OUT+'/index.json','w'))
    grafo(LAR,buco)
    json.dump({'vie':[[[round(x,2),round(z,2)] for x,z in l.simplify(.02).coords] for l in TRAM],'fermate':[[n,round(p[0],2),round(p[1],2)] for n,p in FERMATE]},open(OUT+'/tram.json','w'))
    # far: solo la griglia del terreno
    w=h=128;pacco(OUT+'/far.bin',{'hills':[w,h,64,-4096+384,-4096-384],'xz':4,'around':[]},{**{k:np.zeros(0,np.int16) for k in('x','z')},'run':np.zeros(0,np.uint32),**{k:np.zeros(0,np.uint16) for k in('w','d','y','h','yaw')},'kind':np.zeros(0,np.uint8),'hills':np.full(w*h,int(SUOLO*10),np.int16),'around':np.zeros(0,np.int16)})
    # lampioni
    def zig(v):
        d=np.diff(np.concatenate([[0],v]));z=((d<<1)^(d>>31)).astype(np.int64)&0xffff;return np.concatenate([z&255,z>>8]).astype(np.uint8)
    # la prima differenza deve stare in 16 bit con segno: si parte vicino a zero con from
    fr=2048;L=np.array([(int((x+fr)*4),int((z+fr)*4)) for x,z,_ in LUCI]);pacco(OUT+'/../light/lamps.bin',{'from':fr,'step':4},{'x':zig(L[:,0]),'z':zig(L[:,1]),'look':np.full(len(L),7|2<<4,np.uint8)})
COLL=[]
def grafo(LAR,buco):
    CL=['motorway','trunk','primary','secondary','tertiary','residential','unclassified','living_street','busway','service','cycleway','path','pedestrian','motorway_link'];uso={}
    val=[]
    for k,(i,t,h) in enumerate(SV):
        if t.get('footway') in('sidewalk','crossing') or t.get('access')=='private' and h=='service': continue
        val.append(k)
        for q in set(WAY[i][2]): uso[q]=uso.get(q,0)+1
    N={};E_=[];nomi=['']
    def nodo(q): return N.setdefault(q,len(N))
    for k in val:
        i,t,h=SV[k];ids=[q for q in WAY[i][2] if q in NODE];s=0
        for a in range(1,len(ids)):
            if a==len(ids)-1 or uso.get(ids[a],0)>1:
                p=ids[s:a+1];s=a
                if len(p)>1: E_.append((k,p))
    # gallerie e chiostri chiusi nel modello: niente gente che attraversa i muri
    ALB2=STRtree(COLL)
    def chiusa(k,p):
        l=LineString([NODE[q] for q in p]);v=sum(l.intersection(COLL[q]).length for q in ALB2.query(l))
        if v>.8 and SV[k][2] in MOTORE: print('strada nei muri',SV[k][1].get('name'),SV[k][2],round(v,1),[round(a) for a in l.centroid.coords[0]])
        return v>1.6
    E_=[(k,p) for k,p in E_ if not chiusa(k,p)]
    gr={}
    for k,p in E_:
        for q in(p[0],p[-1]): gr.setdefault(nodo(q),[]).append(k)
    inv=sorted(N,key=N.get);R={x:[] for x in('e_ab','e_name','e_cls','e_flag','e_give','e_park','e_lanes','e_wl','e_wr','e_sw','e_sa','e_sb','e_y','e_n','e_pts')}
    for k,p in E_:
        i,t,h=SV[k];nm=t.get('name','');nomi.append(nm) if nm not in nomi else 0;c=h if h in CL else 'path';w=[max(10,int(m*10)) for m in mezze(k,LAR[k])]
        R['e_ab']+=[N[p[0]],N[p[-1]]];R['e_name'].append(nomi.index(nm));R['e_cls'].append(CL.index(c));R['e_flag'].append((1 if t.get('oneway')=='yes' else 0)|(2 if t.get('bridge') else 0)|(8 if h=='cycleway' else 0));R['e_give'].append(0);R['e_park'].append(0)
        R['e_lanes'].append(int(t['lanes']) if t.get('lanes','').isdigit() else 1 if t.get('oneway')=='yes' else 2);R['e_wl'].append(w[0]);R['e_wr'].append(w[1]);R['e_sw'].append(18 if h in MOTORE and h!='service' else 0)
        for a,q in(('e_sa',p[0]),('e_sb',p[-1])): v=[LAR[o]*5+8 for o in gr[N[q]] if o!=k and SV[o][2] in MOTORE];R[a].append(int(max(v)) if len(gr[N[q]])>2 and v else 0)
        R['e_y']+=[int(SUOLO*100)]*2;R['e_n'].append(len(p))
        for q in p: x,z=NODE[q];R['e_pts']+=[round(x*10),round(z*10)]
    sem={i for i,(t,p) in NTAG.items() if t.get('highway')=='traffic_signals'}
    A={'n_pos':np.array([round(v*10) for q in inv for v in NODE[q]],np.int32),'n_ctl':np.zeros(len(inv),np.uint8)}
    ty={'e_ab':np.uint32,'e_name':np.uint16,'e_cls':np.uint8,'e_flag':np.uint8,'e_give':np.uint8,'e_park':np.uint8,'e_lanes':np.uint8,'e_wl':np.uint8,'e_wr':np.uint8,'e_sw':np.uint8,'e_sa':np.uint8,'e_sb':np.uint8,'e_y':np.int16,'e_n':np.uint16,'e_pts':np.int32}
    for k,v in R.items(): A[k]=np.array(np.minimum(v,255) if ty[k] is np.uint8 else v,ty[k])
    hw,hd=88,88;Q=[('Prato della Valle',(40,8,190)),('Santa Giustina',(320,170,160)),('Santo',(390,-330,190)),('Orto Botanico',(370,-30,130)),('Pontecorvo',(700,-250,260)),('Centro storico',(0,-1050,520)),('San Daniele',(-60,-380,200)),('Riviera',(150,-600,240)),('Savonarola',(-600,-900,350)),('Città Giardino',(-420,150,260)),('Santa Croce',(-250,560,260)),('Santa Rita',(500,550,300))]
    hood=np.zeros(hw*hd,np.uint8)
    for r in range(hd):
        for c in range(hw):
            x,z=-1024+c*32+16,-1792+r*32+16;hood[r*hw+c]=1+min(range(len(Q)),key=lambda q:math.hypot(x-Q[q][1][0],z-Q[q][1][1])/Q[q][1][2])
    # no decks, no yards: small valid files instead of Glasgow's (a missing file is answered with index.html)
    V=lambda t:np.zeros(0,t)
    pacco('public/bridges/bridges.bin',{'edges':len(E_),'step':6.0,'marks':[]},{**{k:V(np.uint16) for k in('e_n','c_e','c_s')},'e_id':V(np.uint32),**{k:V(np.int16) for k in('y','slab','gl','gr','c_o','c_g')},'layer':V(np.uint8),'mark':V(np.int8),'c_r':V(np.uint8),'c_n':V(np.uint8)})
    pacco('public/yards/yards.bin',{},{'run':V(np.int32)})
    A['hood']=hood;pacco(OUT+'/graph.bin',{'names':nomi,'classes':CL,'hoods':['']+[q[0] for q in Q],'hood':[hw,hd,32,-1024,-1792],'counts':[len(inv),len(E_)]},A);print('grafo',len(inv),len(E_))
if __name__=='__main__': main()
