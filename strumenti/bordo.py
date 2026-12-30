"""Vie ed edifici che mancano ai bordi dei file OpenStreetMap -> strumenti/dati/bordo.json
Da Overture Maps 2026-12-16 (vie e case di OpenStreetMap, ODbL; acque e verde idem). Serve pyarrow e la rete.
Uso: python3 strumenti/bordo.py cartella_di_lavoro"""
import sys,os,re,json,math,urllib.request,concurrent.futures as F
QUI=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,QUI);os.environ['SENZA_BORDO']='1'
import pyarrow as pa,pyarrow.parquet as pq,pyarrow.compute as pc,shapely
from shapely import box,LineString,Polygon,STRtree
from lib_osm import *
LAV=sys.argv[1] if len(sys.argv)>1 else '/tmp/overture';os.makedirs(LAV,exist_ok=True)
B=(11.8600,45.3880,11.9010,45.4160);S='https://overturemaps-us-west-2.s3.us-west-2.amazonaws.com/';REL_='release/2026-12-16.0/'
ZONA=box(-760,-1440,1250,690)
class Pezzi:
    """un file remoto letto a pezzi"""
    def __init__(s,k,n): s.k,s.n,s.p,s.closed=k,n,0,False
    def seek(s,o,w=0): s.p=o if w==0 else s.p+o if w==1 else s.n+o;return s.p
    def tell(s): return s.p
    def read(s,n=-1):
        n=s.n-s.p if n is None or n<0 else min(n,s.n-s.p)
        if n<=0: return b''
        for k in range(4):
            try: b=urllib.request.urlopen(urllib.request.Request(S+s.k,headers={'Range':f'bytes={s.p}-{s.p+n-1}'}),timeout=40).read();break
            except Exception:
                if k==3: raise
        s.p+=n;return b
    def readable(s): return True
    def seekable(s): return True
    def writable(s): return False
    def close(s): s.closed=True
    def flush(s): pass
def uno(a):
    f=pq.ParquetFile(Pezzi(*a),pre_buffer=False);m=f.metadata;ix={m.schema.column(c).path:c for c in range(m.num_columns)};o=[]
    for r in range(m.num_row_groups):
        v=lambda c:m.row_group(r).column(ix['bbox.'+c]).statistics
        if v('xmin').min<=B[2] and v('xmax').max>=B[0] and v('ymin').min<=B[3] and v('ymax').max>=B[1]:
            t=f.read_row_group(r);x=lambda c:pc.struct_field(t['bbox'].combine_chunks(),c)
            o.append(t.filter(pc.and_(pc.and_(pc.less(x('xmin'),B[2]),pc.greater(x('xmax'),B[0])),pc.and_(pc.less(x('ymin'),B[3]),pc.greater(x('ymax'),B[1])))))
    return o
def prendi(tema,tipo):
    p=f'{LAV}/{tipo}.parquet'
    if not os.path.exists(p):
        x=urllib.request.urlopen(f'{S}?list-type=2&prefix={REL_}theme={tema}/type={tipo}/',timeout=40).read().decode()
        with F.ThreadPoolExecutor(24) as P: o=[t for q in P.map(uno,[(k,int(n)) for k,n in re.findall(r'<Key>(.*?)</Key>.*?<Size>(\d+)</Size>',x)]) for t in q]
        pq.write_table(pa.concat_tables([t for t in o if len(t)],promote_options='permissive'),p)
    return pq.read_table(p).to_pylist()
met=lambda g:shapely.transform(shapely.from_wkb(g),lambda a:(a-[LON0,LAT0])*[KX,-KZ])
nome=lambda r:(r['names'] or {}).get('primary')
def osm(r):
    m=[re.match(r'([wr])(\d+)',s['record_id'] or '') for s in r['sources']];m=[x for x in m if x];return m[0] if m else None
nodi={};vie=[];cont=[-1]
griglia={}
for i,p in NODE.items(): griglia.setdefault((round(p[0]),round(p[1])),[]).append((i,p))
def nodo(p):
    """un nodo già esistente nello stesso punto (entro 25 cm), altrimenti uno nuovo con numero negativo"""
    a,b=round(p[0]),round(p[1]);v=[(math.dist(p,q),i) for x in(-1,0,1) for y in(-1,0,1) for i,q in griglia.get((a+x,b+y),[])]
    if v and min(v)[0]<.25: return min(v)[1]
    i=cont[0];cont[0]-=1;nodi[i]=[round(p[0],2),round(p[1],2)];griglia.setdefault((a,b),[]).append((i,p));return i
