"""Portici mancanti in OSM: scrive in correzioni.json {"<id>": {"portico": {"<lato>": profondità}}}, unendo a quel che c'è.
Uso: python3 strumenti/portici.py   (poi si rigenera il mondo con citta.py)"""
import json,math,os,sys
QUI=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,QUI)
import citta as C, shapely
from shapely import LineString,Point,Polygon,STRtree
F=QUI+'/correzioni.json';SCH=json.load(open(QUI+'/../src/features/palazzi/schede.json'))
def leggi(p):
    try: return json.load(open(p))
    except Exception: return {}
MON=set(json.load(open(QUI+'/../src/features/monumenti/ids.json'))) if os.path.exists(QUI+'/../src/features/monumenti/ids.json') else set()
# quota di case col portico, via per via
VIE={'Via Umberto I':.95,'Corso Vittorio Emanuele II':.6,'Via Beato Luca Belludi':.9,'Via del Santo':.9,'Via Roma':.92,'Prato della Valle':0,'Via San Francesco':.75,'Via Santa Sofia':.8,'Via Melchiorre Cesarotti':.7,
 'Via Altinate':.7,'Via degli Zabarella':.6,'Via San Gregorio Barbarigo':.7,'Via Dante Alighieri':.8,'Via dei Rogati':.6,'Via Venti Settembre':.7,'Via del Vescovado':.8,'Via dei Soncin':.6,'Via Daniele Manin':.8,'Via San Martino e Solferino':.8,
 'Via Marsala':.7,'Via Rialto':.6,'Via Rudena':.6,'Via San Canziano':.8,'Via Cesare Battisti':.7,'Via Santa Lucia':.7,'Via Ospedale Civile':.6,'Via Aristide Gabelli':.6,'Piazza dei Signori':.8,'Piazza dei Frutti':.9,'Piazza delle Erbe':.9,'Piazza del Santo':.6,
 'Via Monte di Pietà':.7,'Via Boccalerie':.8,'Via Sant\'Andrea':.6,'Via Santa Maria in Conio':.4,'Via del Seminario':.5,'Via Marsilio da Padova':.7,'Via dei Fabbri':.8,'Via Cavour':.6,'Via Guglielmo Oberdan':.8,'Via Santa Caterina':.4,'Via San Biagio':.6,'Piazza Antenore':.6,'Riviera Tito Livio':.4,'Via Luigi Luzzatti':0,'Via Galileo Galilei':.5,'Via Andrea Memmo':0}
def prato(x,z):
    """lati della piazza: ovest, sud-ovest e la schiera a nord"""
    if z<-100 and x>-30: return .92
    if x<-20 and z<150: return .95
    if z>85 and x<30: return .9
    if x>60: return .3
    return .5
NOMI=[(l,C.WAY[i][0].get('name')) for l,(i,t,h) in zip(C.SEDI,C.SV) if C.WAY[i][0].get('name') and t.get('footway')!='crossing'];ALB=STRtree([l for l,_ in NOMI])
def via(p):
    v=[(NOMI[q][0].distance(p),NOMI[q][1]) for q in ALB.query(p.buffer(34))];return min(v,default=(99,''))
NO={'church','cathedral','basilica','chapel','hospital','garage','garages','shed','roof','hut','kiosk','greenhouse','service','grandstand','industrial','convent'}
out={}
for k,(i,t,g) in enumerate(C.ED):
    if i in MON: continue
    s=SCH.get(str(i));h=C.altezza(i,t,g)
    if not s and (t['building'] in NO or h<6 or g.area<45): continue
    c=list(g.exterior.coords)[:-1];n=len(c);lati={};tipo=por=None
    for a in range(n):
        (x0,z0),(x1,z1)=c[a],c[(a+1)%n];l=math.hypot(x1-x0,z1-z0)
        if l<3.5: continue
        ox,oz=(z1-z0)/l,-(x1-x0)/l;m=Point((x0+x1)/2+ox*.6,(z0+z1)/2+oz*.6);d,nome=via(m)
        if s: q=1 if s['g']['t']!='liscio' else 0
        elif nome=='Prato della Valle': q=prato(m.x,m.y) if d<34 else 0
        else: q=VIE.get(nome,0) if d<11 else 0
        if nome=='Corso Vittorio Emanuele II' and m.y>420 and not s: q=0
        if not q or C.rnd(i,41)>q: continue
        if tipo is None: tipo,por=C.facce(k)
        if tipo[a]!=1 or por[a]: continue
        # la fascia del portico e altri due metri devono stare dentro la casa
        p=min(3.3,2.6+C.rnd(i,7)*.6)
        if s and s['g'].get('d'): p=s['g']['d']
        e=l*.08;ux,uz=(x1-x0)/l,(z1-z0)/l
        def cassa(pp): return Polygon([(x0+ux*e-ox*.05,z0+uz*e-oz*.05),(x1-ux*e-ox*.05,z1-uz*e-oz*.05),(x1-ux*e-ox*pp,z1-uz*e-oz*pp),(x0+ux*e-ox*pp,z0+uz*e-oz*pp)])
        for pp in(p,2.4):
            b=cassa(pp+1.8)
            if b.intersection(g).area>.9*b.area: lati[str(a)]=round(pp,2);break
    # pezzetti di facciata in linea con un lato porticato: stesso portico
    for _ in range(3):
        for a in range(n):
            if str(a) in lati or not lati: continue
            u=lambda q:(c[(q+1)%n][0]-c[q%n][0],c[(q+1)%n][1]-c[q%n][1]);(ax,az)=u(a);la=math.hypot(ax,az)
            if la>3.5 or la<.05 or tipo[a]==2: continue
            for b in((a-1)%n,(a+1)%n):
                if str(b) in lati:
                    bx,bz=u(b);lb=math.hypot(bx,bz)
                    if (ax*bx+az*bz)/la/lb>.97: lati[str(a)]=lati[str(b)];break
    if lati: out[str(i)]=lati
tutte=leggi(F)                      # riletto all'ultimo: ci scrivono anche altri
for i,v in tutte.items():
    if v.get('_portici'): v.pop('portico',None);v.pop('_portici',None)
for i,l in out.items():
    e=tutte.setdefault(i,{})
    if 'portico' not in e: e['portico']=l;e['_portici']=1
tutte={i:v for i,v in tutte.items() if v}
json.dump(tutte,open(F+'.nuovo','w'),separators=(',',':'),indent=0);os.replace(F+'.nuovo',F)
print('case',len(out),'lati',sum(len(l) for l in out.values()))