lati={frozenset(k) for t,p,n in WAY.values() if 'highway' in t for k in zip(n,n[1:])}
gia=shapely.unary_union([LineString(p) for t,p,n in WAY.values() if 'highway' in t and len(p)>1]).buffer(1.2);shapely.prepare(gia)
for r in prendi('transportation','segment'):
    if r['subtype']!='road' or r['class'] in(None,'unknown') or not osm(r): continue
    g=met(r['geometry'])
    if not g.intersects(ZONA) or g.length<1: continue
    ids=[nodo(p) for p in g.coords];run=[]
    def chiudi():
        if len(run)>1 and LineString([tuple(nodi[i]) if i<0 else NODE[i] for i in run]).length>2: vie.append([dict(T_),run[:]])
        run.clear()
    T_={'highway':r['class']}
    if nome(r): T_['name']=nome(r)
    f=(r['road_surface'] or [{}])[0].get('value')
    if r['class'] in('footway','steps','path'): f=f if f in('gravel','dirt','unpaved') else None
    if f: T_['surface']={'paving_stones':'paving_stones','gravel':'gravel','unpaved':'gravel','dirt':'gravel','paved':'asphalt'}.get(f,'asphalt') if r['class'] not in('footway','pedestrian') else 'paving_stones'
    for a in r['access_restrictions'] or []:
        if a['access_type']=='denied' and (a.get('when') or {}).get('heading')=='backward' and not (a['when'].get('mode')): T_['oneway']='yes'
    if r['subclass'] in('sidewalk','crosswalk'): T_['footway']={'sidewalk':'sidewalk','crosswalk':'crossing'}[r['subclass']]
    for v in (r['road_flags'] or []):
        if 'is_bridge' in v['values']: T_['bridge']='yes'
        if 'is_tunnel' in v['values'] or 'is_covered' in v['values']: T_['covered']='yes'
    for a,b in zip(ids,ids[1:]):
        m=LineString([tuple(nodi[i]) if i<0 else NODE[i] for i in(a,b)]) if a!=b else None
        if a==b: continue
        if frozenset((a,b)) in lati or gia.contains(m) or not m.intersects(ZONA): chiudi();continue
        lati.add(frozenset((a,b)))
        if not run: run.append(a)
        run.append(b)
    chiudi()
# edifici: solo dove OpenStreetMap locale non ne ha
ED=[Polygon(p).buffer(0) for t,p,n in WAY.values() if 'building' in t and len(p)>3];ED=[g for g in ED if g.area>1]
for e in REL.values():
    if 'building' in e.get('tags',{}):
        for m in e['members']:
            if m['type']=='way' and m['ref'] in WAY and len(WAY[m['ref']][1])>3: ED.append(Polygon(WAY[m['ref']][1]).buffer(0))
A=STRtree(ED);case=[]
for r in prendi('buildings','building'):
    o=osm(r)
    if not o: continue
    g=met(r['geometry'])
    if not ZONA.contains(g.centroid) or g.area<6: continue
    if sum(g.intersection(ED[k]).area for k in A.query(g))>.15*g.area: continue
    g=max(shapely.get_parts(g),key=lambda q:q.area);t={'building':r['class'] or 'yes'}
    if r['height']: t['height']=str(round(r['height'],1))
    if r['num_floors']: t['building:levels']=str(r['num_floors'])
    if nome(r): t['name']=nome(r)
    case.append([int(o[2]),t,[[round(v,2) for v in p] for p in g.simplify(.05).exterior.coords]])
aree=[]
vecchie=shapely.unary_union([Polygon(p).buffer(0) for t,p,n in WAY.values() if len(p)>3 and (t.get('natural')=='water' or t.get('leisure') in('park','garden','pitch') or t.get('landuse')=='grass')]+[Polygon(WAY[m['ref']][1]).buffer(0) for m in REL[10832473]['members'] if m['type']=='way' and m['ref'] in WAY and len(WAY[m['ref']][1])>3])
for tipo in('water','land_use'):
    for r in prendi('base',tipo):
        g=met(r['geometry'])
        if g.geom_type not in('Polygon','MultiPolygon'): continue
        if tipo=='water': t={'natural':'water','water':'canal' if r['subtype'] in('river','canal','stream') else 'pond'}
        elif r['class'] in('park','garden','pitch'): t={'leisure':r['class']}
        elif r['class'] in('grass','flowerbed','meadow'): t={'landuse':'grass'}
        else: continue
        g=g.intersection(ZONA)
        if g.is_empty: continue
        for q in shapely.get_parts(g.difference(vecchie.buffer(.3))):
            if q.geom_type=='Polygon' and q.area>40 and q.buffer(-1).area>10 and not q.interiors: aree.append([t,[[round(v,2) for v in p] for p in q.simplify(.1).exterior.coords]])
json.dump({'nodi':nodi,'vie':vie,'case':case,'aree':aree},open(QUI+'/dati/bordo.json','w'),separators=(',',':'),ensure_ascii=False)
import collections
print('vie',len(vie),collections.Counter(v[0]['highway'] for v in vie),'case',len(case),'aree',len(aree),collections.Counter(str(a[0]) for a in aree),os.path.getsize(QUI+'/dati/bordo.json')//1024,'kB')
